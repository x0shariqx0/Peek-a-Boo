"""build_argv table tests and options validation (LIFTER_INTEGRATION_SPEC.md 5.2, 5.3, 9)."""

from pathlib import Path

import pytest

from orchestrator import lift_args
from orchestrator.lift_args import (
    ADVANCED_FLAGS,
    BASIC_SWITCHES,
    DIAGNOSTIC_FLAGS,
    OptionsError,
    build_argv,
    load_schema,
    options_sha256,
    validate_against_pe,
    validate_options,
)
from orchestrator.pe_probe import PEInfo, Section

JOB = Path("/work/00000000-0000-4000-8000-000000000000")
EXE = PEInfo(
    image_base=0x140000000,
    image_size=0x10000,
    entry_va=0x14000429C,
    is_dll=False,
    sections=[
        Section(".text", 0x140001000, 0x140005000, True),
        Section(".rdata", 0x140005000, 0x140007000, False),
    ],
)
DLL = PEInfo(0x180000000, 0x10000, 0x180001000, True, [Section(".text", 0x180001000, 0x180004000, True)])


def argv_for(raw=None, role="user", pe=EXE, root=0x140002000, uploads=()):
    opts = validate_options(raw or {}, role=role)
    return build_argv(opts, JOB, pe, root_va=root, uploads=uploads)


# ── Defaults and profiles ───────────────────────────────────


def test_default_argv_is_standard_gate_configuration():
    argv = argv_for()
    assert argv[0] == lift_args.LIFTER_BIN
    assert argv[1] == str(JOB / "input.bin")
    assert "--va=0x140002000" in argv
    for switch in BASIC_SWITCHES:
        assert switch in argv
    assert "--max-iterations=10" in argv
    assert argv[-6:] == [
        "-o", str(JOB / "out/clean.ll"),
        "--report", str(JOB / "out/report.json"),
        "--event-jsonl", str(JOB / "out/events.jsonl"),
    ]
    assert not any(a.startswith(("--all-functions", "--dll", "--emit-def", "--hints")) for a in argv)


def test_fast_profile_drops_resolve_targets_and_ipcp():
    argv = argv_for({"profile": "fast"})
    assert "--resolve-targets" not in argv and "--ipcp" not in argv
    assert {"--deobfuscate", "--refine-signatures", "--resolve-exceptions"} <= set(argv)


def test_thorough_profile_sets_20_iterations_unless_overridden():
    assert "--max-iterations=20" in argv_for({"profile": "thorough"})
    argv = argv_for({"profile": "thorough", "advanced": {"max_iterations": 7}})
    assert "--max-iterations=7" in argv and "--max-iterations=20" not in argv


@pytest.mark.parametrize(
    "field,value,expected",
    [
        ("max_iterations", 50, "--max-iterations=50"),
        ("crt_boundary", "none", "--crt-boundary=none"),
        ("crt_boundary", "0x140003000", "--crt-boundary=0x140003000"),
        ("crt_startup", "off", "--crt-startup=off"),
        ("check_image_addresses", "error", "--check-image-addresses=error"),
        ("strict_semantics", True, "--strict-semantics"),
        ("vector_returns", False, "--vector-returns=false"),
        ("translate_indirect_calls", False, "--translate-indirect-calls=false"),
        ("ipcp_closed_world", True, "--ipcp-closed-world"),
        ("no_abi", True, "--no-abi"),
        ("event_detail", "detailed", "--event-detail=detailed"),
    ],
)
def test_every_advanced_field(field, value, expected):
    assert expected in argv_for({"advanced": {field: value}})


@pytest.mark.parametrize(
    "diag,expected,absent",
    [
        ({"all_functions": True}, ["--all-functions", "--min-func-size=64"], []),
        ({"all_functions": True, "min_func_size": 128}, ["--min-func-size=128"], []),
        ({}, ["--all-functions=false"], ["--min-func-size=64"]),
        ({"deobf_section": ".vmp0"}, ["--deobf-section=.vmp0", "--min-func-size=64"], []),
        ({"block_lift": True}, ["--block-lift"], []),
        ({"signature_solver": "shadow"}, ["--signature-solver=shadow"], []),
        ({"verify_each": True}, ["--verify-each"], []),
        ({"time_passes": True}, ["--pkb-time-passes"], []),
        ({"semantics_overlay": False}, ["--semantics-overlay=false"], []),
    ],
)
def test_every_diagnostics_field(diag, expected, absent):
    argv = argv_for({"diagnostics": diag}, role="admin")
    for flag in expected:
        assert flag in argv
    for flag in absent:
        assert flag not in argv


def test_tables_cover_every_schema_field():
    props = load_schema()["properties"]
    assert {f for f, _, _ in ADVANCED_FLAGS} == set(props["advanced"]["properties"]) - {"timeout_s"}
    assert {f for f, _, _ in DIAGNOSTIC_FLAGS} == set(props["diagnostics"]["properties"])


def test_dll_uses_dll_flag_and_emit_def_without_va():
    argv = argv_for(pe=DLL, root=None)
    assert "--dll" in argv
    assert not any(a.startswith("--va") for a in argv)
    assert argv[-2:] == ["--emit-def", str(JOB / "out/exports.def")]


def test_executable_needs_a_root():
    with pytest.raises(ValueError):
        argv_for(root=None)


def test_uploads_use_engine_paths():
    argv = argv_for(uploads=["hints", "extern_map"])
    i = argv.index("--hints")
    assert argv[i + 1] == str(JOB / "hints.jsonl")
    i = argv.index("--extern-map")
    assert argv[i + 1] == str(JOB / "extern.map")


# ── Rejections ──────────────────────────────────────────────


@pytest.mark.parametrize(
    "raw",
    [
        {"dump_ir": True},
        {"advanced": {"dump_ir": True}},
        {"entry": {"mode": "auto", "file": "/etc/passwd"}},
        {"outputs": {"pdb": True}},
        {"diagnostics": {"raw": True}},
        {"profile": "turbo"},
        {"entry": {"mode": "va"}},
        {"entry": {"mode": "auto", "va": "0x140001000"}},
        {"entry": {"mode": "va", "va": "140001000"}},
        {"entry": {"mode": "va", "va": "0x140001000 --dump-ir"}},
        {"entry": {"mode": "va", "va": "0x11112222333344445"}},
        {"advanced": {"crt_boundary": "--dump-ir"}},
        {"advanced": {"crt_boundary": "auto\n--dump-ir"}},
        {"advanced": {"max_iterations": 0}},
        {"advanced": {"max_iterations": 51}},
        {"advanced": {"max_iterations": "10"}},
        {"advanced": {"max_iterations": True}},
        {"advanced": {"strict_semantics": "yes"}},
        {"advanced": {"timeout_s": 10}},
        "not an object",
        [],
    ],
)
def test_schema_rejects(raw):
    with pytest.raises(OptionsError):
        validate_options(raw, role="admin")


def test_diagnostics_rejected_for_non_admin():
    with pytest.raises(OptionsError, match="admin only"):
        validate_options({"diagnostics": {}}, role="user")
    with pytest.raises(OptionsError):
        validate_options({"diagnostics": {"deobf_section": ".text"}}, role="viewer")


def test_deobf_section_pattern():
    for bad in ["text", ".toolongname", "./x", ".a b", "..", ".a;b"]:
        with pytest.raises(OptionsError):
            validate_options({"diagnostics": {"deobf_section": bad}}, role="admin")


def test_timeout_caps_by_role():
    with pytest.raises(OptionsError):
        validate_options({"advanced": {"timeout_s": 900}}, role="user")
    assert validate_options({"advanced": {"timeout_s": 1800}}, role="admin")["advanced"]["timeout_s"] == 1800
    with pytest.raises(OptionsError):
        validate_options({"advanced": {"timeout_s": 1801}}, role="admin")


def test_coff_needs_clang():
    with pytest.raises(OptionsError):
        validate_options({"outputs": {"coff_obj": True}}, coff_available=False)
    assert validate_options({"outputs": {"coff_obj": True}}, coff_available=True)["outputs"]["coff_obj"]


def test_va_must_be_in_an_executable_section():
    validate_against_pe(validate_options({"entry": {"mode": "va", "va": "0x140001000"}}), EXE)
    for va in ["0x140005000", "0x140000000", "0x1"]:
        with pytest.raises(OptionsError):
            validate_against_pe(validate_options({"entry": {"mode": "va", "va": va}}), EXE)


def test_crt_boundary_and_section_must_exist_in_image():
    with pytest.raises(OptionsError):
        validate_against_pe(validate_options({"advanced": {"crt_boundary": "0x1"}}), EXE)
    with pytest.raises(OptionsError):
        validate_against_pe(
            validate_options({"diagnostics": {"deobf_section": ".vmp0"}}, role="admin"), EXE
        )


# ── No user string reaches argv unvalidated ─────────────────


def test_only_table_flags_and_engine_paths_in_argv():
    raw = {
        "entry": {"mode": "va", "va": "0x140001000"},
        "profile": "thorough",
        "advanced": {"crt_boundary": "0x140003000", "event_detail": "detailed"},
        "diagnostics": {"all_functions": True, "deobf_section": ".text"},
    }
    argv = argv_for(raw, role="admin", root=0x140001000, uploads=["hints"])
    known = {flag for _, flag, _ in ADVANCED_FLAGS + DIAGNOSTIC_FLAGS} | set(BASIC_SWITCHES)
    known |= {"--va", "--dll", "-o", "--report", "--event-jsonl", "--emit-def", "--hints", "--extern-map"}
    for arg in argv[2:]:
        if arg.startswith("-"):
            assert arg.split("=", 1)[0] in known, arg
        else:
            assert arg.startswith(str(JOB) + "/"), arg
    assert not any("dump" in a or "trace" in a or "scan" in a for a in argv)


def test_options_hash_is_canonical():
    a = validate_options({"profile": "fast", "advanced": {"no_abi": True}})
    b = validate_options({"advanced": {"no_abi": True}, "profile": "fast"})
    assert options_sha256(a) == options_sha256(b)
    assert options_sha256(a) != options_sha256(validate_options({"profile": "fast"}))


def test_harness_kit_defaults_on_and_never_touches_argv():
    opts = validate_options({})
    assert opts["outputs"]["harness_kit"] is True
    off = validate_options({"outputs": {"harness_kit": False}})
    assert off["outputs"]["harness_kit"] is False
    # The kit is made by the engine after the lift: the lifter argv is the same either way.
    pe = PEInfo(image_base=0x140000000, image_size=0x10000, entry_va=0x140001000, is_dll=False)
    assert build_argv(opts, Path("/w/j"), pe, root_va=0x140001000) == build_argv(off, Path("/w/j"), pe, root_va=0x140001000)
    assert options_sha256(opts) != options_sha256(off)


# ── The lifter's kit flags (section 14.3) ───────────────────


def test_emit_build_flags_only_with_the_kit_and_after_user_flags():
    pe = PEInfo(image_base=0x140000000, image_size=0x10000, entry_va=0x140001000, is_dll=False)
    on = validate_options({})
    off = validate_options({"outputs": {"harness_kit": False}})
    argv = build_argv(on, JOB, pe, root_va=0x140001000, emit_build=True, object_in_kit=True)
    assert argv[-2:] == [f"--emit-build={JOB / 'out/build'}", "--emit-build-object-in-kit"]
    assert argv.index("--report") < argv.index(f"--emit-build={JOB / 'out/build'}")
    only_dir = build_argv(on, JOB, pe, root_va=0x140001000, emit_build=True)
    assert only_dir[-1] == f"--emit-build={JOB / 'out/build'}"
    assert "--emit-build-object-in-kit" not in only_dir
    for argv in (
        build_argv(off, JOB, pe, root_va=0x140001000, emit_build=True, object_in_kit=True),
        build_argv(on, JOB, pe, root_va=0x140001000),
        build_argv(on, JOB, pe, root_va=0x140001000, object_in_kit=True),
    ):
        assert not any(a.startswith("--emit-build") for a in argv)


def test_dll_kit_keeps_emit_def_next_to_emit_build():
    argv = build_argv(validate_options({}), JOB, DLL, emit_build=True, object_in_kit=True)
    assert argv[argv.index("--emit-def") + 1] == str(JOB / "out/exports.def")
    assert f"--emit-build={JOB / 'out/build'}" in argv


@pytest.mark.parametrize("raw", [
    {"outputs": {"emit_build": True}},
    {"outputs": {"harness_kit": "out/build"}},
    {"advanced": {"emit_build": "/tmp/x"}},
    {"advanced": {"emit_build_object_in_kit": True}},
])
def test_kit_flags_are_never_options(raw):
    with pytest.raises(OptionsError):
        validate_options(raw, role="admin")
