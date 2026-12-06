// Harness kit helpers for the Harness tab (PLAN_WEB_HARNESS.md section 8.2, W4).
// Pure functions, relative imports only: node --test loads this file directly.
//
// The engine writes build.json (facts, profile, steps). The browser only picks a
// harness, a function and argument values, and renders the run line from
// validated tokens. It never invents a build flag: build lines come from
// build.json, run lines from the fixed harness grammar below.

/** Token kinds the harness understands, with the slot types each one fits. */
export const ARG_KINDS = {
  i8: { label: "i8", slots: ["i64"], help: "signed, sign-extended" },
  i16: { label: "i16", slots: ["i64"], help: "signed, sign-extended" },
  i32: { label: "i32", slots: ["i64"], help: "signed int, sign-extended to 64 bits" },
  i64: { label: "i64", slots: ["i64"], help: "signed 64-bit" },
  u8: { label: "u8", slots: ["i64"], help: "unsigned, zero-extended" },
  u16: { label: "u16", slots: ["i64"], help: "unsigned, zero-extended" },
  u32: { label: "u32", slots: ["i64"], help: "unsigned, zero-extended" },
  u64: { label: "u64", slots: ["i64"], help: "unsigned 64-bit" },
  f64: { label: "f64", slots: ["f64", "i64"], help: "double bits (also a double in a stack slot)" },
  f32: { label: "f32", slots: ["f32", "f64", "i64"], help: "float bits in the low half of the slot" },
  bits: { label: "bits", slots: ["i64", "f64", "f32", "v128", "v256"], help: "the raw 64-bit slot, 0x hex" },
  v128: { label: "v128", slots: ["v128"], help: "128-bit vector, 32 hex digits" },
  null: { label: "null", slots: ["i64"], help: "a null pointer (0)" },
  buf: { label: "buf", slots: ["i64"], help: "pointer to a fresh heap buffer, dumped after the call" },
  str: { label: "str", slots: ["i64"], help: "pointer to UTF-8 text + NUL" },
  wstr: { label: "wstr", slots: ["i64"], help: "pointer to UTF-16LE text + 16-bit NUL" },
};

export const EDGE_VALUES = [
  "0",
  "1",
  "-1",
  "0x7fffffff",
  "0x80000000",
  "0xffffffff",
  "0x7fffffffffffffff",
  "0x8000000000000000",
];

const MAX_TEXT = 4096;
const MAX_BUF = 1024 * 1024;
const INT_RE = /^[+-]?(?:0x[0-9a-fA-F]{1,16}|[0-9]{1,20})$/;
const FLOAT_RE = /^[+-]?(?:(?:[0-9]+\.?[0-9]*|\.[0-9]+)(?:[eE][+-]?[0-9]{1,3})?|inf|infinity|nan)$/i;
const BITS_RE = /^0x[0-9a-fA-F]{1,16}$/;
const V128_RE = /^0x[0-9a-fA-F]{32}$/;
const BUF_RE = /^([0-9]{1,7})(?::(?:0x)?([0-9a-fA-F]{1,2}))?$/;
const SYMBOL_RE = /^sub_[0-9a-f]{1,16}_native$/;
const EXPORT_RE = /^[A-Za-z_][A-Za-z0-9_@?$.]{0,254}$/;
// Program arguments for the main harness: one token each, no shell metacharacters.
const PROGRAM_ARG_RE = /^[A-Za-z0-9_.,:=+\-/\\@]{1,256}$/;

/** Kinds offered for a slot type, most useful first. */
export function kindsForSlot(slot) {
  return Object.keys(ARG_KINDS).filter((k) => ARG_KINDS[k].slots.includes(slot));
}

/** The editor's starting value for a slot (plan 5.4 defaults). */
export function defaultArg(slot) {
  if (slot === "f64") return { kind: "f64", value: "0" };
  if (slot === "f32") return { kind: "f32", value: "0" };
  if (slot === "v128" || slot === "v256") return { kind: "bits", value: "0x0" };
  return { kind: "i32", value: "0" };
}

/** A validation message for one argument, or null when it is valid. */
export function validateArg(kind, value, slot) {
  if (!ARG_KINDS[kind]) return "unknown kind";
  if (slot && !ARG_KINDS[kind].slots.includes(slot)) return `${kind} does not fit a ${slot} slot`;
  const v = String(value ?? "").trim();
  switch (kind) {
    case "null":
      return null;
    case "i8":
    case "i16":
    case "i32":
    case "i64":
    case "u8":
    case "u16":
    case "u32":
    case "u64":
      if (!INT_RE.test(v)) return "decimal or 0x hex";
      if (kind.startsWith("u") && v.startsWith("-")) return "unsigned: no sign";
      return null;
    case "f32":
    case "f64":
      return FLOAT_RE.test(v) ? null : "a decimal number (1.5, -2e3, inf, nan)";
    case "bits":
      return BITS_RE.test(v) ? null : "0x and 1 to 16 hex digits";
    case "v128":
      return V128_RE.test(v) ? null : "0x and exactly 32 hex digits";
    case "buf": {
      const m = BUF_RE.exec(v);
      if (!m) return "size in bytes, optional :fill byte (64 or 64:ff)";
      const n = Number(m[1]);
      if (n < 1 || n > MAX_BUF) return `1 to ${MAX_BUF} bytes`;
      return null;
    }
    case "str":
    case "wstr":
      return String(value ?? "").length > MAX_TEXT ? `at most ${MAX_TEXT} characters` : null;
    default:
      return "unknown kind";
  }
}

function hexOf(bytes) {
  let out = "";
  for (const b of bytes) out += b.toString(16).padStart(2, "0");
  return out;
}

function utf16le(text) {
  const out = [];
  for (let i = 0; i < text.length; i += 1) {
    const c = text.charCodeAt(i);
    out.push(c & 0xff, c >> 8);
  }
  return out;
}

/**
 * One harness token. Text is encoded to hex here so the token never needs
 * quoting in cmd.exe, PowerShell or a POSIX shell. Throws on an invalid value.
 */
export function toToken(kind, value, slot) {
  const err = validateArg(kind, value, slot);
  if (err) throw new Error(err);
  const v = String(value ?? "").trim();
  if (kind === "null") return "null";
  if (kind === "str") return `strhex:${hexOf(new TextEncoder().encode(String(value ?? "")))}`;
  if (kind === "wstr") return `wstrhex:${hexOf(utf16le(String(value ?? "")))}`;
  return `${kind}:${v}`;
}

/** Program arguments of the main harness: split on whitespace, each one checked. */
export function parseProgramArgs(text) {
  const args = String(text || "")
    .split(/\s+/)
    .filter(Boolean);
  const bad = args.find((a) => !PROGRAM_ARG_RE.test(a));
  return { args, error: bad ? `"${bad.slice(0, 40)}" has a character the run line cannot carry unquoted` : null };
}

/** The harness entries of a build.json, by id. */
export function harnessById(build, id) {
  return (build?.harnesses || []).find((h) => h.id === id) || null;
}

export function defaultHarness(build) {
  const hs = build?.harnesses || [];
  return (hs.find((h) => h.default) || hs[0] || null)?.id ?? null;
}

/** Slot types of one function as the engine wrote them (i64, f64, f32, v128, v256). */
export function slotsOf(fn) {
  return fn?.signature?.params || [];
}

export function prototypeText(fn) {
  if (!fn) return "";
  const s = fn.signature || {};
  const cc = s.cc === "vectorcall" ? "__vectorcall " : "";
  return `${s.ret || "?"} ${cc}${fn.symbol}(${(s.params || []).join(", ") || "void"}${s.variadic ? ", ..." : ""})`;
}

/**
 * The run line for a harness, as text for a code block. `os` is "windows"
 * (PowerShell) or "linux" (the binaries still run on Windows; the line is the
 * same, with wine named only as a non-verdict smoke check).
 */
export function runLine(build, harnessId, { fn, exportName, tokens = [], programArgs = [], os = "windows" } = {}) {
  const h = harnessById(build, harnessId);
  if (!h) return "";
  const exe = os === "windows" ? `.\\${h.exe}` : `./${h.exe}`;
  if (h.id === "main" || h.id === "entry") return [exe, ...programArgs].join(" ");
  if (h.id === "funcs") {
    if (!fn || !SYMBOL_RE.test(fn)) return `${exe} --list`;
    return [exe, fn, ...tokens].join(" ");
  }
  if (h.id === "dll") {
    const dll = os === "windows" ? ".\\lifted.dll" : "./lifted.dll";
    if (!exportName) return `${exe} ${dll} --list`;
    const key = /^#[0-9]{1,5}$/.test(exportName) || EXPORT_RE.test(exportName) ? exportName : null;
    if (!key) return `${exe} ${dll} --list`;
    // `#` starts a comment in PowerShell and sh: an ordinal is quoted.
    const quoted = key.startsWith("#") ? `'${key}'` : key;
    return [exe, dll, quoted, ...tokens].join(" ");
  }
  return exe;
}

/** The differential line of the DLL harness (original vs lifted). */
export function diffLine(build, exportName, tokens = [], os = "windows") {
  const h = harnessById(build, "dll");
  if (!h || !exportName) return "";
  const exe = os === "windows" ? `.\\${h.exe}` : `./${h.exe}`;
  const key = exportName.startsWith("#") ? `'${exportName}'` : exportName;
  return [exe, "--diff", "<original.dll>", os === "windows" ? ".\\lifted.dll" : "./lifted.dll", key, ...tokens].join(" ");
}

/** The kit download name the artifact route uses: `<stem>.harness-kit.zip`. */
export function kitFileName(originalFilename) {
  const base = String(originalFilename || "binary")
    .replace(/\\/g, "/")
    .split("/")
    .pop()
    .replace(/\.[^.]*$/, "")
    .replace(/[^A-Za-z0-9._-]/g, "_")
    .replace(/^\.+/, "")
    .slice(0, 100);
  return `${base || "binary"}.harness-kit.zip`;
}

/** Unpack and build commands, from the harness id (the build script does the rest). */
export function buildLines(harnessId, os, kitFile) {
  const zip = kitFile || "harness-kit.zip";
  const target = harnessId || "all";
  if (os === "windows") {
    return [
      `Expand-Archive .\\${zip} -DestinationPath . -Force; Set-Location .\\kit`,
      `powershell -NoProfile -ExecutionPolicy Bypass -File .\\build.ps1 -Harness ${target}`,
    ];
  }
  return [`unzip -o ${zip} && cd kit`, `PKB_WINSDK=~/winsdk ./build.sh ${target}`];
}

/** One build step's argv as display text; placeholders stay as ${NAME}. */
export function stepText(argv) {
  return (argv || []).map((t) => (/[\s"]/.test(t) ? `"${t}"` : t)).join(" ");
}

export const PLACEHOLDER_HELP = {
  MSVC_LIB: "VS 2022 Build Tools: VC\\Tools\\MSVC\\<ver>\\lib\\x64",
  UCRT_LIB: "Windows Kits\\10\\Lib\\<ver>\\ucrt\\x64",
  UM_LIB: "Windows Kits\\10\\Lib\\<ver>\\um\\x64",
  PKB_LIBS: "project import libraries (C:\\pkb_test\\libs, or $env:PKB_LIBS)",
  OSSL_LIB: "OpenSSL 3 import libraries (C:\\pkb_test\\ossl3\\libs)",
  VC10_LIB: "Visual Studio 2010: VC\\lib\\amd64",
  SDK71_LIB: "Microsoft SDKs\\Windows\\v7.1\\Lib\\x64",
};

/** Placeholders a list of steps uses, in first-use order. */
export function placeholdersIn(steps) {
  const seen = [];
  for (const s of steps || []) {
    for (const t of s.argv || []) {
      for (const m of String(t).matchAll(/\$\{([A-Z0-9_]+)\}/g)) if (!seen.includes(m[1])) seen.push(m[1]);
    }
  }
  return seen;
}

/** Caution notes from the engine, as short readable labels. */
export function noteLabel(note) {
  const map = {
    "return-by-vote": "return kind guessed",
    "non-standard-regs": "non-standard registers",
    "raw-image-constants": "hard-coded image addresses",
    variadic: "variadic",
  };
  return map[note] || note.replace(/[-_]/g, " ");
}
