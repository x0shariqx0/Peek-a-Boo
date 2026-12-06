"""
lift_cache.py — dedup of completed lifts (LIFTER_INTEGRATION_SPEC.md 5.5, D6).

Key: sha256 over
    sha256(binary) | sha256(canonical options) | sha256 of each upload
    | lifter binary sha256 | LLVM package version | kit generator name/version

The kit generator (LIFTER_INTEGRATION_SPEC.md 14.3) is pkb-lift/1 when the
staged lifter has --emit-build, else peekaboo-web-kit/GENERATOR_VERSION, so a
change to the engine's fallback generator does not serve stale kits.

Only completed lifts are stored. A hit still gets its own job record: the API
creates a new job directory, links the cached artifacts into it and marks it
completed with "cached": true.

Layout: WORK_DIR/lift-cache/<key>/{record.json, <artifact files>}
"""

import hashlib
import json
import os
import shutil
import tempfile
import time
from functools import lru_cache
from pathlib import Path
from typing import Any, Dict, Iterable, Optional

from orchestrator import jobs
from orchestrator.healthcheck import emit_build_available, lifter_version

CACHE_DIRNAME = "lift-cache"
CACHE_TTL_S = float(os.environ.get("LIFT_CACHE_TTL_H", "168")) * 3600
RECORD = "record.json"

# Fields copied from the finished job into the cache and back into a hit.
CACHED_FIELDS = ("root", "pe", "lift_report", "warnings", "exit_code", "argv", "log_truncated", "harness")


def cache_root() -> Path:
    return jobs.safe_path(CACHE_DIRNAME)


@lru_cache(maxsize=1)
def _lifter_sha() -> str:
    info = lifter_version()
    if info.get("binary_sha256"):
        return info["binary_sha256"]
    from orchestrator import lift_args

    try:
        h = hashlib.sha256()
        with open(lift_args.LIFTER_BIN, "rb") as fh:
            for chunk in iter(lambda: fh.read(1 << 20), b""):
                h.update(chunk)
        return h.hexdigest()
    except OSError:
        return "unknown"


def tool_versions() -> Dict[str, str]:
    from orchestrator.harness_kit import kit_generator

    info = lifter_version()
    name, version = kit_generator(emit_build_available())
    return {
        "lifter_sha256": _lifter_sha(),
        "llvm": info.get("llvm_installed") or info.get("llvm_package") or "unknown",
        "kit_generator": f"{name}/{version}",
    }


def cache_key(
    input_sha256: str,
    options_sha256: str,
    upload_shas: Iterable[str] = (),
    versions: Optional[Dict[str, str]] = None,
) -> str:
    versions = versions or tool_versions()
    parts = [
        input_sha256,
        options_sha256,
        ",".join(sorted(upload_shas)),
        versions["lifter_sha256"],
        versions["llvm"],
        versions.get("kit_generator", "none"),
    ]
    return hashlib.sha256("|".join(parts).encode()).hexdigest()


def _entry(key: str) -> Path:
    if len(key) != 64 or any(c not in "0123456789abcdef" for c in key):
        raise ValueError("bad cache key")
    return jobs.safe_path(CACHE_DIRNAME, key)


def lookup(key: str) -> Optional[Dict[str, Any]]:
    entry = _entry(key)
    try:
        record = json.loads((entry / RECORD).read_text())
    except (OSError, ValueError):
        return None
    if time.time() - record.get("cached_at", 0) > CACHE_TTL_S:
        return None
    return record


def store(job_path: Path, record: Dict[str, Any]) -> None:
    """Copy a completed job's artifacts into the cache (atomic per entry)."""
    key = record.get("cache_key")
    if not key or record.get("state") != "completed" or record.get("cached"):
        return
    entry = _entry(key)
    if entry.exists():
        return
    cache_root().mkdir(exist_ok=True)
    tmp = Path(tempfile.mkdtemp(prefix=".tmp-", dir=cache_root()))
    try:
        for name, rel in jobs.ARTIFACTS.items():
            src = job_path / rel
            if src.is_file():
                shutil.copy2(src, tmp / name)
        data = {f: record.get(f) for f in CACHED_FIELDS}
        data.update(
            cached_at=time.time(),
            source_job=record.get("job_id"),
            artifacts=record.get("artifacts", []),
        )
        (tmp / RECORD).write_text(json.dumps(data, indent=2, sort_keys=True))
        os.rename(tmp, entry)
    except OSError:
        shutil.rmtree(tmp, ignore_errors=True)


def materialize(key: str, cached: Dict[str, Any], job_path: Path) -> list:
    """Link (or copy) cached artifacts into a new job directory."""
    entry = _entry(key)
    for name, rel in jobs.ARTIFACTS.items():
        src = entry / name
        if not src.is_file():
            continue
        dst = job_path / rel
        dst.parent.mkdir(parents=True, exist_ok=True)
        try:
            os.link(src, dst)
        except OSError:
            shutil.copy2(src, dst)
    return cached.get("artifacts", [])


def cleanup_expired() -> None:
    root = cache_root()
    if not root.is_dir():
        return
    for entry in root.iterdir():
        if entry.name.startswith(".tmp-"):
            if time.time() - entry.stat().st_mtime > 3600:
                shutil.rmtree(entry, ignore_errors=True)
            continue
        try:
            record = json.loads((entry / RECORD).read_text())
            expired = time.time() - record.get("cached_at", 0) > CACHE_TTL_S
        except (OSError, ValueError):
            expired = True
        if expired:
            shutil.rmtree(entry, ignore_errors=True)
