"""Test setup: an isolated WORK_DIR, cache dir and engine token, set before import."""

import os
import sys
import tempfile
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ROOT))

_tmp = Path(tempfile.mkdtemp(prefix="pkb-engine-tests-"))
(_tmp / "work").mkdir()
(_tmp / "cache").mkdir()
TOKEN = "t" * 48
(_tmp / "engine_token").write_text(TOKEN + "\n")

os.environ["WORK_DIR"] = str(_tmp / "work")
os.environ["ANALYSIS_CACHE_DIR"] = str(_tmp / "cache")
os.environ["ENGINE_TOKEN_FILE"] = str(_tmp / "engine_token")

# A real x64 MSVC sample, used read-only when it exists on this host.
XCPT4 = Path(os.environ.get("PKB_TEST_XCPT4", "/home/kali/project/tests/bintests/64bit/xcpt4.exe"))
