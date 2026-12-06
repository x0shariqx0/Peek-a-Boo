"""
dedup.py — SHA-256 based deduplication cache.

Before running the full pipeline, check if we've already analysed
an identical sample.  Results are stored in a simple JSON file
on disk (easily swappable for Redis later).
"""

import hashlib
import json
import logging
import os
from pathlib import Path
from typing import Any, Dict, Optional

logger = logging.getLogger(__name__)

# /app is read-only in the container: point ANALYSIS_CACHE_DIR at a volume.
CACHE_DIR = Path(os.environ.get("ANALYSIS_CACHE_DIR", "/app/cache"))
CACHE_DIR.mkdir(parents=True, exist_ok=True)

# Bump when the report shape changes, so a cached report from an older
# pipeline is not served for the same sample. v2: ranked string indicators
# (strings_intel.py) and the entropy profile (entropy.py).
# v3: maintainer e-mails of statically linked libraries tagged "common".
REPORT_VERSION = 3


def _cache_file(sha: str) -> Path:
    return CACHE_DIR / f"{sha}.v{REPORT_VERSION}.json"


def sha256_of_file(filepath: Path) -> str:
    """Return the hex SHA-256 digest of a file."""
    h = hashlib.sha256()
    with open(filepath, "rb") as fh:
        for chunk in iter(lambda: fh.read(1 << 20), b""):
            h.update(chunk)
    return h.hexdigest()


def get_cached(sha: str) -> Optional[Dict[str, Any]]:
    """Return cached analysis result or None."""
    cache_file = _cache_file(sha)
    if cache_file.exists():
        logger.info("Cache HIT for %s", sha)
        return json.loads(cache_file.read_text())
    logger.info("Cache MISS for %s", sha)
    return None


def store_cache(sha: str, report: Dict[str, Any]) -> None:
    """Persist an analysis report keyed by SHA-256."""
    cache_file = _cache_file(sha)
    cache_file.write_text(json.dumps(report, indent=2))
    logger.info("Cached result for %s", sha)
