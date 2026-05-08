"""
main.py — HTTP entry-point for the PE Analysis Pipeline.

Endpoints
─────────
POST /analyze
    Body (JSON):  { "binary_b64": "<base64-encoded PE file>" }
    Returns:      Full analysis report as JSON.

GET  /health
    Returns:      { "status": "ok" }
"""

import base64
import json
import logging
import os
import sys
import tempfile
from pathlib import Path

from flask import Flask, jsonify, request

# ── Make /app importable ──
sys.path.insert(0, "/app")

from orchestrator.dedup import get_cached, sha256_of_file, store_cache
from orchestrator.pipeline import execute_pipeline
from orchestrator.status import publisher

# ── Logging ──
logging.basicConfig(
    level=logging.INFO,
    format="%(asctime)s | %(levelname)-7s | %(name)s | %(message)s",
)
logger = logging.getLogger("pe-pipeline")

app = Flask(__name__)


@app.route("/health", methods=["GET"])
def health():
    """Liveness / readiness probe."""
    return jsonify({"status": "ok"})


@app.route("/analyze", methods=["POST"])
def analyze():
    """
    Accept a base64-encoded PE binary, run the pipeline, return JSON report.

    Expected JSON body::

        { "binary_b64": "TVqQAAMAAAA..." }

    Optional fields::

        "filename": "malware.exe"   — used only for logging
    """
    data = request.get_json(silent=True)
    if not data or "binary_b64" not in data:
        return jsonify({"error": "missing 'binary_b64' in request body"}), 400

    # Decode the base64 payload
    try:
        raw_bytes = base64.b64decode(data["binary_b64"])
    except Exception as exc:
        return jsonify({"error": f"base64 decode failed: {exc}"}), 400

    filename = data.get("filename", "sample.bin")
    logger.info("Received %d bytes (%s)", len(raw_bytes), filename)

    # Write to a temp file so CLI tools can access it
    tmp_dir = Path(tempfile.mkdtemp(prefix="pe_"))
    sample_path = tmp_dir / filename
    sample_path.write_bytes(raw_bytes)

    # Dedup check
    sha = sha256_of_file(sample_path)
    publisher.publish(sha, "received", f"{filename} ({len(raw_bytes)} bytes)")

    cached = get_cached(sha)
    if cached:
        publisher.publish(sha, "completed", "cache hit")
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
        store_cache(sha, report)
        publisher.publish(sha, "completed")
        return jsonify(report)
    except Exception as exc:
        logger.exception("Pipeline failed")
        publisher.publish(sha, "failed", str(exc))
        return jsonify({"error": str(exc)}), 500
    finally:
        # Cleanup temp file
        try:
            sample_path.unlink(missing_ok=True)
            tmp_dir.rmdir()
        except Exception:
            pass


# ── Main ──
if __name__ == "__main__":
    port = int(os.environ.get("PORT", 3002))
    logger.info("Starting PE Analysis Pipeline on port %d", port)
    app.run(host="0.0.0.0", port=port, debug=False)
