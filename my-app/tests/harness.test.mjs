import { describe, it } from "node:test";
import assert from "node:assert/strict";

import {
  buildLines,
  defaultArg,
  defaultHarness,
  diffLine,
  kindsForSlot,
  kitFileName,
  parseProgramArgs,
  placeholdersIn,
  prototypeText,
  runLine,
  toToken,
  validateArg,
} from "../lib/lift/harness.js";
import { ARTIFACTS, artifactDownloadName, isArtifactName } from "../lib/lift/artifacts.js";

// A trimmed build.json of edge_stack_args_v143_O2MD (PLAN_WEB_HARNESS.md example 1).
const BUILD = {
  schema: "pkb-lift-build",
  harnesses: [
    { id: "main", exe: "lifted_main.exe", default: true },
    { id: "funcs", exe: "harness_funcs.exe" },
  ],
  steps: {
    windows: [
      { id: "compile_ir", group: "obj", argv: ["clang.exe", "-c", "clean.ll"] },
      { id: "link_main", group: "main", argv: ["lld-link.exe", "/LIBPATH:${MSVC_LIB}", "/LIBPATH:${UCRT_LIB}", "/LIBPATH:${MSVC_LIB}"] },
    ],
  },
};
const DLL_BUILD = { harnesses: [{ id: "dll", exe: "harness_dll.exe", default: true }] };

describe("harness: argument tokens", () => {
  it("encodes the plan's example 1 call of six()", () => {
    const toks = [
      toToken("i32", "2", "i64"),
      toToken("i64", "1000000000000", "i64"),
      toToken("f64", "2.5", "f64"),
      toToken("i32", "-2", "i64"),
      toToken("f32", "0.75", "i64"),
      toToken("i64", "7", "i64"),
    ];
    assert.equal(
      runLine(BUILD, "funcs", { fn: "sub_140001240_native", tokens: toks }),
      ".\\harness_funcs.exe sub_140001240_native i32:2 i64:1000000000000 f64:2.5 i32:-2 f32:0.75 i64:7"
    );
  });

  it("encodes text to hex so no token needs quoting", () => {
    assert.equal(toToken("str", "a b&|;", "i64"), "strhex:612062267c3b");
    assert.equal(toToken("wstr", "Hi", "i64"), "wstrhex:48006900");
    assert.equal(toToken("null", "", "i64"), "null");
  });

  it("rejects shell metacharacters, bad numbers and wrong slots", () => {
    for (const v of ["1;calc", "1 2", "'1'", "\"1\"", "1&2", "1|2", "%PATH%", "0x", "0x12345678901234567", "1e"]) {
      assert.ok(validateArg("i64", v, "i64"), `i64 ${v}`);
    }
    assert.ok(validateArg("u32", "-1", "i64"));
    assert.ok(validateArg("f64", "1;2", "f64"));
    assert.ok(validateArg("bits", "12", "i64"));
    assert.ok(validateArg("v128", "0x1", "v128"));
    assert.ok(validateArg("buf", "2000000", "i64"));
    assert.ok(validateArg("buf", "64:fff", "i64"));
    assert.ok(validateArg("str", "x".repeat(5000), "i64"));
    assert.ok(validateArg("i32", "1", "f64"), "integer kinds do not fit an XMM slot");
    assert.throws(() => toToken("i64", "1;calc", "i64"));
    assert.equal(validateArg("buf", "64:ff", "i64"), null);
    assert.equal(validateArg("f64", "-2.5e3", "f64"), null);
    assert.equal(validateArg("i64", "0x8000000000000000", "i64"), null);
  });

  it("offers only kinds that fit a slot, with plan 5.4 defaults", () => {
    assert.deepEqual(kindsForSlot("v128"), ["bits", "v128"]);
    assert.ok(!kindsForSlot("f64").includes("i32"));
    assert.ok(kindsForSlot("i64").includes("f32"), "a float on the stack is an i64 slot");
    assert.deepEqual(defaultArg("i64"), { kind: "i32", value: "0" });
    assert.deepEqual(defaultArg("f64"), { kind: "f64", value: "0" });
    assert.deepEqual(defaultArg("v128"), { kind: "bits", value: "0x0" });
  });
});

describe("harness: run and build lines", () => {
  it("defaults to the main harness and passes program arguments", () => {
    assert.equal(defaultHarness(BUILD), "main");
    const { args, error } = parseProgramArgs("  -v  input.txt ");
    assert.equal(error, null);
    assert.equal(runLine(BUILD, "main", { programArgs: args }), ".\\lifted_main.exe -v input.txt");
    assert.ok(parseProgramArgs("a;b").error);
    assert.ok(parseProgramArgs("$(calc)").error);
  });

  it("falls back to --list for a symbol that is not a lifted name", () => {
    assert.equal(runLine(BUILD, "funcs", { fn: "x; calc" }), ".\\harness_funcs.exe --list");
  });

  it("quotes a DLL ordinal and renders the differential line", () => {
    assert.equal(runLine(DLL_BUILD, "dll", { exportName: "#7", tokens: ["i32:5"] }), ".\\harness_dll.exe .\\lifted.dll '#7' i32:5");
    assert.equal(runLine(DLL_BUILD, "dll", { exportName: "Sum3", tokens: [] }), ".\\harness_dll.exe .\\lifted.dll Sum3");
    assert.equal(runLine(DLL_BUILD, "dll", { exportName: "a b" }), ".\\harness_dll.exe .\\lifted.dll --list");
    assert.equal(diffLine(DLL_BUILD, "Sum3", ["i32:1"]), ".\\harness_dll.exe --diff <original.dll> .\\lifted.dll Sum3 i32:1");
  });

  it("builds with the generated scripts and names the kit after the upload", () => {
    assert.equal(kitFileName("C:\\x\\my sample.exe"), "my_sample.harness-kit.zip");
    assert.deepEqual(buildLines("funcs", "windows", "a.harness-kit.zip"), [
      "Expand-Archive .\\a.harness-kit.zip -DestinationPath . -Force; Set-Location .\\kit",
      "powershell -NoProfile -ExecutionPolicy Bypass -File .\\build.ps1 -Harness funcs",
    ]);
    assert.deepEqual(buildLines("all", "linux", "a.zip"), ["unzip -o a.zip && cd kit", "PKB_WINSDK=~/winsdk ./build.sh all"]);
    assert.deepEqual(placeholdersIn(BUILD.steps.windows), ["MSVC_LIB", "UCRT_LIB"]);
  });

  it("prints prototypes with the calling convention", () => {
    const fn = { symbol: "sub_1400013d0_native", signature: { cc: "vectorcall", ret: "v128", params: ["v128", "f64"] } };
    assert.equal(prototypeText(fn), "v128 __vectorcall sub_1400013d0_native(v128, f64)");
  });
});

describe("harness: artifact allowlist (W3)", () => {
  it("serves build.json and harness-kit.zip with fixed types and caps", () => {
    assert.ok(isArtifactName("build.json") && isArtifactName("harness-kit.zip"));
    assert.equal(ARTIFACTS["harness-kit.zip"].contentType, "application/zip");
    assert.equal(ARTIFACTS["build.json"].contentType, "application/json");
    assert.equal(artifactDownloadName("s.exe", "harness-kit.zip"), "s.harness-kit.zip");
    assert.ok(!isArtifactName("build/build.json"));
  });
});
