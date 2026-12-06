"""
jobs.py — the on-disk lift job store shared by the API and the worker
(LIFTER_INTEGRATION_SPEC.md sections 5.1 and 5.4).

Layout, one directory per job under WORK_DIR:

    /work/<uuid>/job.json        state record (written atomically)
    /work/<uuid>/input.bin       the sample (never a client file name)
    /work/<uuid>/hints.jsonl     optional upload
    /work/<uuid>/extern.map      optional upload
    /work/<uuid>/claim           created with O_EXCL by whoever owns the job
    /work/<uuid>/cancel          cancel request from the API
    /work/<uuid>/lift.log        lifter stdout and stderr (capped)
    /work/<uuid>/out/            lifter outputs and artifacts

Writers: the API writes job.json only before a worker claims the job (submit,
or cancel of a queued job, after taking the claim itself). Once a worker holds
the claim it is the only writer of job.json.
"""

import json
import os
import tempfile
import time
import uuid
from pathlib import Path
from typing import Any, Dict, Optional

WORK_DIR = Path(os.environ.get("WORK_DIR", "/work")).resolve()

JOB_JSON = "job.json"
CLAIM = "claim"
CANCEL = "cancel"
LIFT_LOG = "lift.log"

# Artifact allowlist: name served -> path relative to the job directory.
ARTIFACTS = {
    "clean.ll.zst": "out/clean.ll.zst",
    "opt.ll.zst": "out/opt.ll.zst",
    "lifted.obj": "out/lifted.obj",
    "report.json": "out/report.json",
    "exports.def": "out/exports.def",
    "lift.log": "lift.log",
    # Harness kit (PLAN_WEB_HARNESS.md section 8.2): facts and commands, and the zip.
    "build.json": "out/build/build.json",
    "harness-kit.zip": "out/harness-kit.zip",
}

STATES = ("queued", "running", "completed", "failed", "cancelled")
TERMINAL_STATES = ("completed", "failed", "cancelled")


class JobNotFound(LookupError):
    pass


def now() -> float:
    return round(time.time(), 3)


def parse_job_id(job_id: str) -> str:
    """Return the canonical UUID string, or raise JobNotFound."""
    try:
        parsed = uuid.UUID(str(job_id))
    except (ValueError, AttributeError, TypeError):
        raise JobNotFound(job_id)
    if parsed.version != 4 or str(parsed) != str(job_id).lower():
        raise JobNotFound(job_id)
    return str(parsed)


def safe_path(*parts: str) -> Path:
    """Join under WORK_DIR and refuse anything that resolves outside it."""
    path = WORK_DIR.joinpath(*parts).resolve()
    if path != WORK_DIR and not path.is_relative_to(WORK_DIR):
        raise PermissionError("path escapes WORK_DIR")
    return path


def job_dir(job_id: str) -> Path:
    return safe_path(parse_job_id(job_id))


def new_job_dir() -> tuple:
    job_id = str(uuid.uuid4())
    path = safe_path(job_id)
    path.mkdir(mode=0o750)
    (path / "out").mkdir(mode=0o750)
    return job_id, path


def write_json_atomic(path: Path, data: Dict[str, Any]) -> None:
    fd, tmp = tempfile.mkstemp(prefix=".tmp-", dir=path.parent)
    try:
        with os.fdopen(fd, "w") as fh:
            json.dump(data, fh, indent=2, sort_keys=True)
            fh.flush()
            os.fsync(fh.fileno())
        os.replace(tmp, path)
    except BaseException:
        try:
            os.unlink(tmp)
        except FileNotFoundError:
            pass
        raise


def read_job(job_id_or_dir) -> Dict[str, Any]:
    path = job_id_or_dir if isinstance(job_id_or_dir, Path) else job_dir(job_id_or_dir)
    try:
        return json.loads((path / JOB_JSON).read_text())
    except FileNotFoundError:
        raise JobNotFound(str(job_id_or_dir))


def write_job(path: Path, record: Dict[str, Any]) -> None:
    record["updated_at"] = now()
    write_json_atomic(path / JOB_JSON, record)


def try_claim(path: Path, owner: str) -> bool:
    """Take the job's claim. Exactly one caller ever succeeds."""
    try:
        fd = os.open(path / CLAIM, os.O_CREAT | os.O_EXCL | os.O_WRONLY, 0o640)
    except FileExistsError:
        return False
    with os.fdopen(fd, "w") as fh:
        fh.write(f"{owner} {now()}\n")
    return True


def cancel_requested(path: Path) -> bool:
    return (path / CANCEL).exists()


def artifact_path(job_id: str, name: str) -> Optional[Path]:
    rel = ARTIFACTS.get(name)
    if rel is None:
        return None
    path = safe_path(parse_job_id(job_id), rel)
    return path if path.is_file() else None


def iter_job_dirs():
    """Every job directory under WORK_DIR (other entries are skipped)."""
    if not WORK_DIR.is_dir():
        return
    for entry in WORK_DIR.iterdir():
        try:
            parse_job_id(entry.name)
        except JobNotFound:
            continue
        if entry.is_dir() and not entry.is_symlink():
            yield entry
