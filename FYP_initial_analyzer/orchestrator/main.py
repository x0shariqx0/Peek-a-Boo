"""
main.py — HTTP entry-point for the PE Analysis Pipeline.

Every route except /health needs `Authorization: Bearer <engine token>`.
The token is read from ENGINE_TOKEN_FILE (a Docker secret). Without a token
file the engine refuses every protected request (fail closed).

Endpoints
─────────
POST /analyze
    Body (JSON):  { "binary_b64": "<base64-encoded PE file>" }
    Returns:      Full analysis report as JSON.

POST   /jobs                         queue a lift (multipart, see LIFTER_INTEGRATION_SPEC.md 5.1)
GET    /jobs/<id>                    job record
GET    /jobs/<id>/events?after=<n>   events.jsonl lines after seq n (at most 500)
GET    /jobs/<id>/artifacts/<name>   one artifact from a fixed allowlist
DELETE /jobs/<id>                    cancel a queued or running job; delete a finished one

GET  /health
    Returns:      { "status": "ok", "lifter": {...}, "coff": bool, "emit_build": bool } (no token needed)
"""

import base64
import binascii
import hashlib
import hmac
import json
import logging
import os
import re
import shutil
import sys
import tempfile
from pathlib import Path

from flask import Flask, jsonify, request, send_file

# ── Make /app importable ──
sys.path.insert(0, "/app")

from orchestrator import jobs, lift_cache
from orchestrator.dedup import get_cached, sha256_of_file, store_cache
from orchestrator.healthcheck import checks as lifter_checks
from orchestrator.healthcheck import coff_available, lifter_kit_flags, lifter_version
from orchestrator.lift_args import (
    EXTERN_MAP_NAME,
    HINTS_NAME,
    INPUT_NAME,
    OptionsError,
    options_sha256,
    validate_against_pe,
    validate_options,
)
from orchestrator.pe_probe import MAX_INPUT_BYTES, PEProbeError, probe_bytes
from orchestrator.pipeline import execute_pipeline
from orchestrator.status import publisher

# ── Logging ──
logging.basicConfig(
    level=logging.INFO,
    format="%(asctime)s | %(levelname)-7s | %(name)s | %(message)s",
)
logger = logging.getLogger("pe-pipeline")

app = Flask(__name__)
# 20 MB sample as base64 JSON (/analyze), or sample + uploads as multipart (/jobs).
app.config["MAX_CONTENT_LENGTH"] = 32 * 1024 * 1024

MAX_HINTS_BYTES = 5 * 1024 * 1024
MAX_EXTERN_MAP_BYTES = 256 * 1024
EXTERN_MAP_LINE_RE = re.compile(r"^(0x)?[0-9a-fA-F]{1,16} [A-Za-z_?@$][A-Za-z0-9_?@$]{0,255}$")
EVENTS_PAGE = 500
PATH_PAYLOAD_KEYS = ("path", "output_file", "input")


# ── Authentication (D2) ──────────────────────────────────────

_token_cache = {}


def _engine_token():
    """Return the token bytes, or None when no usable token is configured."""
    path = os.environ.get("ENGINE_TOKEN_FILE")
    if not path:
        return None
    try:
        stat = os.stat(path)
    except OSError:
        return None
    key = (path, stat.st_mtime_ns, stat.st_size)
    if _token_cache.get("key") != key:
        token = Path(path).read_bytes().strip()
        _token_cache.update(key=key, token=token if len(token) >= 32 else None)
    return _token_cache["token"]


@app.before_request
def require_token():
    if request.path == "/health":
        return None
    token = _engine_token()
    if token is None:
        logger.error("ENGINE_TOKEN_FILE missing or shorter than 32 bytes; refusing requests")
        return jsonify({"error": "engine token not configured"}), 503
    header = request.headers.get("Authorization", "")
    scheme, _, presented = header.partition(" ")
    if scheme != "Bearer" or not hmac.compare_digest(presented.strip().encode(), token):
        return jsonify({"error": "unauthorized"}), 401
    return None


@app.errorhandler(413)
def too_large(_exc):
    return jsonify({"error": "request body too large"}), 413


def _log_name(name) -> str:
    """A client file name, reduced to a safe string for logs only (D1)."""
    if not isinstance(name, str):
        return "sample"
    base = name.replace("\\", "/").rsplit("/", 1)[-1]
    base = re.sub(r"[^A-Za-z0-9._-]", "_", base).lstrip(".")[:100]
    return base or "sample"


@app.route("/health", methods=["GET"])
def health():
    """Liveness / readiness probe. No token needed; returns no secrets."""
    status = lifter_checks()
    return jsonify({
        "status": "ok",
        "lifter": {**lifter_version(), "healthy": status["ok"]},
        "coff": coff_available(),
        "emit_build": lifter_kit_flags()["emit_build"],
    })


def _has_timeout(report) -> bool:
    """True when any stage-1 tool result in the report is a timeout."""
    stage = (report.get("stages") or {}).get("initial_analysis") or {}
    return any(isinstance(stage.get(k), dict) and stage[k].get("timed_out") for k in ("capa", "die"))


@app.route("/analyze", methods=["POST"])
def analyze():
    """
    Accept a base64-encoded PE binary, run the pipeline, return JSON report.

    Expected JSON body::

        { "binary_b64": "TVqQAAMAAAA..." }

    Optional fields::

        "filename": "malware.exe"   — used only for logging, never on disk
    """
    data = request.get_json(silent=True)
    if not data or "binary_b64" not in data:
        return jsonify({"error": "missing 'binary_b64' in request body"}), 400

    # Decode the base64 payload
    try:
        raw_bytes = base64.b64decode(data["binary_b64"], validate=True)
    except (binascii.Error, ValueError, TypeError):
        return jsonify({"error": "base64 decode failed"}), 400

    filename = _log_name(data.get("filename"))
    logger.info("Received %d bytes (%s)", len(raw_bytes), filename)

    # Write to a temp file so CLI tools can access it. The name on disk is
    # fixed: the client name never reaches a path (D1).
    tmp_dir = Path(tempfile.mkdtemp(prefix="pe_"))
    sample_path = tmp_dir / "sample.bin"
    sample_path.write_bytes(raw_bytes)

    # Dedup check
    sha = sha256_of_file(sample_path)
    publisher.publish(sha, "received", f"{filename} ({len(raw_bytes)} bytes)")

    cached = get_cached(sha)
    if cached:
        publisher.publish(sha, "completed", "cache hit")
        shutil.rmtree(tmp_dir, ignore_errors=True)
        return jsonify(cached)

    # Run the pipeline
    publisher.publish(sha, "running")
    try:
        report = execute_pipeline(sample_path)
        report["meta"] = {
            "sha256": sha,
            "filename": filename,
            "size_bytes": len(raw_bytes),
        }
        # A tool that ran out of time is a transient result: do not pin it to
        # this sample, so the next submission runs the tools again.
        if _has_timeout(report):
            logger.warning("Not caching %s: a tool timed out", sha[:12])
        else:
            store_cache(sha, report)
        publisher.publish(sha, "completed")
        return jsonify(report)
    except Exception as exc:
        logger.exception("Pipeline failed")
        publisher.publish(sha, "failed", str(exc))
        return jsonify({"error": str(exc)}), 500
    finally:
        shutil.rmtree(tmp_dir, ignore_errors=True)


# ── Lift jobs ────────────────────────────────────────────────


def _read_upload(field: str, limit: int):
    """Read an optional upload up to `limit` bytes; None when absent."""
    f = request.files.get(field)
    if f is None:
        return None
    data = f.stream.read(limit + 1)
    if len(data) > limit:
        raise OptionsError([f"{field}: larger than {limit} bytes"])
    return data


def _check_hints(data: bytes) -> bytes:
    try:
        text = data.decode("utf-8")
    except UnicodeDecodeError:
        raise OptionsError(["hints: not UTF-8"])
    lines = [line for line in text.splitlines() if line.strip()]
    for n, line in enumerate(lines, 1):
        try:
            json.loads(line)
        except ValueError:
            raise OptionsError([f"hints: line {n} is not JSON"])
    return ("\n".join(lines) + "\n").encode()


def _check_extern_map(data: bytes) -> bytes:
    try:
        text = data.decode("ascii")
    except UnicodeDecodeError:
        raise OptionsError(["extern_map: not ASCII"])
    lines = [line.strip() for line in text.splitlines() if line.strip()]
    for n, line in enumerate(lines, 1):
        if not EXTERN_MAP_LINE_RE.match(line):
            raise OptionsError([f"extern_map: line {n} is not '<hex va> <symbol>'"])
    return ("\n".join(lines) + "\n").encode()


def _job_or_404(job_id):
    try:
        path = jobs.job_dir(job_id)
        return path, jobs.read_job(path)
    except (jobs.JobNotFound, PermissionError):
        return None, None


@app.route("/jobs", methods=["POST"])
def create_job():
    role = "admin" if request.headers.get("X-User-Role") == "admin" else "user"
    try:
        binary = _read_upload("binary", MAX_INPUT_BYTES)
        if binary is None:
            return jsonify({"error": "missing 'binary' file"}), 400

        raw_opts = request.form.get("options")
        try:
            raw = json.loads(raw_opts) if raw_opts else {}
        except ValueError:
            raise OptionsError(["options: not valid JSON"])
        opts = validate_options(raw, role=role, coff_available=coff_available())

        pe = probe_bytes(binary)
        validate_against_pe(opts, pe)

        uploads = {}
        hints = _read_upload("hints", MAX_HINTS_BYTES)
        if hints is not None:
            uploads[HINTS_NAME] = ("hints", _check_hints(hints))
        extern_map = _read_upload("extern_map", MAX_EXTERN_MAP_BYTES)
        if extern_map is not None:
            uploads[EXTERN_MAP_NAME] = ("extern_map", _check_extern_map(extern_map))
    except OptionsError as exc:
        return jsonify({"error": "invalid options", "details": exc.errors}), 400
    except PEProbeError as exc:
        return jsonify({"error": "input rejected", "details": [str(exc)]}), 400

    input_sha = hashlib.sha256(binary).hexdigest()
    opts_sha = options_sha256(opts)
    key = lift_cache.cache_key(
        input_sha, opts_sha, [hashlib.sha256(c).hexdigest() for _, c in uploads.values()]
    )

    job_id, path = jobs.new_job_dir()
    source = request.files["binary"].filename
    record = {
        "job_id": job_id,
        "state": "queued",
        "created_at": jobs.now(),
        "role": role,
        "filename": _log_name(source),
        "input_sha256": input_sha,
        "input_size": len(binary),
        "options": opts,
        "options_sha256": opts_sha,
        "uploads": sorted(name for name, _ in uploads.values()),
        "lifter": lifter_version(),
        "cache_key": key,
        "cached": False,
    }

    # D6: a completed lift with the same binary, options, uploads and tool
    # versions is reused. The new job still gets its own record.
    cached = lift_cache.lookup(key)
    if cached is not None:
        try:
            artifacts = lift_cache.materialize(key, cached, path)
        except OSError:
            cached = None
        else:
            now = jobs.now()
            record.update({f: cached.get(f) for f in lift_cache.CACHED_FIELDS})
            record.update(
                state="completed", cached=True, cached_from=cached.get("source_job"),
                started_at=now, finished_at=now, duration_s=0.0, error=None,
                artifacts=artifacts,
            )
            jobs.try_claim(path, "api-cache")
            jobs.write_job(path, record)
            logger.info("lift job %s served from cache %s", job_id, key[:12])
            return jsonify({"job_id": job_id, "state": "completed", "cached": True}), 202

    (path / INPUT_NAME).write_bytes(binary)
    for filename, (_, content) in uploads.items():
        (path / filename).write_bytes(content)
    # job.json is written last: the worker only sees complete jobs.
    jobs.write_job(path, record)
    logger.info("lift job %s queued (%d bytes, options %s)", job_id, len(binary), opts_sha[:12])
    return jsonify({"job_id": job_id, "state": "queued", "cached": False}), 202


@app.route("/jobs/<job_id>", methods=["GET"])
def get_job(job_id):
    _, record = _job_or_404(job_id)
    if record is None:
        return jsonify({"error": "job not found"}), 404
    return jsonify(record)


def _redact(event: dict) -> dict:
    payload = event.get("payload")
    if isinstance(payload, dict):
        for key in PATH_PAYLOAD_KEYS:
            if isinstance(payload.get(key), str):
                payload[key] = payload[key].rsplit("/", 1)[-1]
    return event


@app.route("/jobs/<job_id>/events", methods=["GET"])
def get_events(job_id):
    path, record = _job_or_404(job_id)
    if record is None:
        return jsonify({"error": "job not found"}), 404
    try:
        after = int(request.args.get("after", "0"))
    except ValueError:
        return jsonify({"error": "'after' must be an integer"}), 400

    events = []
    events_path = path / "out" / "events.jsonl"
    try:
        with open(events_path, "rb") as fh:
            for raw in fh:
                if not raw.endswith(b"\n"):
                    break  # partial last line: the lifter is still writing it
                try:
                    event = json.loads(raw)
                except ValueError:
                    continue
                if isinstance(event, dict) and isinstance(event.get("seq"), int) and event["seq"] > after:
                    events.append(_redact(event))
                    if len(events) >= EVENTS_PAGE:
                        break
    except FileNotFoundError:
        pass
    last_seq = events[-1]["seq"] if events else after
    return jsonify({"state": record.get("state"), "events": events, "last_seq": last_seq})


@app.route("/jobs/<job_id>/artifacts/<name>", methods=["GET"])
def get_artifact(job_id, name):
    _, record = _job_or_404(job_id)
    if record is None:
        return jsonify({"error": "job not found"}), 404
    if name not in jobs.ARTIFACTS:
        return jsonify({"error": "unknown artifact"}), 404
    if record.get("state") not in jobs.TERMINAL_STATES and name != "lift.log":
        return jsonify({"error": "job not finished"}), 409
    artifact = jobs.artifact_path(job_id, name)
    if artifact is None:
        return jsonify({"error": "artifact not available"}), 404
    mimetype = "application/json" if name.endswith(".json") else (
        "application/zip" if name.endswith(".zip") else
        "text/plain; charset=utf-8" if name in ("lift.log", "exports.def") else "application/octet-stream"
    )
    return send_file(artifact, mimetype=mimetype, as_attachment=True, download_name=name)


@app.route("/jobs/<job_id>", methods=["DELETE"])
def delete_job(job_id):
    path, record = _job_or_404(job_id)
    if record is None:
        return jsonify({"error": "job not found"}), 404
    state = record.get("state")
    if state in jobs.TERMINAL_STATES:
        shutil.rmtree(path, ignore_errors=True)
        return jsonify({"job_id": record["job_id"], "deleted": True})
    if state == "queued" and jobs.try_claim(path, "api-cancel"):
        # No worker owns it: cancel here and drop the inputs.
        for name in (INPUT_NAME, HINTS_NAME, EXTERN_MAP_NAME):
            (path / name).unlink(missing_ok=True)
        record.update(state="cancelled", finished_at=jobs.now(), error=None, artifacts=[])
        jobs.write_job(path, record)
        return jsonify({"job_id": record["job_id"], "state": "cancelled"})
    # A worker owns it: ask it to kill the process group.
    (path / jobs.CANCEL).touch()
    return jsonify({"job_id": record["job_id"], "state": "cancelling"}), 202


# ── Main ──
if __name__ == "__main__":
    port = int(os.environ.get("PORT", 3002))
    logger.info("Starting PE Analysis Pipeline on port %d", port)
    app.run(host="0.0.0.0", port=port, debug=False)
