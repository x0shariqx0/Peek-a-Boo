<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="docs/brand/pkb-lift-label-dark.svg">
    <img alt="pkb-lift" src="docs/brand/pkb-lift-label-light.svg" width="420">
  </picture>
</p>

<h1 align="center">Peek-a-Boo</h1>

<p align="center">
  Self-hosted triage and binary lifting for Windows PE files.<br>
  Upload an executable or DLL, get its capabilities, its LLVM IR and a harness kit to rebuild it.
</p>

<p align="center">
  <img alt="Next.js 16" src="https://img.shields.io/badge/Next.js-16-000000?style=flat-square&logo=next.js">
  <img alt="Python 3" src="https://img.shields.io/badge/Python-3-3776AB?style=flat-square&logo=python&logoColor=white">
  <img alt="LLVM 21" src="https://img.shields.io/badge/LLVM-21-262D3A?style=flat-square&logo=llvm">
  <img alt="MongoDB 7" src="https://img.shields.io/badge/MongoDB-7-47A248?style=flat-square&logo=mongodb&logoColor=white">
  <img alt="Docker Compose" src="https://img.shields.io/badge/Docker-Compose-2496ED?style=flat-square&logo=docker&logoColor=white">
</p>

<p align="center">
  <img alt="The Peek-a-Boo landing page" src="docs/screenshots/landing.png" width="860">
</p>

## What it does

1. **Upload** an x64 `.exe` or `.dll` (up to 20 MB). The file is checked by its PE header, not its name.
2. **Triage** runs at once: capa capabilities, Detect It Easy (compiler, linker, packer), PE headers, sections,
   imports and exports, string intelligence and entropy.
3. **Lift** runs in the background with **pkb-lift**: machine code to LLVM IR, with function recovery, signatures
   and exception handling. The lift pane follows the lifter's real phases live.
4. **Read the results**: an IR viewer with a function index, the lift report, the event log, and downloads
   (`clean.ll`, `report.json`, `lifted.obj`, `exports.def` for a DLL).
5. **Rebuild it**: a harness kit (C harnesses, `build.ps1`, `build.sh`, `build.json`) that links the lifted code
   against the C runtime on an isolated Windows machine and compares it with the original.

Lift options cover profiles (`standard`, `fast`, `thorough`), the entry point (`auto`, `main`, an address, a DLL's
exports), hints and an extern map, and admin-only diagnostics.

## Quick start

Requirements: Docker with Compose v2, about 15 GB of disk and 10 GB of RAM.

```bash
git clone <repository-url> PEEK-A-BOO-WEB
cd PEEK-A-BOO-WEB

docker compose up -d
```

That is all: no `.env` or secrets to prepare. On the first start a one-shot `init-secrets` service generates
random secrets (JWT key, MongoDB password, engine token, admin password) and keeps them in Docker volumes.

Open **http://localhost:3000** and sign in as `admin@peekaboo.local`. The password is printed once by:

```bash
docker compose logs init-secrets
```

Change it under *Settings*. To choose the secrets yourself, set `JWT_SECRET`, `DEFAULT_ADMIN_PASSWORD`,
`MONGO_INITDB_ROOT_PASSWORD` or `ENGINE_TOKEN` in a `.env` file before the first start; a value there always wins.

The first start builds the images and downloads Ubuntu packages, LLVM 21, capa, Detect It Easy and the npm dependencies, so it takes a
while. Later builds use the Docker cache.

### Try it

`tests/binaries/` holds four test executables. Upload one on *New Analysis* with the default options:

| Binary | Functions lifted | IR |
|---|---|---|
| `zasm_benchmarks64.exe` | 3,896 | 80.8 MB |
| `SynapseStudio.exe` | 212 | 10.5 MB |
| `coremark64.exe` | 55 | 0.6 MB |
| `stack_args.exe` | 7 | 19 KB |

Treat every upload as hostile. Run harness kits only on an isolated Windows VM.

## Architecture

```mermaid
flowchart LR
    B[Browser] -->|HTTPS :3000| W[web<br>Next.js]
    W -->|bearer token<br>internal network| E[analysis-engine<br>Flask + gunicorn]
    W --> M[(MongoDB 7<br>+ GridFS)]
    E -->|job files on<br>a shared volume| L[lift-worker<br>pkb-lift, no network]
```

| Container | Role |
|---|---|
| `peekaboo-web` | The Next.js app: UI, API, sessions, live progress (SSE). The only published port. |
| `pe-analyzer` | The analysis engine: triage, lift job API, artifacts. Internal network only. |
| `pe-lift-worker` | Runs lifts with `pkb-lift` under CPU, memory, PID and time limits. No network at all. |
| `peekaboo-mongodb` | Users, sessions, jobs, audit log and every file (GridFS). Internal network only. |

### The lifter

`pkb-lift` ships as a prebuilt bundle in `lifter/` and is baked into the engine image at build time. The stack
treats it as a black box: it depends only on the lifter's command line and its output files (`clean.ll`,
`report.json`, `events.jsonl`). Every bundle file is checked against `SHA256SUMS` during the build, and a canary
lift must pass before the image is accepted.

To build with another staged lifter, set two lines in `.env` and run the same `docker compose up -d --build`:

```bash
LIFTER_DIR=./PKB-lifter   # the bundle directory
LIFTER_TAG=0.5            # tag of the engine image, so images never overwrite each other
```

`scripts/stage_web_lifter.sh` stages a lifter build in the expected layout. The lift cache is keyed on the
lifter's SHA-256, so results of one lifter are never served for another.

## Security

- Short-lived access tokens with rotating refresh sessions, per-client lockout and timing-safe checks.
- A same-origin check on every state-changing API call, `SameSite=Strict` cookies and a nonce-based CSP.
- The engine and MongoDB sit on an internal network. The engine needs a bearer token that only it and the web
  container can read.
- Secrets are random per installation, kept in Docker volumes with owner-only permissions, never in the repository.
- Lift options are validated against one JSON schema, and argv is built from constant tables without a shell.
- Every container runs as a non-root user with a read-only root file system and no capabilities.

Two reviews with their fixes are in [`docs/security/`](docs/security/).

## Repository layout

```text
my-app/                 Next.js web application (pages, API routes, lib/, tests/)
FYP_initial_analyzer/   analysis engine and lift worker (one image), with pytest suites
lifter/                 the pkb-lift bundle (binary, semantics, canary, SHA256SUMS)
tests/binaries/         test executables and their SHA-256
database/init/          MongoDB first-start script (collections and indexes)
scripts/                init-secrets.sh (secrets at start), stage_web_lifter.sh (stage a lifter build)
docs/                   architecture book (PDF), security reviews, brand files
docker-compose.yml      the deployment
```

## Documentation

The full architecture and system documentation is a 114-page book:
**[docs/final/build/PEEKABOO_ARCHITECTURE.pdf](docs/final/build/PEEKABOO_ARCHITECTURE.pdf)**.
It covers deployment, the web app, authentication, the API, the data model, triage, the lift pipeline, the harness
kit, data flows, security, the design system, testing, operations and history. Its Markdown chapters are in
[`docs/final/`](docs/final/README.md).

## Development

```bash
# web app
cd my-app && npm ci && npm run lint && npm test

# engine
cd FYP_initial_analyzer && python3 -m pytest -q
```

Useful commands:

```bash
docker compose ps                                  # status
docker compose logs -f web analysis-engine lift-worker
docker compose down                                # stop; data volumes are kept
```
