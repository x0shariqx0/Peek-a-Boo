"""
lift_worker.py — runs queued lift jobs (LIFTER_INTEGRATION_SPEC.md section 5.4).

    python3 -m orchestrator.lift_worker

Environment:
    WORK_DIR             job store (default /work)
    LIFT_CONCURRENCY     jobs in flight (default 1)
    LIFT_TIMEOUT_S       default wall-clock limit when the options give none (600)
    LIFT_MEM_BYTES       address-space limit for every child (default 6 GiB)
    WORK_TTL_H           finished job directories are removed after this (24)
    PKB_FINDMAIN         findmain.py (default /opt/pkb/tools/findmain.py)
    PKB_LIFTER_SEMANTICS_OVERLAY   passed through to the lifter
"""

import hashlib
import json
import logging
import os
import re
import shutil
import signal
import subprocess
import sys
import threading
import time
import uuid
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path
from typing import Any, Dict, List, Optional, Tuple

from orchestrator import harness_kit, jobs, lift_cache
from orchestrator.healthcheck import coff_available, lifter_kit_flags
from orchestrator.lift_args import (
    BUILD_DIR,
    CLEAN_LL,
    EVENTS_JSONL,
    EXPORTS_DEF,
    INPUT_NAME,
    OUT_DIR,
    OptionsError,
    build_argv,
    validate_against_pe,
)
from orchestrator.pe_probe import PEInfo, PEProbeError, probe_file

logging.basicConfig(
    level=logging.INFO,
    format="%(asctime)s | %(levelname)-7s | %(name)s | %(message)s",
)
logger = logging.getLogger("lift-worker")

CONCURRENCY = max(1, int(os.environ.get("LIFT_CONCURRENCY", "1")))
DEFAULT_TIMEOUT_S = int(os.environ.get("LIFT_TIMEOUT_S", "600"))
MEM_BYTES = int(os.environ.get("LIFT_MEM_BYTES", str(6 * 1024**3)))
FSIZE_BYTES = 1024**3
WORK_TTL_S = float(os.environ.get("WORK_TTL_H", "24")) * 3600
FINDMAIN = os.environ.get("PKB_FINDMAIN", "/opt/pkb/tools/findmain.py")
LOG_CAP_BYTES = 16 * 1024 * 1024
POLL_S = 1.0
KILL_AFTER_S = 15
FINDMAIN_TIMEOUT_S = 60
POST_STEP_TIMEOUT_S = 600

WORKER_ID = f"{os.uname().nodename}:{os.getpid()}:{uuid.uuid4().hex[:8]}"

LIFT_REPORT_RE = re.compile(r"^LIFT_REPORT\s+(.*)$")
FINDMAIN_RE = re.compile(r"^main=0x([0-9a-f]+)$")

EXIT_REASONS = {
    124: ("timeout", "the lift hit its wall-clock limit"),
    137: ("killed", "the lift was killed (memory limit or cancel)"),
}


def child_env() -> Dict[str, str]:
    env = {
        "PATH": "/usr/local/bin:/usr/bin:/bin",
        "LANG": "C.UTF-8",
        "HOME": "/tmp",
    }
    overlay = os.environ.get("PKB_LIFTER_SEMANTICS_OVERLAY")
    if overlay:
        env["PKB_LIFTER_SEMANTICS_OVERLAY"] = overlay
    if os.environ.get("LD_LIBRARY_PATH"):
        env["LD_LIBRARY_PATH"] = os.environ["LD_LIBRARY_PATH"]
    return env


def limited(argv: List[str], timeout_s: int) -> List[str]:
    """Wrap argv in prlimit and timeout (section 5.4 step 3)."""
    return [
        "prlimit",
        f"--as={MEM_BYTES}",
        f"--fsize={FSIZE_BYTES}",
        "--nofile=256",
        "--core=0",
        "--",
        "timeout",
        "--signal=TERM",
        f"--kill-after={KILL_AFTER_S}",
        str(timeout_s),
        *argv,
    ]


# ── Root resolution (section 3.4) ────────────────────────────


def find_main(job_dir: Path) -> Optional[int]:
    try:
        proc = subprocess.run(
            [sys.executable, "-I", FINDMAIN, INPUT_NAME],
            cwd=job_dir,
            env=child_env(),
            capture_output=True,
            text=True,
            timeout=FINDMAIN_TIMEOUT_S,
        )
    except (OSError, subprocess.TimeoutExpired) as exc:
        logger.warning("findmain failed: %s", exc)
        return None
    for token in proc.stdout.split():
        m = FINDMAIN_RE.match(token)
        if m:
            return int(m.group(1), 16)
    return None


def resolve_root(opts: Dict[str, Any], job_dir: Path, pe: PEInfo) -> Dict[str, Any]:
    """Return {"strategy", "va", "warning"}; raise OptionsError if impossible."""
    if pe.is_dll:
        return {"strategy": "dll", "va": None, "warning": None}
    mode = opts["entry"]["mode"]
    if mode == "va":
        return {"strategy": "va", "va": int(opts["entry"]["va"], 16), "warning": None}
    if mode == "pe_entry":
        return {"strategy": "pe_entry", "va": pe.entry_va, "warning": None}
    main_va = find_main(job_dir)
    if main_va is not None and pe.in_executable_section(main_va):
        return {"strategy": "main", "va": main_va, "warning": None}
    if mode == "main":
        raise OptionsError(["entry.mode=main: no MSVC main found in this image"])
    return {
        "strategy": "pe_entry",
        "va": pe.entry_va,
        "warning": "no MSVC main found; the PE entry point is lifted, CRT startup code included",
    }


# ── Running one process ──────────────────────────────────────


class LogPump(threading.Thread):
    """Copy a child's output to lift.log with a cap; keep the LIFT_REPORT line."""

    def __init__(self, stream, log_path: Path):
        super().__init__(daemon=True)
        self.stream = stream
        self.log_path = log_path
        self.written = 0
        self.truncated = False
        self.lift_report: Optional[str] = None

    def run(self) -> None:
        with open(self.log_path, "ab") as log:
            for line in iter(self.stream.readline, b""):
                text = line.decode("utf-8", "replace").rstrip("\n")
                m = LIFT_REPORT_RE.match(text)
                if m:
                    self.lift_report = m.group(1)
                if self.written + len(line) <= LOG_CAP_BYTES:
                    log.write(line)
                    self.written += len(line)
                elif not self.truncated:
                    log.write(b"\n[lift.log truncated at 16 MB]\n")
                    self.truncated = True
        self.stream.close()


class EventTail:
    """Read new complete lines of events.jsonl."""

    def __init__(self, path: Path):
        self.path = path
        self.offset = 0
        self.buffer = b""
        self.last: Dict[str, Any] = {}
        self.run_done: Optional[Dict[str, Any]] = None
        self.phase: Optional[str] = None
        self.round: Optional[int] = None

    def poll(self) -> bool:
        try:
            with open(self.path, "rb") as fh:
                fh.seek(self.offset)
                chunk = fh.read()
        except FileNotFoundError:
            return False
        if not chunk:
            return False
        self.offset += len(chunk)
        self.buffer += chunk
        *lines, self.buffer = self.buffer.split(b"\n")
        changed = False
        for raw in lines:
            try:
                event = json.loads(raw)
            except ValueError:
                continue
            if not isinstance(event, dict):
                continue
            self.last = event
            changed = True
            kind = str(event.get("kind", ""))
            payload = event.get("payload") if isinstance(event.get("payload"), dict) else {}
            if kind == "run_done":
                self.run_done = payload
            phase = re.sub(r"_(started|completed|failed)$", "", kind)
            if phase.startswith("late_discovery_round"):
                phase = "late_discovery"
                if isinstance(payload.get("round"), int):
                    self.round = payload["round"]
            if phase not in ("run_started", "run_done"):
                self.phase = phase
        return changed


def run_limited(
    argv: List[str],
    cwd: Path,
    job_path: Path,
    timeout_s: int,
    pump_to: Path,
    on_tick=None,
) -> Tuple[int, LogPump, bool]:
    """Run argv under prlimit/timeout. Returns (exit code, pump, cancelled)."""
    proc = subprocess.Popen(
        limited(argv, timeout_s),
        cwd=cwd,
        env=child_env(),
        stdin=subprocess.DEVNULL,
        stdout=subprocess.PIPE,
        stderr=subprocess.STDOUT,
        shell=False,
        start_new_session=True,
    )
    pump = LogPump(proc.stdout, pump_to)
    pump.start()
    cancelled = False
    # Backstop in case `timeout` itself is stuck.
    deadline = time.monotonic() + timeout_s + KILL_AFTER_S + 30
    while proc.poll() is None:
        if jobs.cancel_requested(job_path) or time.monotonic() > deadline:
            cancelled = jobs.cancel_requested(job_path)
            try:
                os.killpg(proc.pid, signal.SIGKILL)
            except ProcessLookupError:
                pass
            proc.wait()
            break
        if on_tick:
            on_tick()
        time.sleep(POLL_S)
    pump.join(timeout=10)
    if on_tick:
        on_tick()
    code = proc.returncode
    if code < 0:  # killed by a signal here: report it like a shell would
        code = 128 - code
    return code, pump, cancelled


# ── Job lifecycle ────────────────────────────────────────────

# IR to COFF object: the Tier 2 line (tests/lift_wave.sh:26), the same tokens as the
# kit's compile_ir step (harness_kit.COMPILE_IR). Constant: never read from build.json.
CLANG_OBJ_ARGV = ["clang-21", *harness_kit.COMPILE_IR]


def parse_lift_report(line: Optional[str]) -> Optional[Dict[str, Any]]:
    if not line:
        return None
    counters: Dict[str, Any] = {}
    for item in line.split():
        key, sep, value = item.partition("=")
        if not sep:
            continue
        counters[key] = int(value) if value.isdigit() else value
    return counters


def zstd(path: Path, job_path: Path) -> Optional[Path]:
    if not path.is_file():
        return None
    target = path.with_name(path.name + ".zst")
    code, _, _ = run_limited(
        ["zstd", "-q", "-f", "--rm", "-T2", "-6", str(path), "-o", str(target)],
        path.parent, job_path, POST_STEP_TIMEOUT_S, job_path / jobs.LIFT_LOG,
    )
    return target if code == 0 and target.is_file() else None


def sha256_file(path: Path) -> str:
    h = hashlib.sha256()
    with open(path, "rb") as fh:
        for chunk in iter(lambda: fh.read(1 << 20), b""):
            h.update(chunk)
    return h.hexdigest()


def list_artifacts(job_path: Path) -> List[Dict[str, Any]]:
    found = []
    for name, rel in jobs.ARTIFACTS.items():
        path = job_path / rel
        if path.is_file():
            found.append({"name": name, "size": path.stat().st_size, "sha256": sha256_file(path)})
    return found


def finish(job_path: Path, record: Dict[str, Any], state: str, error=None) -> None:
    record["state"] = state
    record["finished_at"] = jobs.now()
    if record.get("started_at"):
        record["duration_s"] = round(record["finished_at"] - record["started_at"], 3)
    record["error"] = error
    if state == "cancelled":
        for name in (INPUT_NAME, "hints.jsonl", "extern.map"):
            (job_path / name).unlink(missing_ok=True)
        shutil.rmtree(job_path / OUT_DIR, ignore_errors=True)
        record["artifacts"] = []
    else:
        record["artifacts"] = list_artifacts(job_path)
    jobs.write_job(job_path, record)
    if state == "completed":
        lift_cache.store(job_path, record)
    logger.info("job %s %s%s", job_path.name, state, f" ({error['code']})" if error else "")


def run_job(job_path: Path) -> None:
    record = jobs.read_job(job_path)
    record.update(state="running", started_at=jobs.now(), worker=WORKER_ID)
    jobs.write_job(job_path, record)
    opts = record["options"]
    out = job_path / OUT_DIR

    # Step 2: validate the input and resolve the root.
    try:
        pe = probe_file(job_path / INPUT_NAME)
        validate_against_pe(opts, pe)
        root = resolve_root(opts, job_path, pe)
    except (PEProbeError, OptionsError) as exc:
        return finish(job_path, record, "failed", {"code": "invalid_input", "reason": str(exc)})
    record["pe"] = pe.to_dict()
    record["root"] = {**root, "va": hex(root["va"]) if root["va"] is not None else None}
    if root["warning"]:
        record.setdefault("warnings", []).append(root["warning"])

    # The kit: written by the lifter (--emit-build) when the staged lifter has it,
    # else by harness_kit.build_kit() after the lift (section 14.3).
    want_kit = opts["outputs"].get("harness_kit", True)
    clang = coff_available()
    kit_flags = lifter_kit_flags()
    emit_build = bool(want_kit and kit_flags["emit_build"])
    object_in_kit = bool(emit_build and clang and kit_flags["emit_build_object"])
    if want_kit:
        name, version = harness_kit.kit_generator(emit_build)
        record["kit_generator"] = {"name": name, "version": version}

    argv = build_argv(opts, job_path, pe, root_va=root["va"], uploads=record.get("uploads", []),
                      emit_build=emit_build, object_in_kit=object_in_kit)
    record["argv"] = [a.replace(str(job_path) + "/", "") for a in argv]
    jobs.write_job(job_path, record)

    # Steps 3 and 4: run the lifter, tail its events.
    timeout_s = int(opts["advanced"].get("timeout_s") or DEFAULT_TIMEOUT_S)
    tail = EventTail(out / EVENTS_JSONL)

    def tick() -> None:
        if tail.poll():
            record["progress"] = {
                "phase": tail.phase,
                "round": tail.round,
                "last_seq": tail.last.get("seq"),
            }
            jobs.write_job(job_path, record)

    code, pump, cancelled = run_limited(
        argv, out, job_path, timeout_s, job_path / jobs.LIFT_LOG, on_tick=tick
    )
    record["exit_code"] = code
    record["lift_report"] = parse_lift_report(pump.lift_report)
    record["log_truncated"] = pump.truncated
    if cancelled:
        return finish(job_path, record, "cancelled")

    done = tail.run_done or {}
    if code == 0 and done.get("status") == "success" and (out / CLEAN_LL).is_file():
        pass
    elif code in EXIT_REASONS:
        c, reason = EXIT_REASONS[code]
        return finish(job_path, record, "failed", {"code": c, "reason": reason, "exit_code": code})
    elif code == 0:
        return finish(job_path, record, "failed",
                      {"code": "no_run_done", "reason": "the lifter exited without a success record",
                       "exit_code": code})
    else:
        reason = done.get("reason") if isinstance(done.get("reason"), str) else None
        return finish(job_path, record, "failed",
                      {"code": "lift_error" if code == 1 else f"exit_{code}",
                       "reason": (reason or "the lifter failed")[:500], "exit_code": code})

    # Step 5: optional outputs, then compression.
    clean = out / CLEAN_LL
    post_errors = []
    if opts["outputs"].get("opt_ll"):
        c, _, cancelled = run_limited(
            ["opt-21", "-S", "-passes=verify,default<O3>", str(clean), "-o", str(out / "opt.ll")],
            out, job_path, POST_STEP_TIMEOUT_S, job_path / jobs.LIFT_LOG,
        )
        if cancelled:
            return finish(job_path, record, "cancelled")
        if c != 0:
            post_errors.append(f"opt-21 failed (exit {c})")

    def check(argv, cwd):
        return run_limited(argv, cwd, job_path, POST_STEP_TIMEOUT_S, job_path / jobs.LIFT_LOG)[0]

    if emit_build:
        result = finish_lifter_kit(job_path, record, opts, pe, clang, object_in_kit, check, post_errors)
        if result == "cancelled":
            return finish(job_path, record, "cancelled")
    # The kit implies the object when the engine has clang-21 (PLAN_WEB_HARNESS.md W1.3).
    elif opts["outputs"].get("coff_obj") or (want_kit and clang):
        c, _, cancelled = run_limited(
            [*CLANG_OBJ_ARGV, "-c", str(clean), "-o", str(out / "lifted.obj")],
            out, job_path, POST_STEP_TIMEOUT_S, job_path / jobs.LIFT_LOG,
        )
        if cancelled:
            return finish(job_path, record, "cancelled")
        if c != 0:
            post_errors.append(f"clang-21 failed (exit {c})")
    if want_kit and not emit_build:
        try:
            record["harness"] = harness_kit.build_kit(
                out, job_path / INPUT_NAME, record, clang="clang-21" if clang else None, run=check
            )
        except Exception as exc:  # the lift itself succeeded; the kit is an extra
            logger.exception("job %s: harness kit failed", job_path.name)
            post_errors.append(f"harness kit not produced: {str(exc)[:200]}")
        if jobs.cancel_requested(job_path):
            return finish(job_path, record, "cancelled")
    for name in (CLEAN_LL, "opt.ll"):
        if (out / name).is_file() and zstd(out / name, job_path) is None:
            post_errors.append(f"zstd of {name} failed")
    if post_errors:
        record.setdefault("warnings", []).extend(post_errors)
    finish(job_path, record, "completed")


def finish_lifter_kit(
    job_path: Path,
    record: Dict[str, Any],
    opts: Dict[str, Any],
    pe: PEInfo,
    clang: bool,
    object_in_kit: bool,
    check,
    post_errors: List[str],
) -> Optional[str]:
    """Post steps 2 to 5 for a kit the lifter wrote (section 14.3).

    lifted.obj goes into out/build (build.json inputs.object), a DLL's
    exports.def is copied there for the link_dll step, then the engine-owned
    fields of build.json are filled, the zip is written and the job's
    `harness` summary is taken from build.json. Returns "cancelled" when the
    job was cancelled, else None.
    """
    out = job_path / OUT_DIR
    build_dir = out / BUILD_DIR
    kit_warnings: List[str] = []
    if not (build_dir / "build.json").is_file():
        post_errors.append("harness kit not produced: the lifter wrote no build.json")
        return None

    kit_obj = build_dir / "lifted.obj"
    if clang:
        c, _, cancelled = run_limited(
            [*CLANG_OBJ_ARGV, "-c", str(out / CLEAN_LL), "-o", str(kit_obj)],
            out, job_path, POST_STEP_TIMEOUT_S, job_path / jobs.LIFT_LOG,
        )
        if cancelled:
            return "cancelled"
        if c != 0:
            kit_obj.unlink(missing_ok=True)
            post_errors.append(f"clang-21 failed (exit {c})")
            if object_in_kit:
                kit_warnings.append("lifted.obj not produced: run build.ps1 -CompileIr")
    # The lifted.obj artifact as before: a hard link to the kit's copy (W1.3: the kit implies the object).
    if kit_obj.is_file():
        artifact = out / "lifted.obj"
        artifact.unlink(missing_ok=True)
        try:
            os.link(kit_obj, artifact)
        except OSError:
            shutil.copyfile(kit_obj, artifact)
    if pe.is_dll and (out / EXPORTS_DEF).is_file():
        shutil.copyfile(out / EXPORTS_DEF, build_dir / EXPORTS_DEF)

    try:
        build = harness_kit.finish_lifter_kit(
            out, record, clang="clang-21" if clang else None, run=check, engine_warnings=kit_warnings
        )
        harness_kit.zip_lifter_kit(out, build)
        record["harness"] = harness_kit.kit_summary(build)
    except Exception as exc:  # the lift itself succeeded; the kit is an extra
        logger.exception("job %s: harness kit failed", job_path.name)
        post_errors.append(f"harness kit not produced: {str(exc)[:200]}")
    if jobs.cancel_requested(job_path):
        return "cancelled"
    return None


def safe_run(job_path: Path) -> None:
    try:
        run_job(job_path)
    except Exception:
        logger.exception("job %s crashed", job_path.name)
        try:
            record = jobs.read_job(job_path)
            finish(job_path, record, "failed", {"code": "worker_error", "reason": "internal worker error"})
        except Exception:
            logger.exception("job %s: cannot record the failure", job_path.name)


# ── Queue ────────────────────────────────────────────────────


def queued_jobs() -> List[Tuple[float, Path]]:
    found = []
    for path in jobs.iter_job_dirs():
        if (path / jobs.CLAIM).exists():
            continue
        try:
            record = jobs.read_job(path)
        except (jobs.JobNotFound, ValueError):
            continue
        if record.get("state") == "queued":
            found.append((record.get("created_at", 0), path))
    return sorted(found)


def recover_orphans() -> None:
    """A job left `running` by a dead worker cannot resume: mark it failed.

    This assumes one lift-worker container per WORK_DIR volume (section 4.1).
    """
    for path in jobs.iter_job_dirs():
        try:
            record = jobs.read_job(path)
        except (jobs.JobNotFound, ValueError):
            continue
        if record.get("state") == "running":
            finish(path, record, "failed",
                   {"code": "worker_restart", "reason": "the worker restarted during the lift"})


def cleanup_expired() -> None:
    cutoff = time.time() - WORK_TTL_S
    for path in jobs.iter_job_dirs():
        try:
            record = jobs.read_job(path)
        except (jobs.JobNotFound, ValueError):
            continue
        if record.get("state") in jobs.TERMINAL_STATES and record.get("finished_at", 0) < cutoff:
            shutil.rmtree(path, ignore_errors=True)
            logger.info("job %s expired, removed", path.name)


def main() -> None:
    jobs.WORK_DIR.mkdir(parents=True, exist_ok=True)
    logger.info("lift worker %s: WORK_DIR=%s concurrency=%d", WORKER_ID, jobs.WORK_DIR, CONCURRENCY)
    recover_orphans()
    stop = threading.Event()
    signal.signal(signal.SIGTERM, lambda *_: stop.set())
    signal.signal(signal.SIGINT, lambda *_: stop.set())

    in_flight: Dict[Path, Any] = {}
    last_cleanup = 0.0
    with ThreadPoolExecutor(max_workers=CONCURRENCY) as pool:
        while not stop.is_set():
            for path, fut in list(in_flight.items()):
                if fut.done():
                    del in_flight[path]
            for _, path in queued_jobs():
                if len(in_flight) >= CONCURRENCY:
                    break
                if path in in_flight or not jobs.try_claim(path, WORKER_ID):
                    continue
                in_flight[path] = pool.submit(safe_run, path)
            if time.time() - last_cleanup > 600:
                cleanup_expired()
                lift_cache.cleanup_expired()
                last_cleanup = time.time()
            stop.wait(POLL_S)
        logger.info("stopping; waiting for %d running job(s)", len(in_flight))


if __name__ == "__main__":
    main()
