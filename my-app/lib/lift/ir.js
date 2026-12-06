// LLVM textual IR helpers: a streaming function index (built at artifact
// import) and a small tokenizer for the IR viewer. The tokenizer only splits
// text into typed tokens; the viewer renders them as text nodes inside spans,
// never as HTML. Relative imports only: node --test loads this file directly.

const DEFINE_RE = /^define\b[^@]*@("(?:[^"\\]|\\.)*"|[-\w$.]+)\s*\(/;

/**
 * Incremental index of `define … { … }` bodies in a clean.ll byte stream.
 * Feed decompressed chunks with push(); finish() returns the index.
 * Each entry: {name, start, end, line, lines} with byte offsets into the file.
 */
export class IrIndexer {
  constructor() {
    this.offset = 0; // bytes consumed
    this.line = 0; // lines completed
    this.carry = Buffer.alloc(0);
    this.current = null;
    this.functions = [];
  }

  push(chunk) {
    let buf = this.carry.length ? Buffer.concat([this.carry, chunk]) : chunk;
    let pos = 0;
    for (;;) {
      const nl = buf.indexOf(10, pos);
      if (nl === -1) break;
      this.#onLine(buf, pos, nl);
      pos = nl + 1;
    }
    this.carry = buf.subarray(pos);
    // Bound the carry: a single line longer than 1 MB cannot start a define.
    if (this.carry.length > 1 << 20 && !this.current) {
      this.offset += this.carry.length;
      this.carry = Buffer.alloc(0);
    }
  }

  #onLine(buf, start, nl) {
    const lineStart = this.offset;
    const length = nl - start + 1;
    if (!this.current) {
      if (buf[start] === 0x64 /* d */) {
        const head = buf.toString("utf8", start, Math.min(nl, start + 4096));
        const m = DEFINE_RE.exec(head);
        if (m) {
          let name = m[1];
          if (name.startsWith('"')) name = name.slice(1, -1);
          this.current = { name, start: lineStart, line: this.line + 1 };
        }
      }
    } else if (length === 2 && buf[start] === 0x7d /* } */) {
      const end = lineStart + length;
      this.functions.push({
        ...this.current,
        end,
        lines: this.line + 1 - this.current.line + 1,
      });
      this.current = null;
    }
    this.offset += length;
    this.line += 1;
  }

  finish() {
    this.offset += this.carry.length;
    return { functions: this.functions, totalBytes: this.offset, totalLines: this.line };
  }
}

const KEYWORDS = new Set(
  (
    "define declare call tail musttail notail ret br switch indirectbr invoke resume unreachable " +
    "add fadd sub fsub mul fmul udiv sdiv fdiv urem srem frem shl lshr ashr and or xor " +
    "extractelement insertelement shufflevector extractvalue insertvalue alloca load store fence " +
    "cmpxchg atomicrmw getelementptr trunc zext sext fptrunc fpext fptoui fptosi uitofp sitofp " +
    "ptrtoint inttoptr bitcast addrspacecast icmp fcmp phi select freeze va_arg landingpad " +
    "eq ne ugt uge ult ule sgt sge slt sle oeq ogt oge olt ole one ord ueq une uno " +
    "to label nuw nsw exact inbounds volatile align internal private external global constant " +
    "dso_local local_unnamed_addr unnamed_addr noundef nonnull readonly writeonly zeroinitializer " +
    "undef poison null true false x attributes section comdat personality cleanup catch filter"
  ).split(" ")
);
const TYPE_RE = /^(?:i\d+|half|bfloat|float|double|x86_fp80|fp128|ppc_fp128|void|ptr|label|metadata|token)$/;

/**
 * Split one IR line into tokens. kinds: comment, global, local, label,
 * number, string, type, keyword, meta, text.
 * @returns {{kind: string, text: string}[]}
 */
export function tokenizeIrLine(line) {
  const out = [];
  const push = (kind, text) => {
    if (!text) return;
    const last = out[out.length - 1];
    if (last && last.kind === kind && kind === "text") last.text += text;
    else out.push({ kind, text });
  };
  if (/^[-\w$.]+:/.test(line)) {
    const m = /^([-\w$.]+:)(.*)$/.exec(line);
    push("label", m[1]);
    line = m[2];
    if (!line) return out;
  }
  const re =
    /(;.*$)|("(?:[^"\\]|\\.)*")|(@"(?:[^"\\]|\\.)*"|@[-\w$.]+)|(%"(?:[^"\\]|\\.)*"|%[-\w$.]+)|(![-\w$.]+)|(-?0x[0-9a-fA-F]+|-?\d+(?:\.\d+)?(?:e[-+]?\d+)?)\b|([A-Za-z_][\w.]*)|(\s+|.)/g;
  let m;
  while ((m = re.exec(line)) !== null) {
    if (m[1]) push("comment", m[1]);
    else if (m[2]) push("string", m[2]);
    else if (m[3]) push("global", m[3]);
    else if (m[4]) push("local", m[4]);
    else if (m[5]) push("meta", m[5]);
    else if (m[6]) push("number", m[6]);
    else if (m[7]) {
      const w = m[7];
      if (TYPE_RE.test(w)) push("type", w);
      else if (KEYWORDS.has(w)) push("keyword", w);
      else push("text", w);
    } else push("text", m[8]);
  }
  return out;
}
