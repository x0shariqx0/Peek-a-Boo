import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createHash } from "node:crypto";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

import { liftOptionsSchema, LIFT_SCHEMA_SHA256 } from "../lib/lift/options-schema.js";
import {
  liftOptionsZod,
  liftOptionsZodShape,
  parseLiftOptions,
  canonicalJson,
  schemaDefaults,
} from "../lib/lift/options.js";
import { ADVANCED_FLAGS, DIAGNOSTIC_FLAGS, buildCommandPreview } from "../lib/lift/flags.js";
import { probePe, vaInExecutableSection } from "../lib/lift/pe-probe.js";
import {
  artifactDownloadName,
  contentDisposition,
  isArtifactName,
  sanitizeStem,
} from "../lib/lift/artifacts.js";
import { diffLiftProgress } from "../lib/lift/progress.js";
import { checkExternMap, checkHints } from "../lib/lift/uploads.js";
import { IrIndexer, tokenizeIrLine } from "../lib/lift/ir.js";
import { clientIp } from "../lib/security/rate-limit.js";

const here = dirname(fileURLToPath(import.meta.url));
const ENGINE_SCHEMA = resolve(here, "../../FYP_initial_analyzer/config/lift_options.schema.json");

function pe({ machine = 0x8664, dll = false, magic = 0x20b } = {}) {
  const b = Buffer.alloc(0x400);
  b.write("MZ", 0);
  b.writeUInt32LE(0x80, 0x3c);
  b.write("PE\0\0", 0x80, "latin1");
  b.writeUInt16LE(machine, 0x84);
  b.writeUInt16LE(1, 0x86); // one section
  b.writeUInt16LE(0xf0, 0x94); // optional header size
  b.writeUInt16LE(dll ? 0x2022 : 0x22, 0x96);
  const opt = 0x98;
  b.writeUInt16LE(magic, opt);
  b.writeUInt32LE(0x1500, opt + 16); // entry RVA
  b.writeBigUInt64LE(0x140000000n, opt + 24);
  const sec = opt + 0xf0;
  b.write(".text", sec, "latin1");
  b.writeUInt32LE(0x2000, sec + 8);
  b.writeUInt32LE(0x1000, sec + 12);
  b.writeUInt32LE(0x2000, sec + 16);
  b.writeUInt32LE(0x60000020, sec + 36);
  return b;
}

describe("lift options: zod mirror equals the generated schema", () => {
  it("generated module matches the engine schema file", () => {
    let raw;
    try {
      raw = readFileSync(ENGINE_SCHEMA, "utf8");
    } catch {
      return; // the web image builds without the engine tree
    }
    assert.deepEqual(liftOptionsSchema, JSON.parse(raw));
    assert.equal(LIFT_SCHEMA_SHA256, createHash("sha256").update(raw).digest("hex"));
  });

  it("has the same groups and fields", () => {
    const props = liftOptionsSchema.properties;
    assert.deepEqual(Object.keys(liftOptionsZod.shape).sort(), Object.keys(props).sort());
    for (const [group, zodGroup] of Object.entries(liftOptionsZodShape)) {
      assert.deepEqual(
        Object.keys(zodGroup.shape).sort(),
        Object.keys(props[group].properties).sort(),
        group
      );
    }
  });

  it("accepts every enum value and rejects others", () => {
    const props = liftOptionsSchema.properties;
    for (const value of props.profile.enum) {
      assert.ok(liftOptionsZod.safeParse({ profile: value }).success);
    }
    assert.ok(!liftOptionsZod.safeParse({ profile: "bogus" }).success);
    for (const group of ["entry", "advanced", "diagnostics"]) {
      for (const [field, prop] of Object.entries(props[group].properties)) {
        if (!prop.enum) continue;
        for (const value of prop.enum) {
          const entry = group === "entry" ? { [field]: value, ...(value === "va" ? { va: "0x1" } : {}) } : { [field]: value };
          assert.ok(liftOptionsZod.safeParse({ [group]: entry }).success, `${group}.${field}=${value}`);
        }
        assert.ok(!liftOptionsZod.safeParse({ [group]: { [field]: "bogus" } }).success);
      }
    }
  });

  it("enforces the same integer ranges and patterns", () => {
    const props = liftOptionsSchema.properties;
    for (const group of ["advanced", "diagnostics"]) {
      for (const [field, prop] of Object.entries(props[group].properties)) {
        if (prop.type === "integer") {
          const ok = (v) => liftOptionsZod.safeParse({ [group]: { [field]: v } }).success;
          assert.ok(ok(prop.minimum) && ok(prop.maximum), field);
          assert.ok(!ok(prop.minimum - 1) && !ok(prop.maximum + 1) && !ok(prop.minimum + 0.5), field);
          assert.ok(!ok(String(prop.minimum)), field);
        }
        if (prop.pattern) {
          const re = new RegExp(prop.pattern);
          for (const sample of ["auto", "none", "0x140001000", ".text", ".vmp0", "--dump-ir", "0x", "text", ".toolongname"]) {
            const zodOk = liftOptionsZod.safeParse({ [group]: { [field]: sample } }).success;
            assert.equal(zodOk, re.test(sample), `${field} ${sample}`);
          }
        }
      }
    }
  });

  it("rejects unknown keys at every level and va rules", () => {
    for (const raw of [
      { dump_ir: true },
      { advanced: { dump_ir: true } },
      { entry: { mode: "auto", file: "/etc/passwd" } },
      { outputs: { pdb: true } },
      { diagnostics: { raw: true } },
      { entry: { mode: "va" } },
      { entry: { mode: "auto", va: "0x140001000" } },
      { entry: { mode: "va", va: "0x140001000 --dump-ir" } },
      { advanced: { crt_boundary: "auto\n--dump-ir" } },
    ]) {
      assert.ok(!parseLiftOptions(raw, { role: "admin" }).ok, JSON.stringify(raw));
    }
  });

  it("applies the role rules", () => {
    assert.ok(!parseLiftOptions({ diagnostics: {} }, { role: "user" }).ok);
    assert.ok(parseLiftOptions({ diagnostics: {} }, { role: "admin" }).ok);
    assert.ok(!parseLiftOptions({ advanced: { timeout_s: 900 } }).ok);
    assert.ok(parseLiftOptions({ advanced: { timeout_s: 1800 } }, { role: "admin" }).ok);
    assert.ok(!parseLiftOptions({ outputs: { coff_obj: true } }).ok);
    assert.ok(parseLiftOptions({ outputs: { coff_obj: true } }, { coffAvailable: true }).ok);
  });

  it("canonical JSON sorts keys", () => {
    assert.equal(canonicalJson({ b: 1, a: { d: [2, { y: 1, x: 0 }], c: null } }), '{"a":{"c":null,"d":[2,{"x":0,"y":1}]},"b":1}');
    assert.equal(schemaDefaults("advanced").timeout_s, 600);
  });
});

describe("lift command preview", () => {
  it("covers every schema field and renders the standard profile", () => {
    const props = liftOptionsSchema.properties;
    assert.deepEqual(
      ADVANCED_FLAGS.map(([f]) => f).sort(),
      Object.keys(props.advanced.properties).filter((f) => f !== "timeout_s").sort()
    );
    assert.deepEqual(DIAGNOSTIC_FLAGS.map(([f]) => f).sort(), Object.keys(props.diagnostics.properties).sort());
    const argv = buildCommandPreview({}, { root: "0x140002000" });
    assert.ok(argv.includes("--va=0x140002000") && argv.includes("--ipcp") && argv.includes("--max-iterations=10"));
    assert.ok(buildCommandPreview({ profile: "thorough" }).includes("--max-iterations=20"));
    assert.ok(!buildCommandPreview({ profile: "fast" }).includes("--ipcp"));
    const dll = buildCommandPreview({}, { isDll: true });
    assert.ok(dll.includes("--dll") && dll.includes("--emit-def") && !dll.some((a) => a.startsWith("--va")));
  });
});

describe("PE probe: upload rejects x86 for lifting", () => {
  it("accepts an x64 image and reads its sections", () => {
    const info = probePe(pe());
    assert.equal(info.isPe, true);
    assert.equal(info.liftable, true);
    assert.equal(info.imageBase, "0x140000000");
    assert.equal(info.entryVa, "0x140001500");
    assert.deepEqual(info.sections[0], { name: ".text", va: "0x140001000", size: 0x2000, executable: true });
    assert.ok(vaInExecutableSection(info, "0x140001500"));
    assert.ok(!vaInExecutableSection(info, "0x140004000"));
    assert.equal(probePe(pe({ dll: true })).isDll, true);
  });

  it("rejects x86, PE32 and non-PE input", () => {
    const x86 = probePe(pe({ machine: 0x14c, magic: 0x10b }));
    assert.equal(x86.isPe, true);
    assert.equal(x86.liftable, false);
    assert.match(x86.liftError, /x64/);
    assert.equal(probePe(pe({ magic: 0x10b })).liftable, false);
    assert.equal(probePe(Buffer.from("\x7fELF....................................................................")).isPe, false);
    assert.equal(probePe(Buffer.alloc(10)).isPe, false);
  });
});

describe("artifact downloads (D5)", () => {
  it("allowlists names", () => {
    assert.ok(isArtifactName("clean.ll.zst"));
    for (const bad of ["../job.json", "input.bin", "clean.ll", "constructor", "__proto__"]) {
      assert.ok(!isArtifactName(bad), bad);
    }
  });

  it("encodes the filename with RFC 5987 and no header injection", () => {
    const name = artifactDownloadName('evil"\r\nX-Injected: 1;.exe', "clean.ll.zst");
    const header = contentDisposition(name);
    assert.ok(!/[\r\n]/.test(header));
    assert.equal((header.match(/"/g) || []).length, 2);
    assert.match(header, /filename\*=UTF-8''/);
    assert.equal(sanitizeStem("../../x/ünï.exe"), "ünï");
    assert.match(contentDisposition("ünï.report.json"), /filename\*=UTF-8''%C3%BCn%C3%AF\.report\.json/);
    assert.equal(sanitizeStem("..."), "binary");
  });
});

describe("SSE relays lift-progress", () => {
  it("emits on progress changes only", () => {
    const seen = new Map();
    const job = (state, phase, round, seq) => ({ id: "j1", lift: { requested: true, state, progress: { phase, round, seq } } });
    assert.deepEqual(diffLiftProgress(seen, [job("running", "lifting", null, 4)]), [
      { id: "j1", state: "running", phase: "lifting", round: null, seq: 4 },
    ]);
    assert.deepEqual(diffLiftProgress(seen, [job("running", "lifting", null, 4)]), []);
    assert.equal(diffLiftProgress(seen, [job("running", "late_discovery", 2, 9)])[0].round, 2);
    assert.equal(diffLiftProgress(seen, [job("completed", "output_write", null, 17)])[0].state, "completed");
    // A lift that was already finished when the stream opened is not replayed.
    const fresh = new Map();
    assert.deepEqual(diffLiftProgress(fresh, [{ id: "j2", lift: { requested: true, state: "completed" } }]), []);
    assert.deepEqual(diffLiftProgress(fresh, [{ id: "j3", triage: true }]), []);
  });
});

describe("lift uploads", () => {
  it("checks hints and extern map", () => {
    assert.equal(checkHints('{"a":1}\n\n{"b":2}\n', 20), null);
    assert.match(checkHints("nope\n", 5), /line 1/);
    assert.match(checkHints("{}", 6 * 1024 * 1024), /5 MB/);
    assert.equal(checkExternMap("0x1400010a0 puts\n140002000 ?foo@@YAXXZ\n", 40), null);
    assert.match(checkExternMap("0x1 bad name!\n", 14), /line 1/);
  });
});

describe("IR index and tokenizer", () => {
  it("indexes define bodies across chunk boundaries", () => {
    const text = 'target triple = "x"\n\ndefine i64 @f(i64 %0) {\n  ret i64 %0\n}\n\ndefine internal void @"q r"() {\nbb:\n  ret void\n}\n';
    const ix = new IrIndexer();
    const buf = Buffer.from(text);
    for (let i = 0; i < buf.length; i += 7) ix.push(buf.subarray(i, i + 7));
    const { functions, totalBytes, totalLines } = ix.finish();
    assert.equal(totalBytes, buf.length);
    assert.equal(totalLines, 10);
    assert.deepEqual(functions.map((f) => [f.name, f.line, f.lines]), [["f", 3, 3], ["q r", 7, 4]]);
    assert.equal(buf.subarray(functions[0].start, functions[0].end).toString(), "define i64 @f(i64 %0) {\n  ret i64 %0\n}\n");
  });

  it("tokenizes without producing markup", () => {
    const toks = tokenizeIrLine('  %3 = call i64 @sub_1(ptr %0, i32 -5) ; <script>');
    assert.equal(toks.map((t) => t.text).join(""), '  %3 = call i64 @sub_1(ptr %0, i32 -5) ; <script>');
    assert.deepEqual(toks.filter((t) => t.kind !== "text").map((t) => t.kind), [
      "local", "keyword", "type", "global", "type", "local", "type", "number", "comment",
    ]);
  });
});

describe("rate limit client address (D4)", () => {
  const req = (h) => ({ headers: { get: (k) => h[k.toLowerCase()] ?? null } });
  it("ignores X-Forwarded-For without a trusted proxy", () => {
    delete process.env.TRUSTED_PROXY_COUNT;
    assert.equal(clientIp(req({ "x-forwarded-for": "1.2.3.4" })), "direct");
  });
  it("takes the address the trusted proxy appended", () => {
    process.env.TRUSTED_PROXY_COUNT = "1";
    assert.equal(clientIp(req({ "x-forwarded-for": "6.6.6.6, 1.2.3.4" })), "1.2.3.4");
    process.env.TRUSTED_PROXY_COUNT = "2";
    assert.equal(clientIp(req({ "x-forwarded-for": "6.6.6.6, 1.2.3.4, 10.0.0.1" })), "1.2.3.4");
    assert.equal(clientIp(req({ "x-forwarded-for": "10.0.0.1" })), "direct");
    delete process.env.TRUSTED_PROXY_COUNT;
  });
});
