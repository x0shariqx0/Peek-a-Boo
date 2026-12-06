"""
healthcheck.py — container health check (LIFTER_INTEGRATION_SPEC.md section 4.2).

    python3 -m orchestrator.healthcheck     exit 0 when healthy, 1 otherwise

Healthy means all of:
  - the lifter binary runs (`pkb-lift --version`);
  - amd64_avx.bc is in the remill semantics directory;
  - the file named by PKB_LIFTER_SEMANTICS_OVERLAY exists;
  - WORK_DIR is writable.
"""

import os
import shutil
import subprocess
import sys
import tempfile
from functools import lru_cache
from pathlib import Path
from typing import Any, Dict, Tuple

LIFTER_BIN = os.environ.get("PKB_LIFT_BIN", "/usr/local/bin/pkb-lift")
SEMANTICS_DIR = Path(os.environ.get("PKB_SEMANTICS_DIR", "/usr/local/share/remill/21/semantics"))
VERSION_FILE = Path(os.environ.get("PKB_LIFTER_VERSION_FILE", "/opt/pkb/LIFTER_VERSION"))
WORK_DIR = Path(os.environ.get("WORK_DIR", "/work"))


def lifter_version() -> Dict[str, str]:
    """commit, binary sha256 and LLVM package from LIFTER_VERSION (no secrets)."""
    info: Dict[str, str] = {}
    try:
        for line in VERSION_FILE.read_text().splitlines():
            key, sep, value = line.partition("=")
            if sep and key in ("commit", "dirty", "binary_sha256", "llvm_package", "llvm_lib", "build_date"):
                info[key] = value.strip()
    except OSError:
        pass
    try:
        # Written at image build: the libllvm21 actually installed.
        info["llvm_installed"] = (VERSION_FILE.parent / "LLVM_INSTALLED").read_text().strip()
    except OSError:
        pass
    return info


def checks() -> Dict[str, Any]:
    result: Dict[str, Any] = {}
    try:
        proc = subprocess.run(
            [LIFTER_BIN, "--version"], capture_output=True, timeout=20,
            env={"PATH": "/usr/bin:/bin", "LANG": "C.UTF-8"},
        )
        result["lifter_runs"] = proc.returncode == 0
    except (OSError, subprocess.TimeoutExpired):
        result["lifter_runs"] = False
    result["semantics"] = (SEMANTICS_DIR / "amd64_avx.bc").is_file()
    overlay = os.environ.get("PKB_LIFTER_SEMANTICS_OVERLAY", "")
    result["overlay"] = bool(overlay) and Path(overlay).is_file()
    try:
        with tempfile.NamedTemporaryFile(dir=WORK_DIR, prefix=".health-"):
            pass
        result["work_writable"] = True
    except OSError:
        result["work_writable"] = False
    result["ok"] = all(result.values())
    return result


def coff_available() -> bool:
    return shutil.which("clang-21") is not None


def lifter_kit_flags() -> Dict[str, bool]:
    """Which kit flags the lifter that runs the lifts has (LIFTER_INTEGRATION_SPEC.md 14.3).

    Read once per process and binary from `pkb-lift --help-hidden`.
    PKB_KIT_GENERATOR overrides the probe: "engine" forces the fallback
    generator (harness_kit.build_kit), "lifter" trusts the lifter without
    asking it, "auto" (default) asks it.
    """
    mode = os.environ.get("PKB_KIT_GENERATOR", "auto").strip().lower()
    if mode == "engine":
        return {"emit_build": False, "emit_build_object": False}
    if mode == "lifter":
        return {"emit_build": True, "emit_build_object": True}
    from orchestrator import lift_args  # the binary the worker runs (tests patch it)

    return dict(_probe_kit_flags(lift_args.LIFTER_BIN))


@lru_cache(maxsize=8)
def _probe_kit_flags(binary: str) -> Tuple[Tuple[str, bool], ...]:
    try:
        proc = subprocess.run(
            [binary, "--help-hidden"], capture_output=True, timeout=20,
            env={"PATH": "/usr/bin:/bin", "LANG": "C.UTF-8"},
        )
        text = (proc.stdout + proc.stderr).decode("utf-8", "replace")
    except (OSError, subprocess.TimeoutExpired):
        text = ""
    return (
        ("emit_build", "--emit-build=" in text),
        ("emit_build_object", "--emit-build-object-in-kit" in text),
    )


def emit_build_available() -> bool:
    return lifter_kit_flags()["emit_build"]


def main() -> int:
    result = checks()
    if not result["ok"]:
        failed = ", ".join(k for k, v in result.items() if k != "ok" and not v)
        print(f"unhealthy: {failed}", file=sys.stderr)
        return 1
    return 0


if __name__ == "__main__":
    sys.exit(main())
