"""
stage_01_initial/entropy.py
─────────────────────────────────────────────
Byte-entropy profile of the whole file for the triage report's entropy graph.

The file is cut into at most ``points`` equal blocks (never smaller than
``MIN_BLOCK`` bytes) and the Shannon entropy (bits per byte, 0–8) of each block
is computed. Contiguous blocks at or above ``HIGH`` are merged into regions:
packed, compressed or encrypted data usually sits there.
"""

from __future__ import annotations

import math
from collections import Counter
from typing import Any, Dict, List

MIN_BLOCK = 256
HIGH = 7.2


def shannon(data: bytes) -> float:
    n = len(data)
    if not n:
        return 0.0
    return -sum(c / n * math.log2(c / n) for c in Counter(data).values())


def entropy_profile(raw: bytes, points: int = 256) -> Dict[str, Any]:
    size = len(raw)
    if not size:
        return {"block_size": 0, "overall": 0.0, "points": [], "high_regions": [], "threshold": HIGH}
    block = max(MIN_BLOCK, math.ceil(size / points))
    series: List[List[float]] = []
    for start in range(0, size, block):
        series.append([start, round(shannon(raw[start:start + block]), 4)])

    regions: List[Dict[str, Any]] = []
    for start, value in series:
        if value >= HIGH:
            if regions and regions[-1]["end"] == start:
                regions[-1]["end"] = min(size, start + block)
                regions[-1]["max"] = max(regions[-1]["max"], value)
            else:
                regions.append({"start": int(start), "end": min(size, int(start) + block), "max": value})

    return {
        "block_size": block,
        "file_size": size,
        "overall": round(shannon(raw), 4),
        "threshold": HIGH,
        "points": series,
        "high_regions": regions,
    }
