"""
lift_args.py — options validation and the pkb-lift argv builder
(LIFTER_INTEGRATION_SPEC.md sections 5.2 and 5.3).

The web sends options as JSON. They are validated against
config/lift_options.schema.json, normalized (defaults filled in), and turned
into argv from constant tables. No client string reaches argv except a
validated VA, a validated section name, or an enum value. No shell is used.
"""

import copy
import hashlib
import json
import os
from functools import lru_cache
from pathlib import Path
from typing import Any, Dict, Iterable, List, Optional, Tuple

from jsonschema import Draft202012Validator

from orchestrator.pe_probe import PEInfo

SCHEMA_PATH = Path(
    os.environ.get(
        "LIFT_OPTIONS_SCHEMA",
        Path(__file__).resolve().parent.parent / "config" / "lift_options.schema.json",
    )
)
LIFTER_BIN = os.environ.get("PKB_LIFT_BIN", "/usr/local/bin/pkb-lift")

USER_MAX_TIMEOUT_S = 600
ADMIN_MAX_TIMEOUT_S = 1800

# Engine-controlled file names (section 3.2, tier X). Relative to the job directory.
INPUT_NAME = "input.bin"
HINTS_NAME = "hints.jsonl"
EXTERN_MAP_NAME = "extern.map"
OUT_DIR = "out"
CLEAN_LL = "clean.ll"
REPORT_JSON = "report.json"
EVENTS_JSONL = "events.jsonl"
EXPORTS_DEF = "exports.def"
BUILD_DIR = "build"

# The five basic switches and the profiles that set them (section 5.2).
BASIC_SWITCHES = (
    "--deobfuscate",
    "--resolve-targets",
    "--refine-signatures",
    "--ipcp",
    "--resolve-exceptions",
)
PROFILES = {
    "standard": {"switches": BASIC_SWITCHES, "max_iterations": 10},
    "fast": {
        "switches": tuple(s for s in BASIC_SWITCHES if s not in ("--resolve-targets", "--ipcp")),
        "max_iterations": 10,
    },
    "thorough": {"switches": BASIC_SWITCHES, "max_iterations": 20},
}

# field -> (flag, kind). kind is "bool", "int" or "str" (str values are enums or
# schema-validated patterns). Order is the argv order.
ADVANCED_FLAGS = (
    ("max_iterations", "--max-iterations", "int"),
    ("crt_boundary", "--crt-boundary", "str"),
    ("crt_startup", "--crt-startup", "str"),
    ("check_image_addresses", "--check-image-addresses", "str"),
    ("strict_semantics", "--strict-semantics", "bool"),
    ("vector_returns", "--vector-returns", "bool"),
    ("translate_indirect_calls", "--translate-indirect-calls", "bool"),
    ("ipcp_closed_world", "--ipcp-closed-world", "bool"),
    ("no_abi", "--no-abi", "bool"),
    ("event_detail", "--event-detail", "str"),
)
DIAGNOSTIC_FLAGS = (
    ("all_functions", "--all-functions", "bool"),
    ("min_func_size", "--min-func-size", "int"),
    ("deobf_section", "--deobf-section", "str"),
    ("block_lift", "--block-lift", "bool"),
    ("signature_solver", "--signature-solver", "str"),
    ("verify_each", "--verify-each", "bool"),
    ("time_passes", "--pkb-time-passes", "bool"),
    ("semantics_overlay", "--semantics-overlay", "bool"),
)

UPLOAD_FLAGS = (
    ("hints", "--hints", HINTS_NAME),
    ("extern_map", "--extern-map", EXTERN_MAP_NAME),
)


class OptionsError(ValueError):
    """Options were rejected. `errors` holds messages that are safe to return."""

    def __init__(self, errors: List[str]):
        super().__init__("; ".join(errors))
        self.errors = errors


@lru_cache(maxsize=1)
def load_schema() -> Dict[str, Any]:
    return json.loads(SCHEMA_PATH.read_text())


@lru_cache(maxsize=1)
def _validator() -> Draft202012Validator:
    schema = load_schema()
    Draft202012Validator.check_schema(schema)
    return Draft202012Validator(schema)


def _object_defaults(schema_node: Dict[str, Any]) -> Dict[str, Any]:
    return {
        key: copy.deepcopy(prop["default"])
        for key, prop in schema_node.get("properties", {}).items()
        if "default" in prop
    }


def _short(path: Iterable[Any]) -> str:
    parts = [str(p) for p in path]
    return ".".join(parts) if parts else "(root)"


def _strings(node: Any, path: str = "") -> Iterable[Tuple[str, str]]:
    """(dotted path, value) for every string in a JSON value."""
    if isinstance(node, str):
        yield path or "(root)", node
    elif isinstance(node, dict):
        for key, value in node.items():
            yield from _strings(value, f"{path}.{key}" if path else str(key))
    elif isinstance(node, list):
        for i, value in enumerate(node):
            yield from _strings(value, f"{path}[{i}]")


def validate_options(
    raw: Any, role: str = "user", coff_available: bool = False
) -> Dict[str, Any]:
    """Validate raw options and return the normalized form.

    Raises OptionsError. `role` comes from X-User-Role, which is trusted only
    together with the engine token.
    """
    if raw is None:
        raw = {}
    if not isinstance(raw, dict):
        raise OptionsError(["options must be a JSON object"])

    errors = [
        f"{_short(e.absolute_path)}: {e.message[:200]}"
        for e in sorted(_validator().iter_errors(raw), key=lambda e: list(e.absolute_path))
    ]
    # JSON Schema "pattern" is a search, and in Python `$` also matches before
    # a trailing newline, so "0x140001000\n" passes ^0x[0-9a-fA-F]{1,16}$.
    # No option value may hold a control character.
    errors += [
        f"{path}: control characters are not allowed"
        for path, value in _strings(raw)
        if any(ord(c) < 0x20 or ord(c) == 0x7F for c in value)
    ]
    if errors:
        raise OptionsError(errors)

    is_admin = role == "admin"
    if "diagnostics" in raw and not is_admin:
        raise OptionsError(["diagnostics: admin only"])
    timeout_cap = ADMIN_MAX_TIMEOUT_S if is_admin else USER_MAX_TIMEOUT_S
    timeout = raw.get("advanced", {}).get("timeout_s")
    if timeout is not None and timeout > timeout_cap:
        raise OptionsError([f"advanced.timeout_s: at most {timeout_cap} for this role"])
    if raw.get("outputs", {}).get("coff_obj") and not coff_available:
        raise OptionsError(["outputs.coff_obj: this engine has no clang-21 (WITH_COFF=0)"])

    props = load_schema()["properties"]
    opts: Dict[str, Any] = {
        "profile": raw.get("profile", props["profile"]["default"]),
        "entry": {**_object_defaults(props["entry"]), **raw.get("entry", {})},
        "outputs": {**_object_defaults(props["outputs"]), **raw.get("outputs", {})},
        "advanced": {**_object_defaults(props["advanced"]), **raw.get("advanced", {})},
    }
    opts["advanced"].setdefault(
        "max_iterations", PROFILES[opts["profile"]]["max_iterations"]
    )
    if "diagnostics" in raw:
        opts["diagnostics"] = {
            **_object_defaults(props["diagnostics"]),
            **raw["diagnostics"],
        }
    return opts


def validate_against_pe(opts: Dict[str, Any], pe: PEInfo) -> None:
    """Checks that need the image: VAs and section names must exist in it."""
    errors = []
    entry = opts["entry"]
    if entry["mode"] == "va" and not pe.is_dll:
        va = int(entry["va"], 16)
        if not pe.in_executable_section(va):
            errors.append("entry.va: not inside an executable section of the image")
    boundary = opts["advanced"]["crt_boundary"]
    if boundary.startswith("0x") and not pe.in_image(int(boundary, 16)):
        errors.append("advanced.crt_boundary: VA is outside the image")
    section = opts.get("diagnostics", {}).get("deobf_section")
    if section is not None and pe.section(section) is None:
        errors.append("diagnostics.deobf_section: no such section in the image")
    if errors:
        raise OptionsError(errors)


def canonical_json(opts: Dict[str, Any]) -> str:
    return json.dumps(opts, sort_keys=True, separators=(",", ":"))


def options_sha256(opts: Dict[str, Any]) -> str:
    return hashlib.sha256(canonical_json(opts).encode()).hexdigest()


def _render(flag: str, kind: str, value: Any) -> str:
    if kind == "bool":
        if not isinstance(value, bool):
            raise TypeError(f"{flag}: expected bool")
        return flag if value else f"{flag}=false"
    if kind == "int":
        if not isinstance(value, int) or isinstance(value, bool):
            raise TypeError(f"{flag}: expected int")
        return f"{flag}={value}"
    if kind == "str":
        if not isinstance(value, str):
            raise TypeError(f"{flag}: expected str")
        return f"{flag}={value}"
    raise ValueError(kind)


def build_argv(
    opts: Dict[str, Any],
    job_dir: Path,
    pe: PEInfo,
    root_va: Optional[int] = None,
    uploads: Iterable[str] = (),
    emit_build: bool = False,
    object_in_kit: bool = False,
) -> List[str]:
    """Build the pkb-lift argv from normalized options. Pure function.

    `root_va` is the resolved root (section 3.4); it is ignored for a DLL,
    which is lifted with --dll. `uploads` names the optional files stored in
    the job directory ("hints", "extern_map").

    `emit_build` (the staged lifter has --emit-build) makes the lifter write
    the harness kit into out/build when `outputs.harness_kit` is on;
    `object_in_kit` (the worker will compile lifted.obj into the kit) adds
    --emit-build-object-in-kit. Both are engine-controlled, never options
    (section 14.3), and come after the user's flags like -o and --report.
    """
    job_dir = Path(job_dir)
    out = job_dir / OUT_DIR
    argv = [LIFTER_BIN, str(job_dir / INPUT_NAME)]

    if pe.is_dll:
        argv.append("--dll")
    else:
        if root_va is None:
            raise ValueError("root_va is required for an executable")
        argv.append(f"--va={root_va:#x}")

    argv.extend(PROFILES[opts["profile"]]["switches"])

    adv = opts["advanced"]
    for field, flag, kind in ADVANCED_FLAGS:
        argv.append(_render(flag, kind, adv[field]))

    diag = opts.get("diagnostics")
    if diag is not None:
        for field, flag, kind in DIAGNOSTIC_FLAGS:
            value = diag[field]
            if field == "min_func_size" and not (
                diag["all_functions"] or diag["deobf_section"] is not None
            ):
                continue
            if field == "deobf_section" and value is None:
                continue
            argv.append(_render(flag, kind, value))

    uploads = set(uploads)
    for name, flag, filename in UPLOAD_FLAGS:
        if name in uploads:
            argv.extend([flag, str(job_dir / filename)])

    argv.extend(
        [
            "-o", str(out / CLEAN_LL),
            "--report", str(out / REPORT_JSON),
            "--event-jsonl", str(out / EVENTS_JSONL),
        ]
    )
    if pe.is_dll:
        argv.extend(["--emit-def", str(out / EXPORTS_DEF)])
    if emit_build and opts["outputs"].get("harness_kit", True):
        argv.append(f"--emit-build={out / BUILD_DIR}")
        if object_in_kit:
            argv.append("--emit-build-object-in-kit")
    return argv
