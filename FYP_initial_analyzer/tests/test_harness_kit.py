"""Harness kit generator (orchestrator/harness_kit.py, PLAN_WEB_HARNESS.md sections 5 to 7)."""

import json
import shutil
import subprocess
import zipfile
from pathlib import Path

import pytest

from orchestrator import harness_kit as hk

FIX = Path(__file__).resolve().parent / "fixtures" / "harness"
CLANG = shutil.which("clang-21")
needs_clang = pytest.mark.skipif(CLANG is None, reason="clang-21 not installed")


def make_job(tmp_path, name, strategy, va):
    out = tmp_path / "out"
    out.mkdir()
    shutil.copy(FIX / f"{name}.ll", out / "clean.ll")
    shutil.copy(FIX / f"{name}.report.json", out / "report.json")
    if (FIX / f"{name}.def").is_file():
        shutil.copy(FIX / f"{name}.def", out / "exports.def")
    image = FIX / (f"{name}.dll" if strategy == "dll" else f"{name}.exe")
    record = {"root": {"strategy": strategy, "va": va}, "options": {}, "filename": image.name,
              "lifter": {"binary_sha256": "x" * 64, "commit": "c"}}
    return out, image, record


def run(argv, cwd):
    return subprocess.run(argv, cwd=cwd, capture_output=True).returncode


def kit(tmp_path, name, strategy, va, clang=None):
    out, image, record = make_job(tmp_path, name, strategy, va)
    summary = hk.build_kit(out, image, record, clang=clang, run=run if clang else None)
    build = json.loads((out / "build" / "build.json").read_text())
    return out, summary, build


# ── Rule table ──────────────────────────────────────────────


@pytest.mark.parametrize("dlls,profile", [
    (["KERNEL32.dll", "VCRUNTIME140.dll", "api-ms-win-crt-runtime-l1-1-0.dll"], "ucrt"),
    (["KERNEL32.dll"], "static"),
    (["MSVCR100.dll", "KERNEL32.dll"], "v100"),
    (["msvcp100.dll"], "v100"),
    (["KERNEL32.dll", "msvcrt.dll"], "msvcrt_legacy"),
    (["MSVCR120.dll"], "unsupported:msvcr120.dll"),
    (["ucrtbase.dll"], "ucrt"),
])
def test_crt_profile(dlls, profile):
    assert hk.classify_crt(dlls)[0] == profile


def test_extra_libs_skip_crt_and_profile_libs_and_unsafe_names():
    libs, dropped, openssl = hk.extra_libs(
        ["KERNEL32.dll", "d2d1.dll", "api-ms-win-core-synch-l1-2-0.dll", "VCRUNTIME140.dll",
         "libcrypto-3-x64.dll", "evil dll&calc.dll", "-opt.dll"],
        hk.UCRT_LIBS,
    )
    assert libs == ["d2d1.lib", "libcrypto-3-x64.lib"]
    assert openssl and dropped == ["evil dll&calc.dll", "-opt.dll"]


def test_entry_kind():
    base = {"is_dll": False, "subsystem_id": 3, "import_names": set()}
    assert hk.classify_entry(base, {"strategy": "main", "va": 1}, False) == ("main", "default")
    assert hk.classify_entry({**base, "import_names": {"__p___wargv"}}, {"strategy": "main", "va": 1}, False)[0] == "wmain"
    assert hk.classify_entry({**base, "subsystem_id": 2}, {"strategy": "main", "va": 1}, False)[0] == "winmain"
    assert hk.classify_entry({**base, "subsystem_id": 2, "import_names": {"_wcmdln"}},
                             {"strategy": "main", "va": 1}, False)[0] == "wwinmain"
    assert hk.classify_entry(base, {"strategy": "pe_entry", "va": 1}, False)[0] == "entry"
    assert hk.classify_entry(base, {"strategy": "main", "va": 1}, True)[0] == "none"
    assert hk.classify_entry({**base, "is_dll": True}, {"strategy": "dll", "va": None}, False)[0] == "dll"


# ── IR parsing ──────────────────────────────────────────────


def test_ir_prototypes_of_stack_args():
    ir = hk.read_ir_facts(FIX / "stack_args.ll")
    by = {f["name"]: f for f in ir["functions"]}
    assert by["sub_140001010_native"]["params"] == []
    assert by["sub_140001240_native"]["params"] == ["i", "i", "d", "i", "i", "i"]
    assert by["sub_140001280_native"]["ret"] == "v128"
    assert by["sub_140001280_native"]["address_taken"] is True
    assert len(by["sub_140001340_native"]["params"]) == 20
    assert "__pkb_translate_code" not in by  # internal helpers are not public entries


def test_define_parser_vectorcall_and_quoted_name():
    d = hk._parse_define('define dso_local x86_vectorcallcc <2 x i64> @"\\01sub_1400013d0_native"'
                         '(<2 x i64> %arg0, <2 x i64> %arg1, double %arg2) #3 {')
    assert d["name"] == "sub_1400013d0_native" and d["cc"] == "vectorcall"
    assert d["params"] == ["v", "v", "d"] and d["attr_groups"] == [3]


def test_c_string_escapes_hostile_names():
    assert hk.c_string('a"b\\c\n\x01?') == '"a\\"b\\\\c\\012\\001\\?"'


# ── Kits ────────────────────────────────────────────────────


def test_kit_ucrt_main(tmp_path):
    out, summary, build = kit(tmp_path, "stack_args", "main", "0x140001010")
    f = build["facts"]
    assert build["schema"] == "pkb-lift-build" and build["schema_version"] == 1
    assert f["crt_profile"] == "ucrt" and f["entry_kind"] == "main"
    assert f["entry_symbol"] == "sub_140001010_native" and f["subsystem"] == "console"
    assert [h["id"] for h in build["harnesses"]] == ["main", "funcs"]
    linux = {s["id"]: s["argv"] for s in build["steps"]["linux"]}
    # The compile line is the Tier 2 line, token by token (tests/lift_wave.sh:26).
    assert linux["compile_ir"] == ["clang-21", "-Wno-override-module", "-target", "x86_64-pc-windows-msvc", "-O3",
                                   "-fno-stack-protector", "-mno-stack-arg-probe", "-mllvm", "-trap-unreachable",
                                   "-c", "clean.ll", "-o", "lifted.obj"]
    link = linux["link_main"]
    assert link[:7] == ["lld-link-21", "/nologo", "/OUT:lifted_main.exe", "/MAP:lifted_main.exe.map",
                        "/SUBSYSTEM:CONSOLE", "/MACHINE:X64", "/NODEFAULTLIB:libcmt.lib"]
    assert link[-len(hk.UCRT_LIBS):] == hk.UCRT_LIBS
    assert "harness_main.obj" in link and "lifted.obj" in link
    assert not any(a.startswith("/IGNORE") or a == "/NODEFAULTLIB" for a in link)
    main_c = (out / "build" / "harness_main.c").read_text()
    assert "extern int __cdecl sub_140001010_native(int argc, char **argv, char **envp);" in main_c
    with zipfile.ZipFile(out / "harness-kit.zip") as zf:
        names = set(zf.namelist())
    assert {"kit/build.json", "kit/build.ps1", "kit/build.sh", "kit/harness_main.c", "kit/harness_funcs.c",
            "kit/README.txt", "kit/clean.ll"} <= names
    assert summary["crt_profile"] == "ucrt"


def test_kit_v100_warns_about_main_arity(tmp_path):
    _, _, build = kit(tmp_path, "noreturn_v100", "main", "0x140001130")
    assert build["facts"]["crt_profile"] == "v100"
    assert build["profile"]["libpaths"] == ["${VC10_LIB}", "${SDK71_LIB}", "${PKB_LIBS}"]
    assert any("5 parameters" in w for w in build["warnings"])


def test_kit_dll(tmp_path):
    out, _, build = kit(tmp_path, "dll_exports", "dll", None)
    f = build["facts"]
    assert f["is_dll"] and f["entry_kind"] == "dll" and f["entry_symbol"] == "sub_180001000_native"
    link = {s["id"]: s["argv"] for s in build["steps"]["windows"]}["link_dll"]
    assert "/DLL" in link and "/DEF:exports.def" in link and "/ENTRY:sub_180001000_native" in link
    assert not any(a.startswith("/SUBSYSTEM") for a in link)
    ex = {e["name"]: e for e in f["exports"]}
    assert ex["Sum3"]["callable"] and not ex["g_table"]["callable"] and ex["FwdCmp"]["forwarder"]
    dll_c = (out / "build" / "harness_dll.c").read_text()
    assert '"Sum3"' in dll_c and '"pkb_noname_7"' in dll_c


def test_no_sample_string_reaches_a_command_line(tmp_path):
    _, _, build = kit(tmp_path, "dll_exports", "dll", None)
    names = {e["name"] for e in build["facts"]["exports"]}
    for os_steps in build["steps"].values():
        for s in os_steps:
            for tok in s["argv"]:
                assert not any(n in tok for n in names), tok


def test_pe_entry_root_links_with_entry(tmp_path):
    _, _, build = kit(tmp_path, "stack_args", "pe_entry", "0x140001520")
    assert build["facts"]["entry_kind"] == "entry"
    link = {s["id"]: s["argv"] for s in build["steps"]["linux"]}["link_entry"]
    assert "/ENTRY:sub_140001520_native" in link
    assert any("experimental" in w for w in build["warnings"])


@needs_clang
def test_generated_harnesses_compile_and_reference_lifted_symbols(tmp_path):
    out, _, build = kit(tmp_path, "stack_args", "main", "0x140001010", clang=CLANG)
    assert build["checks"] == {"harness_main.c": "compiled", "harness_funcs.c": "compiled"}
    nm = shutil.which("llvm-nm-21")
    if nm is None:
        pytest.skip("llvm-nm-21 not installed")
    subprocess.run([CLANG, *hk.COMPILE_IR, "-c", "clean.ll", "-o", "lifted.obj"], cwd=out, check=True,
                   capture_output=True)
    defined = subprocess.run([nm, "--defined-only", "lifted.obj"], cwd=out, capture_output=True, text=True).stdout
    undefined = subprocess.run([nm, "-u", "build/harness_funcs.obj"], cwd=out, capture_output=True, text=True).stdout
    wanted = {l.split()[-1] for l in undefined.splitlines() if "sub_" in l}
    assert wanted and all(f" T {s}" in defined for s in wanted)


@needs_clang
def test_dll_harness_compiles(tmp_path):
    _, _, build = kit(tmp_path, "dll_exports", "dll", None, clang=CLANG)
    assert build["checks"]["harness_dll.c"] == "compiled"


@needs_clang
def test_vectorcall_entry_keeps_its_undecorated_name(tmp_path):
    """Plan 5.4 (unconfirmed there): the asm label must give plain sub_<va>_native, not name@@bytes."""
    nm = shutil.which("llvm-nm-21")
    if nm is None:
        pytest.skip("llvm-nm-21 not installed")
    fn = {"name": "sub_1400013d0_native", "cc": "vectorcall", "ret": "v128", "params": ["v", "v", "d"],
          "variadic": False, "notes": []}
    (tmp_path / "h.c").write_text(hk.render_funcs_harness([fn], "t"))
    subprocess.run([CLANG, *hk.COMPILE_C, "-w", "h.c", "-o", "h.obj"], cwd=tmp_path, check=True)
    syms = subprocess.run([nm, "-u", "h.obj"], cwd=tmp_path, capture_output=True, text=True).stdout.split()
    assert "sub_1400013d0_native" in syms and not any("@@" in s for s in syms)



# ── Fallback fix: msvcrt_legacy.def (WD.11 item 1) ──────────


def test_fallback_msvcrt_legacy_def_leaves_out_startup_names(tmp_path):
    out, _, record = make_job(tmp_path, "stack_args", "main", "0x140001010")
    image = FIX / "edge_variadic_mingw.exe"
    hk.build_kit(out, image, record)
    build = json.loads((out / "build" / "build.json").read_text())
    assert build["facts"]["crt_profile"] == "msvcrt_legacy"
    assert build["generator"] == {**build["generator"], "name": "peekaboo-web-kit", "version": 2}
    lines = (out / "build" / "msvcrt_legacy.def").read_text().splitlines()
    names = {l.strip() for l in lines[2:]}
    assert lines[:2] == ["LIBRARY msvcrt.dll", "EXPORTS"] and "__getmainargs" in names
    assert not names & hk.STARTUP_DEFINED_NAMES
    imported = {n for d in hk.read_image_facts(image)["imports"] if d["name"].lower() == "msvcrt.dll"
                for n in d["names"]}
    assert "_onexit" in imported  # the image does import it; the .def must not


# ── The lifter's kit (pkb-lift --emit-build, section 14.3) ──

LIFTER_KIT = FIX / "stack_args.emit_build"


def lifter_job(tmp_path, obj=True):
    out = tmp_path / "out"
    (out / "build").mkdir(parents=True)
    for p in LIFTER_KIT.iterdir():
        shutil.copy(p, out / "build" / p.name)
    shutil.copy(FIX / "stack_args.ll", out / "clean.ll")
    shutil.copy(FIX / "stack_args.report.json", out / "report.json")
    if obj:
        (out / "build" / "lifted.obj").write_bytes(b"\x64\x86fake-coff")
    record = {"lifter": {"binary_sha256": "c" * 64, "commit": "4ea3150"}}
    return out, record


def test_lifter_kit_engine_fields_only(tmp_path):
    out, record = lifter_job(tmp_path)
    before = json.loads((LIFTER_KIT / "build.json").read_text())
    build = hk.finish_lifter_kit(out, record, engine_warnings=["lifted.obj not produced: run build.ps1 -CompileIr"])
    on_disk = json.loads((out / "build" / "build.json").read_text())
    assert on_disk == build and list(on_disk) == list(before)
    assert build["tool"] == {"lifter": "c" * 64, "lifter_commit": "4ea3150", "llvm": "21"}
    assert build["generator"] == {"name": "pkb-lift", "version": 1}
    assert build["warnings"] == before["warnings"] + ["lifted.obj not produced: run build.ps1 -CompileIr"]
    for key in ("facts", "steps", "harnesses", "sources", "inputs", "kit", "profile", "run"):
        assert build[key] == before[key], key
    for name in ("harness_main.c", "harness_funcs.c", "build.ps1", "build.sh", "README.txt"):
        assert (out / "build" / name).read_bytes() == (LIFTER_KIT / name).read_bytes(), name
    assert hk.kit_summary(build) == {
        "crt_profile": "ucrt", "entry_kind": "main", "entry_symbol": "sub_140001010_native",
        "functions": len(before["facts"]["functions"]), "harnesses": ["main", "funcs"],
        "warnings": len(before["warnings"]) + 1, "generator": "pkb-lift",
    }


def test_lifter_kit_zip_layout(tmp_path):
    out, record = lifter_job(tmp_path)
    build = hk.finish_lifter_kit(out, record)
    assert build["inputs"]["ll"] == "../clean.ll" and build["inputs"]["report"] == "../report.json"
    hk.zip_lifter_kit(out, build)
    with zipfile.ZipFile(out / "harness-kit.zip") as zf:
        infos = {i.filename: i for i in zf.infolist()}
        assert zf.read("clean.ll") == (out / "clean.ll").read_bytes()
    assert set(infos) == {"clean.ll", "report.json", "kit/build.json", "kit/build.ps1", "kit/build.sh",
                          "kit/README.txt", "kit/harness_main.c", "kit/harness_funcs.c", "kit/lifted.obj"}
    assert all(i.date_time == (2026, 1, 1, 0, 0, 0) for i in infos.values())
    assert infos["kit/build.sh"].external_attr >> 16 == 0o755
    assert infos["kit/build.json"].external_attr >> 16 == 0o644


def test_lifter_kit_zip_skips_symlinks_and_puts_the_dll_def_beside_kit(tmp_path):
    out, record = lifter_job(tmp_path)
    (out / "build" / "evil").symlink_to("/etc/passwd")
    (out / "exports.def").write_text("EXPORTS\n  Sum3=sub_180001150_native\n")
    shutil.copy(out / "exports.def", out / "build" / "exports.def")
    data = json.loads((out / "build" / "build.json").read_text())
    data["inputs"]["def"] = "../exports.def"
    data["inputs"]["image"] = "../../input.bin"
    (out / "build" / "build.json").write_text(json.dumps(data))
    build = hk.finish_lifter_kit(out, record)
    hk.zip_lifter_kit(out, build)
    with zipfile.ZipFile(out / "harness-kit.zip") as zf:
        names = set(zf.namelist())
    assert {"exports.def", "kit/exports.def"} <= names
    assert "kit/evil" not in names and "input.bin" not in names and not any(".." in n for n in names)


def test_lifter_kit_large_clean_ll_stays_out_of_the_zip(tmp_path, monkeypatch):
    monkeypatch.setattr(hk, "MAX_LL_IN_KIT", 16)
    out, record = lifter_job(tmp_path)
    build = hk.finish_lifter_kit(out, record)
    hk.zip_lifter_kit(out, build)
    with zipfile.ZipFile(out / "harness-kit.zip") as zf:
        names = set(zf.namelist())
    assert "clean.ll" not in names and "report.json" in names
    assert any("clean.ll" in w and "next to the kit folder" in w for w in build["warnings"])
    assert "NOTE: clean.ll" in (out / "build" / "README.txt").read_text()


@pytest.mark.parametrize("content", [None, "{not json", json.dumps({"schema": "other"})])
def test_lifter_kit_rejects_a_missing_or_foreign_build_json(tmp_path, content):
    out, record = lifter_job(tmp_path)
    if content is None:
        (out / "build" / "build.json").unlink()
    else:
        (out / "build" / "build.json").write_text(content)
    with pytest.raises(hk.KitError):
        hk.finish_lifter_kit(out, record)


def test_kit_generator_names():
    assert hk.kit_generator(True) == ("pkb-lift", 1)
    assert hk.kit_generator(False) == ("peekaboo-web-kit", hk.GENERATOR_VERSION)


@needs_clang
def test_lifter_kit_compile_check_leaves_the_kit_as_written(tmp_path):
    out, record = lifter_job(tmp_path)
    build = hk.finish_lifter_kit(out, record, clang=CLANG, run=run)
    assert build["checks"] == {"harness_main.c": "compiled", "harness_funcs.c": "compiled"}
    assert sorted(p.name for p in (out / "build").iterdir()) == sorted(
        [p.name for p in LIFTER_KIT.iterdir()] + ["lifted.obj"])
    assert not (out / ".kit-check").exists()
