# PE Analysis Pipeline — Documentation

> A modular, Dockerised pipeline for static analysis of PE (Portable Executable) binaries.  
> Currently implements **Stage 1** — triage via [capa](https://github.com/mandiant/capa) and [Detect It Easy (DIE)](https://github.com/horsicq/DIE-engine).

---

## Table of Contents

1. [Architecture Overview](#architecture-overview)  
2. [Directory Structure](#directory-structure)  
3. [File-by-File Reference](#file-by-file-reference)  
4. [How to Build & Run](#how-to-build--run)  
5. [API Reference](#api-reference)  
6. [Testing with Postman / cURL](#testing-with-postman--curl)  
7. [Adding a New Stage](#adding-a-new-stage)  

---

## Architecture Overview

```
┌─────────────┐        POST /analyze         ┌──────────────────────┐
│  Web Server │  ───── base64 PE binary ────▶ │  Docker Container    │
│  (caller)   │                               │  :3002               │
│             │  ◀──── JSON report ────────── │                      │
└─────────────┘                               │  ┌────────────────┐  │
                                              │  │ orchestrator/  │  │
                                              │  │  main.py       │  │
                                              │  │  pipeline.py   │  │
                                              │  │  dedup.py      │  │
                                              │  │  status.py     │  │
                                              │  └───────┬────────┘  │
                                              │          │           │
                                              │  ┌───────▼────────┐  │
                                              │  │ stages/        │  │
                                              │  │  stage_01_…    │──│──▶ capa, DIE
                                              │  │  stage_02_…    │  │    (future)
                                              │  └────────────────┘  │
                                              └──────────────────────┘
```

The pipeline is **plugin-based**: each stage lives in its own directory, inherits from `BaseStage`, and is registered in `config/pipeline.yaml`. The orchestrator dynamically imports and runs enabled stages in order.

---

## Directory Structure

```
/app (inside the container)
├── orchestrator/
│   ├── __init__.py          # Package marker
│   ├── main.py              # Flask HTTP server — entry point
│   ├── pipeline.py          # Dynamic stage loader & sequential runner
│   ├── dedup.py             # SHA-256 deduplication cache
│   └── status.py            # Status publisher (logging; upgradable to Redis/SSE)
│
├── stages/
│   ├── __init__.py          # Package marker
│   ├── base_stage.py        # Abstract base class all stages inherit
│   └── stage_01_initial/
│       ├── __init__.py      # Package marker
│       └── runner.py        # capa + DIE invocation & JSON builder
│
├── config/
│   └── pipeline.yaml        # Ordered list of enabled stages + tool paths
│
├── tools/                   # Vendored CLI binaries (copied during Docker build)
│   ├── capa                 # Mandiant capa (Linux ELF)
│   └── die_linux_portable/  # DIE CLI + Qt libs + signature databases
│
├── Dockerfile               # Multi-section image definition
├── .dockerignore            # Files excluded from Docker build context
├── requirements.txt         # Python dependencies (Flask, PyYAML, gunicorn)
├── test_send.py             # CLI smoke-test script
│
└── docs/
    └── README.md            # ← You are here
```

---

## File-by-File Reference

### `Dockerfile`

| Section | Purpose |
|---|---|
| **Base image** | `ubuntu:22.04` — chosen because DIE ships Qt 5 shared libs that need a compatible glibc and X11/XCB libraries |
| **System deps** | Installs `libglib2.0`, `libfontconfig`, `libxcb-*` etc. so DIE's `diec` can load its Qt libraries headlessly |
| **Python deps** | `pip3 install` from `requirements.txt` (Flask, PyYAML, gunicorn) |
| **Vendored tools** | Copies `capa` and `die_linux_portable/` into `/app/tools/` with execute permissions |
| **App code** | Copies `config/`, `stages/`, `orchestrator/` |
| **Entrypoint** | Runs gunicorn on port 3002 with 2 workers and a 600 s timeout (PE analysis can be slow) |

### `requirements.txt`

Minimal Python dependencies:

- **flask** — lightweight HTTP framework  
- **pyyaml** — parses `pipeline.yaml`  
- **gunicorn** — production WSGI server  

### `config/pipeline.yaml`

Central configuration file. Controls:

- **`stages`** — ordered list of analysis stages. Each entry has:
  - `name` — human-readable label  
  - `module` — Python dotted import path (e.g. `stages.stage_01_initial.runner`)  
  - `enabled` — `true` / `false` toggle  
- **`server`** — host and port settings  
- **`tools`** — absolute paths to vendored binaries inside the container  

To add a new stage, append an entry here and create the corresponding `stages/stage_NN_*/runner.py`.

### `orchestrator/__init__.py`

Empty package marker so Python treats `orchestrator/` as an importable package.

### `orchestrator/main.py`

The **HTTP entry point**. A Flask application exposing two endpoints:

| Endpoint | Method | Description |
|---|---|---|
| `/health` | `GET` | Returns `{"status": "ok"}` — use for Docker health checks and load-balancer probes |
| `/analyze` | `POST` | Accepts `{"binary_b64": "<base64>", "filename": "sample.exe"}`, decodes the binary, runs the pipeline, returns the full JSON report |

**Request flow:**
1. Decode base64 → raw bytes  
2. Write to a temp file on disk (CLI tools need a file path)  
3. Compute SHA-256 → check dedup cache  
4. If cache miss → run `execute_pipeline()`  
5. Cache the result, return JSON  
6. Clean up temp file  

### `orchestrator/pipeline.py`

The **stage orchestrator**. Key functions:

| Function | Purpose |
|---|---|
| `_load_config()` | Reads and parses `config/pipeline.yaml` |
| `_get_enabled_stages()` | Filters to only `enabled: true` stages |
| `load_stage(module_path)` | Dynamically imports a module and instantiates its `StageRunner` class |
| `execute_pipeline(binary_path)` | Runs all enabled stages sequentially, accumulates results into `{"stages": {...}}` |

Stages receive a shared **context** dict containing results from all previously-run stages, allowing later stages to build on earlier analysis.

### `orchestrator/dedup.py`

**SHA-256 deduplication cache** stored as JSON files on disk under `/app/cache/`.

| Function | Purpose |
|---|---|
| `sha256_of_file(path)` | Computes hex SHA-256 of a file (streamed, memory-safe) |
| `get_cached(sha)` | Returns the cached JSON report or `None` |
| `store_cache(sha, report)` | Writes the report to `<sha>.json` |

> **Upgrade path**: swap the file-based backend for Redis by changing only this module — the interface stays the same.

### `orchestrator/status.py`

**Status broadcaster**. Currently logs messages to stdout. Designed with a clean interface so you can later upgrade to:

- Redis pub/sub  
- Server-Sent Events (SSE)  
- WebSocket  

The `StatusPublisher.publish(job_id, status, detail)` method is called at key lifecycle points: `received`, `running`, `completed`, `failed`.

### `stages/__init__.py`

Empty package marker.

### `stages/base_stage.py`

**Abstract base class** that every pipeline stage must inherit. Defines the contract:

```python
class BaseStage(ABC):
    name: str = "unnamed_stage"

    @abstractmethod
    def run(self, binary_path: Path, context: Dict) -> Dict:
        """Execute the stage, return JSON-serialisable results."""
        ...

    def cleanup(self) -> None:
        """Optional post-run cleanup hook."""
        pass
```

### `stages/stage_01_initial/__init__.py`

Package marker for Stage 1.

### `stages/stage_01_initial/runner.py`

**Stage 1 — Initial Static Analysis** using capa and DIE.

| Method | Tool | What it does |
|---|---|---|
| `_run_capa(binary_path)` | capa | Runs `capa -j <file>`, parses JSON output containing capabilities and ATT&CK mappings |
| `_run_die(binary_path)` | DIE | Runs `diec -j <file>`, parses JSON output containing packer/compiler/linker detections |
| `run(binary_path, context)` | — | Calls both tools and returns `{"capa": {...}, "die": {...}}` |

Both methods handle:
- Timeouts (300 s for capa, 120 s for DIE)  
- Non-zero exit codes  
- Invalid JSON output  
- Missing binaries  

### `.dockerignore`

Excludes `.git`, `__pycache__`, `cache/`, and documentation files from the Docker build context to keep image builds fast.

---

## How to Build & Run

```bash
# 1. Build the image
docker build -t pe-pipeline .

# 2. Run the container (port 3002 exposed)
docker run -d --name pe-analyzer -p 3002:3002 pe-pipeline

# 3. Verify it's running
curl http://localhost:3002/health
# → {"status": "ok"}
```

---

## API Reference

### `GET /health`

**Response** `200 OK`

```json
{ "status": "ok" }
```

### `POST /analyze`

**Request body** (JSON):

```json
{
  "binary_b64": "TVqQAAMAAAAEAAAA//8AALgAAAA...",
  "filename": "sample.exe"
}
```

| Field | Type | Required | Description |
|---|---|---|---|
| `binary_b64` | string | ✅ | Base64-encoded PE binary |
| `filename` | string | ❌ | Original filename (used in logs) |

**Response** `200 OK`:

```json
{
  "meta": {
    "sha256": "a1b2c3d4...",
    "filename": "sample.exe",
    "size_bytes": 123456
  },
  "stages": {
    "initial_analysis": {
      "capa": {
        "rules": [ ... ],
        "meta": { ... }
      },
      "die": {
        "detections": [
          { "type": "compiler", "name": "MSVC", "version": "14.0" }
        ]
      }
    }
  }
}
```

**Error responses:**

| Code | Body | Cause |
|---|---|---|
| 400 | `{"error": "missing 'binary_b64'..."}` | Missing or malformed request body |
| 400 | `{"error": "base64 decode failed..."}` | Invalid base64 string |
| 500 | `{"error": "..."}` | Unhandled pipeline exception |

---

## Testing with Postman / cURL

### Postman

1. Open Postman → **New Request**  
2. Method: **POST**  
3. URL: `http://localhost:3002/analyze`  
4. Headers: `Content-Type: application/json`  
5. Body → raw → JSON:

```json
{
  "binary_b64": "<paste base64 of your PE file here>"
}
```

> **Tip:** To get the base64 of a file on Windows:  
> ```powershell
> [Convert]::ToBase64String([IO.File]::ReadAllBytes("C:\path\to\sample.exe")) | Set-Clipboard
> ```
> Then paste from clipboard into Postman.

### cURL

```bash
# Encode and send in one line (Linux/macOS)
curl -X POST http://localhost:3002/analyze \
  -H "Content-Type: application/json" \
  -d "{\"binary_b64\": \"$(base64 -w0 sample.exe)\"}"
```

### test_send.py (included helper)

```bash
pip install requests
python test_send.py sample.exe http://localhost:3002
```

---

## Adding a New Stage

To add **Stage 2 — LLVM IR Lifting** (or any other stage):

### 1. Create the directory

```
stages/
└── stage_02_lifting/
    ├── __init__.py
    └── runner.py
```

### 2. Implement the runner

```python
# stages/stage_02_lifting/runner.py
from pathlib import Path
from typing import Any, Dict
from stages.base_stage import BaseStage

class StageRunner(BaseStage):
    name = "llvm_ir_lifting"

    def run(self, binary_path: Path, context: Dict[str, Any]) -> Dict[str, Any]:
        # Access Stage 1 results if needed:
        # capa_data = context.get("initial_analysis", {}).get("capa", {})

        # Your lifting logic here...
        return {"ir": "...", "cfg": "..."}
```

### 3. Register in pipeline.yaml

```yaml
stages:
  - name: "Initial Analysis (capa + DIE)"
    module: "stages.stage_01_initial.runner"
    enabled: true

  - name: "LLVM IR Lifting"              # ← add this
    module: "stages.stage_02_lifting.runner"
    enabled: true
```

### 4. Update the Dockerfile (if the stage needs new tools)

Add a new `COPY` + `chmod` block in the "Vendored tools" section of the Dockerfile.

### 5. Rebuild

```bash
docker build -t pe-pipeline .
docker run -d -p 3002:3002 pe-pipeline
```

That's it — the orchestrator will automatically discover and run the new stage.

---

## Design Decisions

| Decision | Rationale |
|---|---|
| **Plugin-based stages** | New analyses can be added without touching orchestrator code |
| **YAML config** | Non-developers can enable/disable stages without editing Python |
| **SHA-256 dedup** | Avoids re-analysing the same sample, speeds up repeated submissions |
| **Base64 transport** | Binaries travel safely over JSON/HTTP without multipart complexity |
| **gunicorn** | Production-grade WSGI server with worker management and timeouts |
| **Ubuntu 22.04 base** | DIE ships Qt 5 shared libraries that need compatible system libs |
| **Temp file on disk** | CLI tools (capa, DIE) require file paths, not stdin streams |
