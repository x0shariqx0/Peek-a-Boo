# LIFTER_INTEGRATION_SPEC.md: pkb-lift in the PEEK-A-BOO web stack

Status: implemented 2026-11-23 (sections 10.1 to 10.6). Section 12 records where the implementation differs from this plan. Written 2026-11-23. **Updated 2026-12-01: section 14 moves the stack to lifter commit `4ea3150` and to the lifter's own `--emit-build` kit. Do section 14 next.**

**Rules for the agent that works on this plan (they override anything below that says otherwise):**

1. Work only inside `/home/kali/webcomp/` (this repository is `/home/kali/webcomp/Peek-a-Boo-WebReworked/`).
   Every file you create, edit, build or delete lies under that folder, apart from temporary files in your own job
   directory and the Windows VM staging folder `C:\pkb_test\stage\` (rule 4).
2. Do not modify anything outside `/home/kali/webcomp/`. In particular, never edit, build, relink, commit, `git`
   anything in, or delete files of `/home/kali/project/` (the lifter sources `tools/pkb_lift`, its `build/`
   directories, `tests/`, the ledgers and the docs). Do not run `ninja`, `cmake`, `git` or the lifter's own scripts
   with a working directory or output inside `/home/kali/project/`.
3. You may read and copy from `/home/kali/project/`: copy the files you need into this repository (the bundle via
   `scripts/stage_web_lifter.sh`, fixtures, reference outputs), then work on the copies. A copy is the only way
   lifter data enters this repository. If something in the lifter looks wrong, write it down in WORK_DONE (WD.11)
   for the lifter's owner; do not fix it there.
4. Windows runs use `ssh windows-vm` and the staging folder `C:\pkb_test\stage\` only; never wine. Do not change
   anything else on the VM (the lifter's Tier 2 runs share it).
5. Never pass `--pdb`, `--return-by-use` or any `PKB_LIFTER_*` variable other than `PKB_LIFTER_SEMANTICS_OVERLAY`
   to the lifter. Keep the lift timeout policy of WD.11 item 5 (no default raise).

Sources:
- `pkb-lift`: `tools/pkb_lift` at commit `98ec35f`.
- Web stack: `Peek-a-Boo-WebReworked`, traversed through its graphify graph (`graphify-out/`, 2034 nodes, AST-only build).

The binary in `PKB-lifter/pkb-lift` is byte-identical (sha256 `b4d6ad2e7f098a09…`) to `tools/pkb_lift/build/tools/pkb-lift/pkb-lift`.

## 1. Goal and decisions

The analysis engine (`FYP_initial_analyzer`) gains a second stage that lifts an uploaded x64 PE to LLVM IR with `pkb-lift`. The web app (`my-app`) accepts lifting options:
- safe defaults;
- an optional "Advanced" panel;
- an admin-only "Diagnostics" tier.

It also shows the results in an improved UI that keeps the dark, dense, Binary Ninja-like look.

Decisions, each justified in the sections below:

1. **Asynchronous jobs.** Lifting is a job, not a request. A lift takes from 13 s (xcpt4) to over 500 s (dhtest), with peak RSS up to 1.3 GB. The current synchronous `POST /analyze` with a 20-minute HTTP timeout does not scale to that.
2. **Separate worker container.** The lifter runs in its own `lift-worker` container, built from the same image as the engine API. Memory and CPU limits then apply to the lifter alone, and a lift cannot starve the triage API.
3. **Options are data, never strings.** The web sends a JSON object. The engine validates it against one schema and builds `argv` itself; no shell is ever involved. Every option that names a file on disk is engine-controlled or disabled.
4. **Prebuilt lifter.** The image installs the prebuilt lifter from `PKB-lifter/` (a staged bundle, section 4.3), passed in with a Compose `additional_contexts` entry. Building remill, LLVM and Z3 inside Docker would take about an hour per image build and gains nothing for a deployment.
5. **Engine is internal.** The engine is reachable only on an internal Docker network, and only with a shared bearer token. Neither the engine nor MongoDB publishes a host port.

## 2. Current state (graph traversal)

| Area | Where | Finding |
|---|---|---|
| Upload | `my-app/app/api/jobs/route.js` `POST()` | Multipart `binary`, `.exe`/`.dll` by extension only, 20 MB cap, session auth, `createJob` then `runRealAnalysis` (fire and forget). |
| Engine call | `my-app/lib/jobs/store.js` `runRealAnalysis()` | Whole file sent as base64 JSON to `${ANALYSIS_ENGINE_URL}/analyze`; one 20-minute HTTP request; response capped at 50 MB; report saved to GridFS. |
| Artifact download | `app/api/jobs/[id]/download/route.js` | Exists, keyed on `job.outputFileId`; never filled today. |
| Live status | `app/api/jobs/stream/route.js`, `lib/hooks/use-job-stream.js` | SSE stream that polls the jobs collection; good base for lift progress. |
| Engine API | `FYP_initial_analyzer/orchestrator/main.py` | Flask + gunicorn (2 workers, 600 s timeout). `POST /analyze`, `GET /health`. |
| Stages | `orchestrator/pipeline.py`, `config/pipeline.yaml`, `stages/base_stage.py` | Stage loader by module path; `stage_02_lifting` already reserved (commented out) in `pipeline.yaml`. |
| Dedup | `orchestrator/dedup.py` | Cache keyed on the binary's sha256 only. |
| Image | `FYP_initial_analyzer/Dockerfile` | `ubuntu:22.04`, runs as root, capa + DIE vendored. |
| Compose | `docker-compose.yml` | `analysis-engine` publishes `3002:3002`; `mongodb` publishes `27017:27017`; default secrets in fallbacks. |

Security defects found on the way (fix them as part of this work):

- **D1 (high): path traversal in `orchestrator/main.py`.** `sample_path = tmp_dir / filename` uses the client-supplied `filename`. A name such as `../../app/config/pipeline.yaml` writes outside the temp directory; an absolute name replaces the whole path (`Path("/tmp/x") / "/etc/y"` is `/etc/y`). Never use a client name on disk.
- **D2 (high): engine port open.** The engine has no authentication and publishes port 3002 on the host. Anyone who can reach the host can run the pipeline, or fill the cache.
- **D3 (high): MongoDB port and default credentials.** MongoDB publishes port 27017 on the host, and Compose falls back to the root password `change_me_strong_password`. The admin password falls back to `Admin@123456` and `JWT_SECRET` to a placeholder.
- **D4 (medium): spoofable rate limit.** `lib/security/rate-limit.js` keys on `X-Forwarded-For`, which the client controls when no trusted proxy strips it.
- **D5 (medium): header injection in the download filename.** The download route writes `job.outputFilename` into `Content-Disposition` unescaped (quote and CRLF injection once the name derives from user input).
- **D6 (medium): dedup ignores options.** Once options exist, a cached result for other options would be returned. The key must also cover the options and the tool versions.
- **D7 (low): the engine container runs as root.** It has a writable root filesystem and no resource limits.
- **D8 (low): weak CSP.** The CSP allows `'unsafe-eval' 'unsafe-inline'` scripts. Move to nonce-based CSP when the UI is reworked.

## 3. Lifter audit

### 3.1 Runtime requirements

- **ELF.** x86-64, dynamically linked, needs GLIBC 2.34 or older. `ubuntu:22.04` (glibc 2.35) fits; the build host is Ubuntu 22.04.5.
- **Shared libraries** (from `ldd`):
  - `libLLVM.so.21.1`: the apt.llvm.org `libllvm21` package, built as `1:21.1.8~++20251221…`.
  - `libz3.so.4`: Ubuntu `libz3-4` 4.8.12.
  - `libffi8`, `libedit2`, `zlib1g`, `libzstd1`, `libxml2`, `libtinfo6`, `libbsd0`, `libicu70`, `liblzma5`, `libmd0`, and the C++ runtime.
- **Data files the binary opens at run time** (from `strace` of a full lift):
  - `amd64_avx.bc`, the remill x86 semantics. Searched in the compiled-in build directory, then in the compiled-in install directory `/usr/local/share/remill/21/semantics`, then `/usr/local/share/remill/21.1/semantics` and `/usr/share/remill/21.1/semantics`. Install all six x86 semantics files there: `amd64.bc`, `amd64_avx.bc`, `amd64_avx512.bc`, `x86.bc`, `x86_avx.bc`, `x86_avx512.bc` (3.3 MB for the amd64 three).
  - `pkb_avx2_overlay.bc`, the pkb semantics overlay. Its path is compiled in as an absolute build-tree path. The environment variable `PKB_LIFTER_SEMANTICS_OVERLAY` replaces it.
- **The overlay must be pinned.** If the overlay file is missing, the lifter prints `semantics overlay: cannot read …` and continues without it. AVX2 instructions then lift with the plain remill semantics (silently different output). The container must set `PKB_LIFTER_SEMANTICS_OVERLAY` and the health check must verify that the file exists.
- **Finding `main`.** The `tests/findmain.py` helper finds `main` of an MSVC x64 image. It needs `llvm-objdump-21`, from the `llvm-21` package.
- **Producing a COFF `.obj`** (optional output) needs `opt-21` (`llvm-21`) and `clang-21`.

### 3.2 Command line

Every option below is defined by `tools/pkb-lift/main.cpp` (45 `cl::opt`s). `--help` also lists several hundred generic LLVM options; the engine must reject all of those. The tier says who may set an option from the web:
- **B**: basic, always on or chosen automatically.
- **A**: Advanced panel, any user.
- **D**: admin Diagnostics.
- **X**: never exposed.

| Option | Type / default | Tier | Web field and validation |
|---|---|---|---|
| `<input>` | path | X | Engine-controlled: `/work/<job>/input.bin`. |
| `--va` | hex | B | `entry`: `auto` (default), `main`, `pe_entry`, or `va`. With `va`: `^0x[0-9a-fA-F]{1,16}$`, inside an executable section of the image (checked with pefile before the lift). |
| `--dll` | bool | B | Set automatically when the PE `Characteristics` has `IMAGE_FILE_DLL`; `--va` is then omitted. |
| `--deobfuscate` | bool, off | B | On by default (the gate configuration). |
| `--resolve-targets` | bool, off | B | On by default. |
| `--refine-signatures` | bool, off | B | On by default. |
| `--ipcp` | bool, off | B | On by default. |
| `--resolve-exceptions` | bool, off | B | On by default. |
| `--max-iterations` | uint, 10 | A | Integer 1 to 50. |
| `--crt-boundary` | `auto`, `none`, or `0x<va>`, default `auto` | A | Enum, or a hex VA inside the image. |
| `--crt-startup` | `auto`, `on`, `off`; `auto` | A | Enum. |
| `--check-image-addresses` | `off`, `warn`, `error`; `warn` | A | Enum. |
| `--strict-semantics` | bool, off | A | Bool. |
| `--vector-returns` | bool, on | A | Bool, sent as `--vector-returns=false` when off. |
| `--translate-indirect-calls` | bool, on | A | Bool. |
| `--ipcp-closed-world` | bool, off | A | Bool, with a warning in the UI (asserts that the lifted tree is the whole program). |
| `--no-abi` | bool, off | A | Bool (the output keeps the remill `State` form). |
| `--event-detail` | `basic`, `detailed`; `basic` | A | Enum. |
| `--hints` | file (JSONL trace) | A | Separate upload, at most 5 MB, each line parsed as JSON; the engine stores it as `/work/<job>/hints.jsonl`. |
| `--extern-map` | file | A | Separate upload, at most 256 KB, each line matching `^0x?[0-9a-fA-F]{1,16} [A-Za-z_?@$][A-Za-z0-9_?@$]{0,255}$`; stored as `extern.map`. |
| `--emit-def` | path | B (DLL) | Engine-controlled `out/exports.def` when `dll` is set. |
| `--all-functions` | bool | D | Batch lift of every function; output can be very large. |
| `--min-func-size` | uint, 64 | D | Integer 16 to 4096, only with `all-functions` or `deobf-section`. |
| `--deobf-section` | section name | D | `^\.[A-Za-z0-9_$]{1,7}$` and present in the PE. |
| `--block-lift` | bool | D | Bool. |
| `--signature-solver` | `off`, `shadow`; `off` | D | Enum. |
| `--verify-each` | bool | D | Bool (slow). |
| `--pkb-time-passes` | bool | D | Bool; output goes to the log. |
| `--semantics-overlay` | bool, on | D | Bool. |
| `--return-by-use` | bool, off | X | Kept off by project rule (late callers read results of void prototypes). |
| `-o`, `--report`, `--event-jsonl`, `--scan-output` | paths | X | Engine-controlled names under `/work/<job>/out/`. |
| `--dump-ir`, `--dump-func-phases`, `--trace-func`, `--dump-crt-decision`, `--dump-crt-signatures`, `--scan-section`, `--scan-all`, `--deobf-targets`, `--raw`, `--base`, `--preserve-callgraph` | various | X | They write into the working directory, exit early, take engine paths, or apply to non-PE input. |

The project has no `--pdb` option, and none may be added for the web: a PDB is only a test oracle.

### 3.3 Outputs

| Output | Produced by | Size (xcpt4 / large) | Use |
|---|---|---|---|
| `clean.ll` | `-o` | 4.7 MB / hundreds of MB | Main artifact, LLVM 21 textual IR. |
| `report.json` | `--report` | 150 KB | Schema `version: 1`. Top-level keys: `input`, `function_count`, `functions[]`, `unnamed_externals[]`, `unsupported_instructions[]`, `crt_startup`, `crt_startup_reason`, `cpuid_clears`. Each function entry: `name`, `has_signature`, `register_params`, `final_params`, `extra_gpr_params`, `return`, `return_source`, `non_standard_regs`, `guessed_arity_calls`, `speculative_arg_loads`, `raw_image_constants`, `code_address_constants`. |
| `events.jsonl` | `--event-jsonl` | 4 KB (17 events) | One JSON object per line: `schema_version`, `run_id`, `seq`, `timestamp_ms`, `kind`, `severity`, `message`, `payload`. Kinds include `run_started`, `input_load_*`, `lifting_*`, `pipeline_*`, `abi_recovery_*`, `late_discovery_round_*`, `output_write_*` and the terminal `run_done`: `payload.status` is `success` (with `output_file`) or `failed` (with `exit_code`, `reason`). Errors: `run_error`, `verify_each_failed`, `lift_handler_failed`. |
| `LIFT_REPORT` line | stderr log | 1 line | Summary counters: `functions`, `no_signature`, `ret_by_vote`, `variadic`, `state_fallback`, `unresolved_indirect`, `guessed_arity_calls`, `speculative_arg_loads`, `raw_image_constants`, `unsupported_insn_classes`, `unnamed_externals`, `crt_startup`. |
| `lift.log` | stdout/stderr | 20 KB / MBs | Diagnostics; shown only to the owner, capped, and filtered (section 6). |
| `opt.ll` (optional) | `opt-21 -passes="verify,default<O3>"` | smaller than `clean.ll` | Optimized IR. |
| `lifted.obj` (optional) | `clang-21 -target x86_64-pc-windows-msvc -O3 -fno-stack-protector -mno-stack-arg-probe -mllvm -trap-unreachable -c clean.ll` | about 0.3 MB | COFF object to link on Windows (the project's Tier 2 recipe). |
| `exports.def` (DLL) | `--emit-def` | small | Linker module definition. |

Exit status:
- `0`: success.
- `1`: error (bad input, missing `--va`, verifier failure).
- `124`: wall-clock timeout from `timeout`.
- `137`: killed (memory limit or a cancel).
- Any other status is mapped to `failed` with the exit code kept.

Judge success by `run_done.payload.status` together with the exit status.

Resource profile (single lift, measured on the build host):

| Binary | Wall time | Peak RSS |
|---|---|---|
| xcpt4 | 12 to 13 s | 0.17 GB |
| dhtest (2.7 MB code, five late-discovery rounds) | over 500 s | 1.3 GB |

Default job limits:
- wall time 600 s;
- address space 6 GiB;
- output files 1 GiB;
- one concurrent lift per worker.

### 3.4 Choosing the root function

`entry: auto` resolves the root in this order:
- **DLL**: `--dll`, with no `--va`.
- **MSVC executable**: `findmain.py` finds the user `main` from `mainCRTStartup` (it handles `/INCREMENTAL` jump thunks). Use that VA.
- **Otherwise**: the PE entry point (`AddressOfEntryPoint` + `ImageBase`), with a warning in the job record that the CRT startup code is lifted too.

The chosen strategy and VA are stored in the job and shown in the UI.

Input accepted for lifting: PE32+ with `Machine` = `IMAGE_FILE_MACHINE_AMD64` (0x8664). A PE32 (x86) file is rejected for the lifting stage with a clear message; triage still runs. The web copy "x86 or x64" changes to say lifting is x64 only.

## 4. Docker

### 4.1 Compose (`docker-compose.yml`)

```yaml
services:
  web:
    # unchanged build; add:
    environment:
      ANALYSIS_ENGINE_URL: http://analysis-engine:3002
      ENGINE_TOKEN_FILE: /run/secrets/engine_token
    secrets: [engine_token]
    networks: [frontend, backend]

  analysis-engine:
    build:
      context: ./FYP_initial_analyzer
      additional_contexts:
        lifter: ./PKB-lifter
    image: pe-pipeline:0.5
    # no "ports:" entry: reachable only from the backend network
    command: ["gunicorn", "--bind", "0.0.0.0:3002", "--workers", "2", "--threads", "4",
              "--timeout", "120", "--chdir", "/app", "orchestrator.main:app"]
    environment:
      ENGINE_TOKEN_FILE: /run/secrets/engine_token
      WORK_DIR: /work
    secrets: [engine_token]
    volumes: [lift-work:/work]
    read_only: true
    tmpfs: ["/tmp:size=256m"]
    user: "10001:10001"
    cap_drop: [ALL]
    security_opt: ["no-new-privileges:true"]
    pids_limit: 256
    networks: [backend]

  lift-worker:
    image: pe-pipeline:0.5           # same image, other entry point
    command: ["python3", "-m", "orchestrator.lift_worker"]
    environment:
      WORK_DIR: /work
      LIFT_CONCURRENCY: "1"
      LIFT_TIMEOUT_S: "600"
      LIFT_MEM_BYTES: "6442450944"
    volumes: [lift-work:/work]
    read_only: true
    tmpfs: ["/tmp:size=512m"]
    user: "10001:10001"
    cap_drop: [ALL]
    security_opt: ["no-new-privileges:true"]
    mem_limit: 8g
    cpus: 2.0
    pids_limit: 128
    network_mode: none               # the lifter never needs a network
    restart: unless-stopped

  mongodb:
    # remove "ports:"; join backend only
    networks: [backend]

networks:
  frontend: {}
  backend: { internal: true }

volumes:
  mongodb-data: {}
  lift-work: {}

secrets:
  engine_token:
    file: ./secrets/engine_token     # 32+ random bytes, git-ignored
```

Notes:
- `web` must publish port 3000 on the `frontend` network only. The `backend` network has `internal: true`, so the engine and the database have no route to the outside.
- Remove the default-secret fallbacks (`${VAR:-…}`) for `JWT_SECRET`, the admin password and the MongoDB password. Use `${VAR:?set VAR}` so Compose refuses to start without them (D3).
- `additional_contexts` needs Compose v2.17+ and BuildKit.

### 4.2 Engine image (`FYP_initial_analyzer/Dockerfile`)

Changes against the current file (keep the capa and DIE steps as they are):

```dockerfile
# syntax=docker/dockerfile:1.7
FROM ubuntu:22.04
ENV DEBIAN_FRONTEND=noninteractive
ARG WITH_COFF=0

# 1. Base packages (existing list) plus the lifter's runtime libraries
RUN apt-get update && apt-get install -y --no-install-recommends \
      python3 python3-pip ca-certificates wget gnupg util-linux \
      libz3-4 libffi8 libedit2 zlib1g libzstd1 libxml2 libtinfo6 libbsd0 libicu70 \
      # ... existing DIE/Qt libraries ...
    && rm -rf /var/lib/apt/lists/*

# 2. LLVM 21 from apt.llvm.org (signed repo), pinned to the build's version
RUN wget -qO- https://apt.llvm.org/llvm-snapshot.gpg.key | gpg --dearmor -o /usr/share/keyrings/llvm.gpg \
 && echo "deb [signed-by=/usr/share/keyrings/llvm.gpg] http://apt.llvm.org/jammy/ llvm-toolchain-jammy-21 main" \
      > /etc/apt/sources.list.d/llvm21.list \
 && apt-get update && apt-get install -y --no-install-recommends libllvm21 llvm-21 \
 && if [ "$WITH_COFF" = "1" ]; then apt-get install -y --no-install-recommends clang-21; fi \
 && rm -rf /var/lib/apt/lists/*

# 3. The staged lifter bundle (section 4.3), verified
COPY --from=lifter / /opt/pkb/
RUN cd /opt/pkb && sha256sum -c SHA256SUMS \
 && install -m 0755 bin/pkb-lift /usr/local/bin/pkb-lift \
 && mkdir -p /usr/local/share/remill/21/semantics \
 && install -m 0644 share/semantics/*.bc /usr/local/share/remill/21/semantics/ \
 && install -m 0644 share/pkb_avx2_overlay.bc /opt/pkb/pkb_avx2_overlay.bc \
 && (ldd /usr/local/bin/pkb-lift | grep "not found" && exit 1 || true)
ENV PKB_LIFTER_SEMANTICS_OVERLAY=/opt/pkb/pkb_avx2_overlay.bc

# 4. Build-time smoke lift of the bundled canary: fails the build on a broken install
RUN pkb-lift /opt/pkb/canary/canary.exe --va "$(cat /opt/pkb/canary/main_va)" \
      --deobfuscate --resolve-targets --refine-signatures --ipcp --resolve-exceptions \
      -o /tmp/canary.ll --report /tmp/canary.json \
 && grep -q 'define' /tmp/canary.ll && rm -f /tmp/canary.*

# 5. Application code and an unprivileged user
RUN useradd -u 10001 -r -s /usr/sbin/nologin pkb && mkdir -p /work && chown pkb:pkb /work
COPY config/ /app/config/
COPY stages/ /app/stages/
COPY orchestrator/ /app/orchestrator/
USER 10001
HEALTHCHECK CMD python3 -m orchestrator.healthcheck
```

`orchestrator/healthcheck.py` must fail the health check unless all of these hold:
- `/usr/local/bin/pkb-lift` runs;
- `amd64_avx.bc` is in the semantics directory;
- the file in `PKB_LIFTER_SEMANTICS_OVERLAY` exists;
- the `/work` volume is writable.

`/health` also reports the lifter's commit and sha256 from `/opt/pkb/LIFTER_VERSION`.

If apt.llvm.org no longer serves the pinned `21.1.8` build, use a fallback: stage `libLLVM.so.21.1` into the bundle (`lib/`) and point `LD_LIBRARY_PATH` at it. Record the choice in `LIFTER_VERSION`.

### 4.3 The staged bundle (`PKB-lifter/`)

`PKB-lifter/` holds a reproducible bundle instead of a lone binary. A new script, `tools/pkb_lift/scripts/stage_web_lifter.sh <dest>`, fills it from a build. The script refuses a dirty work tree unless `--allow-dirty` is given.

```
PKB-lifter/
  bin/pkb-lift
  share/semantics/{amd64,amd64_avx,amd64_avx512,x86,x86_avx,x86_avx512}.bc
  share/pkb_avx2_overlay.bc
  tools/findmain.py
  canary/canary.exe, canary/main_va      # a small Wave 0 regression binary (orig_01)
  LIFTER_VERSION                         # git commit, build date, LLVM package version, binary sha256
  SHA256SUMS
```

## 5. Engine (backend) design

### 5.1 HTTP API (Flask, all routes require `Authorization: Bearer <engine token>`, compared with `hmac.compare_digest`)

| Method and path | Body | Result |
|---|---|---|
| `POST /jobs` | `multipart/form-data`: `binary` (octet stream), `options` (JSON, schema 5.2), optional `hints`, `extern_map` | `202 {job_id}`. The engine stores files as `/work/<job_id>/input.bin` etc. and writes `job.json` (`queued`). |
| `GET /jobs/<id>` | none | `job.json`: state, chosen root, timings, `LIFT_REPORT` counters, error. |
| `GET /jobs/<id>/events?after=<seq>` | none | `events.jsonl` lines after `seq` (at most 500), for SSE relaying. |
| `GET /jobs/<id>/artifacts/<name>` | none | Streams one artifact; `name` from a fixed allowlist: `clean.ll.zst`, `opt.ll.zst`, `lifted.obj`, `report.json`, `exports.def`, `lift.log`. |
| `DELETE /jobs/<id>` | none | Cancel: the worker kills the process group; then the job directory is removed. |
| `POST /analyze` | existing | Kept for triage; fix D1 (the client `filename` is only logged, after `secure_filename`-style sanitizing, and never used on disk). |
| `GET /health` | none | Liveness, plus the lifter version (no token needed; returns no secrets). |

`job_id` is a server-generated UUIDv4. Every path is built as `WORK_DIR / str(uuid.UUID(job_id)) / <fixed name>`, then checked with `resolve().is_relative_to(WORK_DIR)`.

### 5.2 Options schema (single source of truth)

`FYP_initial_analyzer/config/lift_options.schema.json` (JSON Schema 2020-12) is the contract. The web imports a copy, generated into `my-app/lib/lift/options-schema.js` by `npm run gen:lift-schema`, and mirrors it with zod. The engine validates with `jsonschema` (add `jsonschema>=4.21` to `requirements.txt`). Both reject unknown keys (`additionalProperties: false`).

```json
{
  "entry": {"mode": "auto|main|pe_entry|va", "va": "0x140001000"},
  "profile": "standard|fast|thorough",
  "outputs": {"opt_ll": false, "coff_obj": false},
  "advanced": {
    "max_iterations": 10, "crt_boundary": "auto", "crt_startup": "auto",
    "check_image_addresses": "warn", "strict_semantics": false,
    "vector_returns": true, "translate_indirect_calls": true,
    "ipcp_closed_world": false, "no_abi": false, "event_detail": "basic",
    "timeout_s": 600
  },
  "diagnostics": {
    "all_functions": false, "min_func_size": 64, "deobf_section": null,
    "block_lift": false, "signature_solver": "off", "verify_each": false,
    "time_passes": false, "semantics_overlay": true
  }
}
```

Profiles fill the five basic switches:
- `standard`: all five on (the configuration every gate run uses).
- `fast`: without `--resolve-targets` and `--ipcp`.
- `thorough`: `standard` plus `--max-iterations=20`.

`timeout_s` is between 30 and 600 for users and up to 1800 for admins. The web sends `diagnostics` only for admins. The engine also receives `X-User-Role` with the bearer token and drops `diagnostics` for any other role.

### 5.3 argv builder (`orchestrator/lift_args.py`)

The builder is a pure function: `build_argv(options, job_dir, pe_info) -> list[str]`.

- Starts from `["/usr/local/bin/pkb-lift", str(job_dir/"input.bin")]`.
- Appends only flags from a constant table that maps schema fields to flag spellings. A bool becomes `--flag` or `--flag=false`; an enum or integer becomes `--flag=<value>`, rendered from validated data.
- Adds the engine-controlled outputs: `-o out/clean.ll --report out/report.json --event-jsonl out/events.jsonl` (and `--emit-def out/exports.def` for a DLL).
- Has unit tests for every field, for rejection of unknown fields, and for the claim that no user string reaches `argv` except a validated VA, a section name or an enum.

### 5.4 Worker (`orchestrator/lift_worker.py`)

1. Picks the oldest `queued` job by an atomic rename of `job.json` state (`os.replace` of a lock file under `/work/<id>/`), with up to `LIFT_CONCURRENCY` jobs in flight.
2. Validates the input:
   - `MZ` and `PE\0\0` signatures, PE32+ magic, machine AMD64;
   - size at most 20 MB;
   - the requested VA is in an executable section.

   Then it resolves the root (section 3.4) and builds `argv`.
3. Runs `prlimit --as=$LIFT_MEM_BYTES --fsize=1073741824 --nofile=256 --core=0 -- timeout --signal=TERM --kill-after=15 $TIMEOUT <argv>` with `subprocess.Popen` (list argv, `shell=False`, `cwd=job_dir/"out"`, `start_new_session=True`). The environment is minimal: `PATH`, `LANG=C.UTF-8`, `PKB_LIFTER_SEMANTICS_OVERLAY`. stdout and stderr go to `lift.log`, with a 16 MB cap enforced by the reader thread.
4. Tails `events.jsonl` while the process runs and copies the progress into `job.json` (`phase`, `round`, `last_seq`).
5. Afterwards:
   - optional `opt-21` and `clang-21` steps under the same `prlimit`/`timeout` wrapper;
   - `clean.ll` and `opt.ll` compressed with zstd;
   - the `LIFT_REPORT` line parsed into counters;
   - state set to `completed` or `failed`, with an exit-code mapping (section 3.3) and a reason drawn from `run_done.payload.reason` (no raw stack text).
6. Cleans up: job directories older than `WORK_TTL_H` (default 24) are removed once the web has fetched the artifacts.

### 5.5 Dedup

Cache key: `sha256(binary) ‖ sha256(canonical JSON of the options) ‖ lifter binary sha256 ‖ LLVM package version` (D6). Only completed lifts are cached. A cached job still gets its own job record.

### 5.6 Pipeline integration

`config/pipeline.yaml` keeps `stage_01_initial` synchronous for triage. Lifting does not run as a `pipeline.yaml` stage inside `/analyze`; it is its own job type, because of its duration. The reserved `stage_02_lifting` entry stays commented, with a note pointing here.

## 6. Web (backend) changes in `my-app`

1. `POST /api/jobs` accepts an optional `liftOptions` field (JSON string) and optional `hints` / `externMap` files. It also:
   - validates them with the zod mirror of 5.2;
   - checks the PE header bytes (machine AMD64 for lifting), not just the extension;
   - creates one job with `stages: {triage, lift}` and stores the canonical options on it.
2. `lib/jobs/store.js`:
   - **Transport.** Replace base64 JSON with streaming multipart to `POST /jobs` on the engine (the `undici` `FormData`); keep the 50 MB response cap for JSON.
   - **Token.** Read it from `ENGINE_TOKEN_FILE`, never from the client.
   - **New functions.** `submitLiftJob`, `pollLiftJob` (a server-side poller started per job, with backoff from 2 s to 15 s), `relayLiftEvents`.
   - **Artifacts.** When the engine reports `completed`, fetch each artifact into GridFS (`lift/<jobId>/<name>`), stream to stream, with a per-artifact size cap (`clean.ll.zst` up to 512 MB). Record `artifacts: [{name, size, sha256, gridfsId}]` on the job.
3. **Routes.**
   - `GET /api/jobs/[id]/lift`: status and counters.
   - `GET /api/jobs/[id]/lift/events?after=`: owner only.
   - `GET /api/jobs/[id]/artifacts/[name]`: owner only, `name` from the allowlist, `Content-Disposition: attachment; filename*=UTF-8''<RFC 5987 encoded>` built from `<sanitized original stem>.<artifact name>`. This fixes D5; apply the same fix to the existing download route.
   - `GET /api/jobs/[id]/ir?fn=<name>&offset=&limit=`: a server-side slice of `clean.ll` for one function (from a function offset index built at import time), so the browser never loads the whole file.
4. The SSE stream (`app/api/jobs/stream/route.js`) also emits `lift-progress` events (phase, round, seq) for the user's active lifts.
5. **Rate limits and quotas** (D4):
   - key on `user.id`;
   - trust `X-Forwarded-For` only behind a configured proxy (`TRUSTED_PROXY_COUNT`);
   - lifts: at most 2 in flight per user and 20 per day per user; admins exempt.
6. **Audit.** `lib/security/audit-logger.js` records job creation with the options hash, cancellation, and artifact download.

## 7. Frontend and UI

The theme stays dark with the current red accent, and moves closer to a Binary Ninja-like workspace:
- multi-pane layout;
- a dense monospace code view;
- a symbol sidebar;
- tabbed views;
- a status bar.

Fonts are self-hosted through `next/font/local` (CSP `font-src 'self'`); Google Fonts is not allowed.

Design tokens go in `app/globals.css` as CSS variables, with light mode kept. Remove the `!important` overrides by moving the components to the tokens.

- Surfaces: `--bg-0` (app), `--bg-1` (panes), `--bg-2` (raised), `--border`.
- Text: `--fg-0` and `--fg-muted`.
- Accent: `--accent` (current red), `--accent-weak`.
- Code tokens: `--tok-keyword`, `--tok-type`, `--tok-global` (`@` names), `--tok-local` (`%` names), `--tok-number`, `--tok-comment`, `--tok-label`.
- Status: `--ok`, `--warn`, `--err`.

### 7.1 New Analysis page (`app/dashboard/new-analysis/page.js`)

- The drop zone stays. After a file is chosen, a client-side header probe reads the first 4 KB and shows machine, DLL/EXE, image base, entry RVA and sections. It warns early that x86 cannot be lifted (the server checks again).
- **"Lift to LLVM IR" card**, on by default:
  - profile segmented control (Fast / Standard / Thorough);
  - entry selector: Auto (recommended) / `main` / PE entry / Custom VA (hex input, validated against the probed sections);
  - output checkboxes: optimized IR, COFF `.obj` (shown only when the engine reports `coff: true` in `/health`).
- **"Advanced" disclosure**, collapsed by default:
  - every A-tier field of section 3.2, each with a one-line help text taken from the option's description;
  - "Reset to defaults";
  - the effective command preview, rendered by the same table as the engine (read-only, for transparency; it is never sent).
- **"Diagnostics" disclosure**: admins only.
- Optional uploads for the hints trace and the extern map, with their size and format checks.
- Submit sends `binary` and `liftOptions` (and the files) in one multipart request.

### 7.2 Job page (`app/dashboard/jobs/[id]/page.js`)

Tabs: **Overview**, **Triage** (the existing capa/DIE/PE/strings views), **Lift**, **Artifacts**, **Logs**.

- **Lift tab, three panes.**
  - Left, the function sidebar from `report.json`: name, parameter count, return kind, badges for `no signature`, `guessed arity`, `raw image constants`. It is searchable and virtualized.
  - Center, the IR viewer: a virtualized, line-numbered monospace view of the selected function from `/api/jobs/[id]/ir`. Syntax colouring comes from a small tokenizer that emits text nodes inside spans. No `dangerouslySetInnerHTML` and no HTML parsing of IR.
  - Right, the details pane for the function: signature sources, unresolved indirect calls, constants.
- **Progress while running.** A phase timeline driven by `lift-progress` SSE events: load, lift, pipeline, ABI, late-discovery rounds with target counts, write. It also shows elapsed time against the timeout, and a Cancel button (`DELETE`).
- **Summary strip.** The `LIFT_REPORT` counters, crt-startup decision, chosen root and lifter version.
- **Artifacts tab.** Name, size, sha256, download button; a note that the `.obj` links with the project's Windows recipe.
- **Logs tab.** The owner's `lift.log` (first and last 2,000 lines). It replaces the `"LIFTER"` placeholder in `execution-logs-card.js`.

### 7.3 Accessibility and responsiveness

- Panes collapse to tabs below 1024 px.
- Every control has a label.
- Keyboard: `/` focuses the function search, and the arrow keys move between functions.
- Colour is never the only status signal: badges carry text.

## 8. Security controls (summary)

| Threat | Control |
|---|---|
| Argument injection into the lifter | Schema-validated options; argv from a constant table; `shell=False`; no client strings except a validated VA, section name or enum; LLVM `cl::opt`s and file-taking flags never exposed. |
| Path traversal | No client filename on disk (fixes D1); UUID job dirs; fixed artifact names; `resolve().is_relative_to(WORK_DIR)` checks. |
| Malicious or huge input | Size cap, PE magic and machine checks; `prlimit` address-space, file-size, nofile and core limits; `timeout` with kill; per-container `mem_limit`, `cpus`, `pids_limit`; output caps and streamed transfer. |
| Lifter compromise (parsing hostile PE) | The worker runs as a non-root user with `cap_drop: ALL`, `no-new-privileges`, a read-only root filesystem, `network_mode: none`, the default seccomp profile, and only `/work` writable. The lifter never executes the sample. |
| Unauthorized engine use | Internal network only (fixes D2); bearer token from a Docker secret, constant-time compare; the role header honoured only together with the token. |
| Data exposure across users | Every web route checks the job owner (`findJobByIdForUser`); artifact names allowlisted; logs filtered to the owner. |
| Stale or wrong cached results | Dedup key includes options and tool versions (fixes D6). |
| XSS through IR or strings | IR rendered as text nodes; CSP tightened with nonces (D8); no HTML rendering of engine output. |
| Header injection | RFC 5987 `filename*`, a sanitized stem (fixes D5). |
| Abuse and denial of service | Per-user rate limits and lift quotas keyed on the user id (fixes D4); engine queue with fixed concurrency. |
| Secrets | No default secrets in Compose (fixes D3); MongoDB not published; the engine token in a Docker secret. |

## 9. Tests and acceptance

Engine (pytest):
- `build_argv` table tests;
- schema rejection of unknown keys, bad VA, out-of-section VA, a `diagnostics` block from a non-admin;
- path-safety tests (traversal names, absolute names);
- worker state machine with a fake lifter (exit codes 0, 1, 124, 137, a missing `run_done`);
- dedup key changes when options change.

Image:
- the build fails on a missing library, a missing semantics file or a broken canary lift;
- the health check fails when `PKB_LIFTER_SEMANTICS_OVERLAY` points nowhere.

Web (vitest and `node --test`):
- zod mirror equals the generated schema;
- upload rejects x86 for lifting;
- artifact route owner check and filename encoding;
- SSE relays `lift-progress`.

End to end:
- `docker compose up`, then upload xcpt4 (`64bit/xcpt4.exe`) with the Standard profile;
- expect `completed` in under 60 s, `functions=253` in the summary, `clean.ll` downloadable, and the IR viewer showing `sub_140002000_native`;
- cancel a dhtest lift and check that the process is gone and the job reads `cancelled`.

Security checks:
- `docker compose config` shows no published 3002 or 27017;
- a request to the engine without the token gets 401;
- the `../` filename upload is stored as `input.bin`;
- `--dump-ir` cannot be produced from any web input.

## 10. Implementation order

1. **Security fixes that stand alone:** D1, D2, D3, D5 (small, no feature dependency).
2. **Lifter bundle:** `stage_web_lifter.sh`, `PKB-lifter/` layout, Dockerfile steps 2 to 4, health check. The image builds and the canary lifts.
3. **Engine:** schema, `lift_args.py`, `POST/GET /jobs`, worker, Compose services and networks. Test with curl and the token.
4. **Web backend:** store and routes, artifact import to GridFS, SSE relay, quotas.
5. **Frontend:** tokens and theme cleanup, New Analysis lift card with Advanced, job page Lift tab, artifacts and logs.
6. End-to-end and security acceptance (section 9); then CSP nonces (D8).

## 11. Risks and open points

- **LLVM package drift.** apt.llvm.org may drop the exact `21.1.8` build; section 4.2 gives the fallback of bundling `libLLVM.so.21.1`.
- **Large lifts.** Some binaries (the dhtest class) exceed 500 s and produce very large IR; the UI must present `timeout` as an expected result, not an error. Raising limits is an admin decision per job, not a default.
- **Licensing of the canary binary.** Use a project-built Wave 0 binary (`orig_01`).
- **`findmain.py`.** It covers MSVC startup only; MinGW and other runtimes fall back to the PE entry point, and the UI says so.
- **Disk usage.** IR can reach hundreds of MB per job: GridFS storage needs a retention policy (proposed: 14 days for artifacts, reports kept).

## 12. Implementation notes

All six steps of section 10 are implemented. Where the code differs from the plan above:

- **Staging script location.** `stage_web_lifter.sh` lives in `scripts/` of this repository, not in `tools/pkb_lift/scripts/`: the lifter tree is read-only for this work. Run it as `scripts/stage_web_lifter.sh PKB-lifter --src <tools/pkb_lift> [--allow-dirty]`. The staged bundle records `dirty=yes` when `--allow-dirty` was needed.
- **Cancel and delete.** `DELETE /jobs/<id>` on the engine cancels a queued or running job; the job keeps a `job.json` with state `cancelled` (inputs and outputs removed) so the web can read the final state. A second `DELETE` on a finished job removes its directory. The web deletes the engine job after it has imported the artifacts.
- **Diagnostics from non-admins.** The engine rejects a `diagnostics` block from a non-admin with `400`; the web strips the block before it validates.
- **Dedup (D6).** Lift results are cached under `WORK_DIR/lift-cache/<key>` (`orchestrator/lift_cache.py`); the key also covers the sha256 of the optional uploads. Triage keeps its sha256-only cache (it has no options).
- **Web runtime.** The web image moves to Node 22 (`zlib.createZstdDecompress` decompresses `clean.ll.zst` for the IR index).
- **IR index.** `clean.ll` is decompressed into GridFS (`lift/<jobId>/clean.ll`) and indexed by byte offset in the `lift_ir_index` collection; `/api/jobs/[id]/ir` reads one function with a GridFS range read.
- **Rate limits (D4).** Login and registration are limited per account e-mail; `X-Forwarded-For` is used only with `TRUSTED_PROXY_COUNT`. Uploads are limited per user id.
- **CSP (D8).** `my-app/proxy.js` sets a per-request nonce with `'strict-dynamic'`; `'unsafe-eval'` only in development. `style-src` keeps `'unsafe-inline'` for style attributes. API responses get `default-src 'none'`.
- **Fonts.** Lato (UI) and Fira Code (code), both OFL, self-hosted under `my-app/app/fonts/` with ligatures and contextual alternates off for code.
- **Light mode.** The `!important` overrides are gone: the remaining light-mode rules are unlayered (they win over Tailwind's layered utilities) and map the old palette onto the tokens. New components use the tokens directly.

Verified without Docker (the build host has no Docker): engine (gunicorn) and worker run natively against the staged bundle, MongoDB 7.0 locally, web as a production build. xcpt4 through the UI: `completed`, `functions=253`, IR viewer shows `sub_140002000_native` 34 s after submit (lift 15.4 s). dhtest cancel: process gone, state `cancelled`. Security checks of section 9 pass. Not verified: `docker compose build/up`, capa and DIE as uid 10001 on a read-only root filesystem, and the apt.llvm.org pin.

## 13. Harness kit (PLAN_WEB_HARNESS.md, `web_harness/`)

The lift artifacts are shown together with how an analyst uses them. Every completed lift gets a harness kit: the
commands and C harnesses that turn `clean.ll` into a running Windows program, or a single function called with
chosen arguments.

### 13.1 Where the kit is made

The plan puts the generator in the lifter as `pkb-lift --emit-build`. The staged lifter (`pkb-lift-wip36`, sha256
`8aef1c0a…`) has no such option, and the lifter tree is read-only for this repository. The engine therefore makes the
kit itself after the lift: `FYP_initial_analyzer/orchestrator/harness_kit.py` `build_kit()`. Its inputs are the
lift's own outputs: the `define` lines with `"pkb.public_entry"` and `!llvm.linker.options` from `clean.ll`, the caution
flags from `report.json`, the export mapping from `exports.def`, and the import directory, subsystem, DLL
characteristics and relocations from the PE headers (pefile). The output follows the plan's `build.json` schema
(`pkb-lift-build` version 1, with a `generator` block that names the engine). When a future lifter writes
`--emit-build`, the worker can read that output instead. The lifter argv, the `.ll` and the report do not change.

### 13.2 Option, artifacts and worker

- `outputs.harness_kit` (boolean, default `true`) in `config/lift_options.schema.json`, mirrored in
  `my-app/lib/lift/options-schema.js` (generated) and the zod schema. New analysis has a "Harness kit" checkbox.
- When the engine has clang-21 (`WITH_COFF=1`, now the compose default), the kit implies `lifted.obj`. The compile
  line is the Tier 2 line with `-Wno-override-module` (`lift_worker.CLANG_OBJ_ARGV`, the same tokens as the kit's
  `compile_ir` step). The worker also compile-checks the generated harness sources with
  `clang-21 -target x86_64-pc-windows-msvc -O0 -c` and records the result in `build.json` `checks`.
- New artifacts (engine `jobs.ARTIFACTS`, web `lib/lift/artifacts.js`):
  - `build.json` (`out/build/build.json`, application/json, 16 MB cap).
  - `harness-kit.zip` (`out/harness-kit.zip`, application/zip, 256 MB cap).
  The zip holds `kit/` with `build.json`, `harness_main.c`, `harness_funcs.c`, `harness_dll.c` (for a DLL),
  `build.ps1`, `build.sh`, `README.txt`, `lifted.obj`, `exports.def`, `clean.ll` (up to 128 MB) and, for a mingw
  image, `msvcrt_legacy.def`.
- The job record gets a `harness` summary (`crt_profile`, `entry_kind`, `entry_symbol`, `functions`, `harnesses`),
  which is cached with the other fields. A kit failure is a warning; the lift still completes.

### 13.3 Rules (plan section 7.1)

- **CRT profile** from the imported DLLs: `v100` (msvcr100/msvcp100, VC10 and SDK 7.1 libraries), `unsupported:<dll>`
  (msvcr70 to msvcr120 other than 100: compile steps only), `ucrt` (vcruntime140, ucrtbase, api-ms-win-crt),
  `msvcrt_legacy` (msvcrt.dll: the kit makes `msvcrt_legacy.lib` with `llvm-dlltool` from the image's own import
  names), `static` (no CRT DLL).
- **Entry kind**: `dll`; `none` for an all-functions lift; `entry` when the root is the PE entry point (linked as
  `/ENTRY`, marked experimental); `winmain`/`wwinmain` from subsystem 2; `wmain` from wide-argv imports; otherwise
  `main`.
- **Extra import libraries**: one `<stem>.lib` per other imported DLL. CRT and `api-ms-win-*` DLLs are skipped, and so
  is a stem that does not match `^[A-Za-z0-9][A-Za-z0-9_.-]{0,63}$`, with a warning.
- No string from the sample reaches a command line. Export names reach C only as octal-escaped literals.

### 13.4 Harnesses

- `harness_main.c` is the Tier 2 driver (`main`, `wmain`, `WinMain` or `wWinMain`), and the default for an
  executable.
- `harness_funcs.c` covers every public function. It is run as
  `harness_funcs.exe <symbol|0xVA> <token>...` or `--list`.
- `harness_dll.c` covers a DLL. It is run as `harness_dll.exe <dll> <export|#ord> <token>...`, `--list`, or
  `--diff <original.dll> <lifted.dll> ...`.
- Argument tokens are one per parameter: `i8..i64`, `u8..u64`, `f32`, `f64`, `bits:0x`, `v128:0x<32>`, `null`,
  `buf:<n>[:<fill>]`, `strhex:` and `wstrhex:`.
- Output lines start with `PKB_HARNESS`. A fault is reported by a vectored exception handler as
  `status=fault code=… address=…` with exit code 3. Frame-based `__try` cannot be used, because on Windows the
  dispatcher cannot walk out of lifted frames and the process died with no report.
- A `__vectorcall` entry is declared with the asm label `"\01sub_<va>_native"`. Without the `\01`, clang decorates
  the name as `@@<bytes>`; a unit test checks this.

### 13.5 Web

- `GET /api/jobs/[id]/lift/build` returns `build.json` to the job's owner (`readLiftBuild`).
- The job page has a new **Harness** tab (`_components/harness-tab.js`, helpers in `lib/lift/harness.js`). It has
  four steps:
  1. Choose the harness: main by default, function, DLL or entry.
  2. Function or export and the arguments editor. The kinds offered are restricted to the slot type, values are
     validated, edge values are a menu, and text is hex-encoded in the browser.
  3. Build commands for Windows (PowerShell) or a Linux cross-build, with the exact steps and placeholders behind a
     disclosure.
  4. The run line, the compare or diff line, and a guide to reading the output.
- The tab also shows the facts, the kit contents, the engine compile check, the warnings and the download.
- The fixed notice reads: run only inside an isolated Windows x64 VM. The web never runs a harness.
- The Lift tab's Details pane links to the Harness tab with the function preselected ("Call in the harness →").

### 13.6 Verification

- Engine: `tests/test_harness_kit.py` covers the rule table, IR parsing, the three fixture kits, the no-sample-string
  check, compile checks and the vectorcall symbol. The full suite has 130 tests.
- Web: `my-app/tests/harness.test.mjs` covers tokens, validation, run lines and the allowlist.
- On the Windows VM (clang 21.1.0, VS 2022 Build Tools), the kits of `edge_stack_args_v143_O2MD.exe`,
  `edge_noreturn_v100_O2MD.exe` and `edge_dll_exports.dll` give these results:
  - `build.ps1 -Harness all -CompileIr`: `BUILD=OK` for all three kits.
  - `-Compare` against both original executables: `COMPARE=MATCH`.
  - `six(...)`: `ret.i64=1000000000107`.
  - `twelve(...)`: `ret.lane0.f64=400`.
  - DLL `--diff Sum3`: `verdict=same`.
  - A null function-pointer argument: `status=fault code=0xc0000005`, exit code 3.

## 14. Update to lifter `4ea3150` and the lifter's `--emit-build` kit (2026-12-01)

This section replaces WD.11 items 1, 2, 4 and 7. Follow the rules at the top of this file: everything is done
inside this repository; the lifter tree is only read and copied from.

**Status (2026-12-01): implemented.** WORK_DONE (WD.1, WD.3, WD.5, WD.10, WD.11) describes the result and what
is left.

### 14.1 What changed in the lifter since the staged bundle (`c0e5bb62`, dirty, sha256 `8159d463…`)

| Commit | Change | Effect on the web stack |
|---|---|---|
| `be9af81` | PROB-259: a `.rdata` range that the program passes to `VirtualProtect`, `VirtualProtectFromApp` or `VirtualProtectEx` with a constant address is no longer folded as constant. | Output changes only for images that re-protect their own pages. `lift.log` gains a line `protected at run time: 0x…`; harmless for the log filter. |
| `2e871af` | `PKB_LIFTER_SKIP_PASS_SITES` (experiment only). | Must never be set. The worker's minimal environment already keeps it out; keep it that way. |
| `aa023ec` | The lift report lists `__vectorcall` public functions (they were missing from `functions[]`). Their `name` is `sub_<va>_native` without the `\01` escape. | `report.json` can have more entries than before; the Lift tab, the IR index and the kit's caution notes see these functions now. No schema change (`version` stays 1). |
| `4ea3150` | Semantics overlay: legacy SSE4.1 `PINSRB/PINSRD/PINSRQ` are no longer no-ops (PROB-168). | The overlay file changes: restage `share/pkb_avx2_overlay.bc` together with the binary, never one without the other. |

There is no new or removed command-line option since `c0e5bb62`. `--emit-build=<dir>` and the hidden
`--emit-build-object-in-kit` were already in that bundle.

The target build, verified by the lifter's gates (948 unit tests; a re-lift of 201 corpus rows identical to the
previous baseline except for the intended rows; Tier 2 on Windows):

| File | sha256 |
|---|---|
| `bin/pkb-lift` | `c039c9a11671450f66e3e2161bc5259dafb87cdef66b38464e86b6b37818c9c1` |
| `share/pkb_avx2_overlay.bc` | `5699ebccc3122a89d6fa0ffd3766855b17e764ae3907cba88ba27abb8b4bc744` |

Frozen read-only copies of exactly these two files: `/home/kali/project/tests/out/pkb-lift-wip42` and
`/home/kali/project/tests/out/pkb_avx2_overlay-wip42.bc`.

### 14.2 Restage the bundle (copy only)

1. Back up the current bundle inside this repository (for example `tar czf` into your job directory).
2. Run `scripts/stage_web_lifter.sh PKB-lifter --src /home/kali/project/tools/pkb_lift --allow-dirty --force`.
   `--allow-dirty` is needed: the lifter tree has an unrelated modified submodule (`third_party/Simplifier`). The
   script only reads the lifter tree.
3. Check `sha256sum PKB-lifter/bin/pkb-lift PKB-lifter/share/pkb_avx2_overlay.bc` against 14.1. If either differs
   (the lifter's `build/` may have been rebuilt since), copy the two frozen files of 14.1 into the bundle instead
   (`cp`, never a link), then regenerate `SHA256SUMS` and set `binary_sha256` in `LIFTER_VERSION`. Record the commit
   as `4ea3150`.
4. Smoke test from the bundle, with the pinned overlay, outside Docker:
   `PKB_LIFTER_SEMANTICS_OVERLAY=$PWD/PKB-lifter/share/pkb_avx2_overlay.bc PKB-lifter/bin/pkb-lift
   PKB-lifter/canary/canary.exe --va=0x140001138 -o <tmp>/clean.ll --report <tmp>/report.json
   --emit-build=<tmp>/build`; expect exit 0, `Done.` and `Wrote the build kit to <tmp>/build`.
5. Update WD.1 (bundle history row) and `README`/`web_harness/PROGRESS.md` mentions of the old sha.

### 14.3 Use `--emit-build` in the worker

The lifter now writes the kit during the lift. The engine stops generating it and only packages it.

**argv** (`orchestrator/lift_args.py` `build_argv`): when `outputs.harness_kit` is on, append the
engine-controlled `--emit-build=<job>/out/build`. When the worker will also ship `lifted.obj` (clang-21 present,
`WITH_COFF=1`), append `--emit-build-object-in-kit`, so the kit marks the IR compile step optional. Neither flag
is in the options schema or the web; both are added after the user's flags, like `-o` and `--report`. Keep
`--report <job>/out/report.json` and `-o <job>/out/clean.ll` as they are: the kit refers to them as `../report.json`
and `../clean.ll` (`build.json` `inputs`), relative to `out/build`.

**What the lifter writes into `out/build/`** (`lib/Tools/BuildKit.cpp`, read it, do not change it):

- always `build.json` (`schema: "pkb-lift-build"`, `schema_version: 1`, `generator: {"name": "pkb-lift",
  "version": 1}`, `tool: {"lifter": null, "lifter_commit": null, "llvm": "21"}`), `build.ps1`, `build.sh`
  (mode 0755) and `README.txt`;
- `harness_main.c` when the entry kind has a driver, `harness_funcs.c` when at least one public function is
  callable, `harness_dll.c` for a DLL;
- `msvcrt_legacy.def` for a mingw image. It already leaves out `_HUGE`, `_onexit`, `_vsprintf_s_l`, `atexit` and
  `sprintf_s`, which the UCRT `msvcrt.lib` start-up defines (the `_onexit` link error of WD.11 item 1);
- `exports.def` only for a DLL lifted without `--emit-def`. The worker passes `--emit-def <job>/out/exports.def`,
  so `build.json` `inputs.def` is `../exports.def` and no copy is written into `out/build`. The `link_dll` step
  reads `/DEF:exports.def` from the kit directory, so the worker copies `out/exports.def` to
  `out/build/exports.def` (post step 2).

`build.json` `checks` is empty and `kit.zip` is `harness-kit.zip`. Facts, rules, harness sources, tokens, steps and
placeholders are those of WD.6 to WD.8 (the lifter's templates are byte-identical to `harness_kit.py`'s, checked by
golden files on the lifter side).

**Post steps of the worker, new order:**

1. `opt-21` when `opt_ll` is set (unchanged).
2. clang-21 `lifted.obj` with the unchanged `CLANG_OBJ_ARGV`, written to `out/build/lifted.obj` (that is where
   `build.json` `inputs.object` points). If `coff_obj` is set, also keep or link it as `out/lifted.obj` for the
   artifact route. If the compile fails although `--emit-build-object-in-kit` was passed, add the warning
   `lifted.obj not produced: run build.ps1 -CompileIr` to `build.json` `warnings`. For a DLL, copy
   `out/exports.def` to `out/build/exports.def`.
3. Read `out/build/build.json`; fill only the engine-owned fields: `checks` (the existing harness compile check),
   `tool.lifter` (bundle `binary_sha256`) and `tool.lifter_commit` (from `LIFTER_VERSION`), and append engine
   warnings. Do not touch `facts`, `steps`, `harnesses` or the sources. Write it back with the same key order.
4. Zip `harness-kit.zip` so that the relative paths of `build.json` stay valid: the kit directory as `kit/`
   (every file of `out/build`, including `lifted.obj` and, for a DLL, `exports.def`), and next to it at the zip root
   `clean.ll` when it is 128 MB or less (`MAX_LL_IN_KIT`) and `report.json`. When `clean.ll` is too large,
   leave it out and keep the existing README note that the user must put `clean.ll` next to `kit/`. Fixed member
   dates; no symlinks (unchanged rules).
5. Fill the job record's `harness` summary from `build.json` (`facts.crt_profile`, `facts.entry_kind`,
   `facts.entry_symbol`, the function count, the harness ids, the warning count).
6. zstd of `clean.ll` and `opt.ll` (unchanged).

**Fallback.** Keep `harness_kit.build_kit()` for a bundle whose lifter has no `--emit-build` (check once at worker
start with `pkb-lift --help` and record `emit_build: true|false` in `/health`). Fix its `_onexit` bug now (WD.11
item 1): leave the five names above out of `msvcrt_legacy.def`, as `kStartupDefinedNames` in the lifter's
`BuildKit.cpp` does. When the lifter writes the kit, `build_kit()` is not called.

**Web.** No change to the Harness tab is needed: it reads `build.json` through `GET /api/jobs/[id]/lift/build`.
Check that it does not assume `generator.name == "peekaboo-web-kit"`; show `generator.name` in the facts panel.
Update the README text of the kit download if it describes the old layout (`kit/clean.ll`); the new layout has
`clean.ll` beside `kit/`.

**Cache (WD.11 item 3).** Add the kit generator to the cache key: `generator.name` and `generator.version` of the
kit that will be produced (`pkb-lift`/1 with `--emit-build`, `peekaboo-web-kit`/`GENERATOR_VERSION` for the
fallback). The lifter sha256 is already in the key, so a restage invalidates old entries.

### 14.4 Verification before the switch is done

1. Engine pytest (130 tests) still passes; add tests for: the two new argv flags (present only with
   `harness_kit`, never from user input), the zip layout of 14.3 step 4, the engine-owned fields of `build.json`,
   the fallback with a lifter without `--emit-build`, and the fixed `msvcrt_legacy.def` of `build_kit()`.
2. Lift the three fixtures (`tests/fixtures/harness/`: `stack_args.exe`, `noreturn_v100.exe`,
   `dll_exports.dll`) with the new bundle, once with `--emit-build` and once through the fallback. Compare the two
   `build.json` files: they must agree apart from `generator`, `tool`, `checks` and `inputs` paths. Write every
   other difference into WD.11 for the lifter's owner; do not patch around it.
3. On the VM, for the three fixtures plus one mingw image (`edge_variadic_mingw` from
   `/home/kali/project/tests/bintests/edge/`, copied into this repository): `build.ps1 -Harness all` gives
   `BUILD=OK`; `-Compare` gives `COMPARE=MATCH` for the executables; the DLL `--diff Sum3` gives `verdict=same`.
   The mingw kit is the test of the `_onexit` fix.
4. `docker compose build` (`pe-pipeline:0.5` with the new bundle; the build sections need `network: host`), then
   one end-to-end job through the UI with the kit downloaded and built on the VM.
5. Update WORK_DONE: WD.1 bundle history, WD.3 post steps, WD.5 generator, WD.10 results, WD.11 (close items 1,
   2, 3, 4, 7 or record what is left).

### 14.5 Follow-up: restage to lifter `226a639` (added 2026-12-01, after 14.1 to 14.4 were done)

The lifter moved on after the `4ea3150` bundle was staged. Same rules as above: copy only.

| Commit | Change | Effect on the web stack |
|---|---|---|
| `3c4d064`, `226a639` | PROB-186: `longjmp` called through a function pointer (`/MT` runtime front-end, `/MD` import thunk `jmp [__imp_longjmp]`) runs the lifted `__finally` blocks and destructors. | Output changes only for images that call `longjmp` through a pointer under a `__finally` or a C++ object. No new option, no new file, no report or kit change. |

| File | sha256 |
|---|---|
| `bin/pkb-lift` | `90a292b70328d735f5c674e90b78c8727e0a0918b1484ae890828555d9b8e310` |
| `share/pkb_avx2_overlay.bc` | `5699ebccc3122a89d6fa0ffd3766855b17e764ae3907cba88ba27abb8b4bc744` (unchanged) |

Frozen copies: `/home/kali/project/tests/out/pkb-lift-wip44` and `/home/kali/project/tests/out/pkb_avx2_overlay-wip42.bc`.
Lifter gates: 950 unit tests; corpus re-lift `tests/out/s34` (203 rows) identical to the previous baseline apart
from the two intended rows; both new rows pass on Windows.

Steps:
1. Back up `PKB-lifter/` inside this repository.
2. Restage as in 14.2 (`--allow-dirty --force`); check the two hashes above. If the binary differs, copy the frozen
   `pkb-lift-wip44` instead; record the commit as `226a639`.
3. Repeat the 14.2 smoke test and `pytest`; rebuild `pe-pipeline:0.5`; one VM kit (`stack_args`) with
   `BUILD=OK` and `COMPARE=MATCH`.
4. Add a WD.1 bundle-history row. Nothing else in the engine or the web changes.

## WORK_DONE

A handover reference for the next agent. It describes the lifter integration and the harness kit as they now
stand in this repository: what is supported, how each part works, which limits apply, what was verified, and what
is still open. It was written on 2026-12-01 from the code, not from memory; file and line references are to the
current tree. Sections 12 and 13 above give the design history.

Ground rules that still apply:

- The lifter tree (`/home/kali/project/tools/pkb_lift`, builds in `/home/kali/project/tests/out/`) is read-only.
  Copy data out of it, never write to it. All writes stay inside this directory.
- Windows runs use `ssh windows-vm` (clang 21.1.0, VS 2022 Build Tools, staging folder `C:\pkb_test\stage\`).
  Never wine.
- There is no git here. Run `graphify update .` after code changes.

### WD.1 The lifter bundle

`PKB-lifter/` is the staged lifter that the engine image installs. It is filled by
`scripts/stage_web_lifter.sh <dest> --src <tools/pkb_lift> [--allow-dirty] [--force]`.

| File | Purpose |
|---|---|
| `bin/pkb-lift` | The lifter (ELF x86-64, needs `libLLVM.so.21.1` and `libz3.so.4`). Installed as `/usr/local/bin/pkb-lift`. |
| `share/semantics/{amd64,amd64_avx,amd64_avx512,x86,x86_avx,x86_avx512}.bc` | remill semantics, installed in `/usr/local/share/remill/21/semantics`. |
| `share/pkb_avx2_overlay.bc` | The pkb semantics overlay, pinned with `PKB_LIFTER_SEMANTICS_OVERLAY=/opt/pkb/pkb_avx2_overlay.bc`. |
| `tools/findmain.py` | Finds the MSVC `main` (needs `llvm-objdump-21`). |
| `canary/canary.exe`, `canary/main_va` | `orig_01_abi_strings_crt.exe`, main at `0x140001138`. The image build lifts it as a smoke test. |
| `LIFTER_VERSION`, `SHA256SUMS` | Commit, dirty flag, build date, LLVM package, binary sha256. The image build runs `sha256sum -c`. |

Bundle history:

| When | Binary sha256 | Commit | Who |
|---|---|---|---|
| 2026-11-23 | `b4d6ad2e7f…` | `b1948b7` | This session (first integration). |
| 2026-11-26 | `8aef1c0a…` (= `tests/out/pkb-lift-wip36`) | `8ec59129` | This session (harness work). Backup: `$CLAUDE_JOB_DIR/tmp/backup/PKB-lifter.pre-wip36.tgz`. |
| 2026-11-30 19:31 UTC | `8159d463…` | `c0e5bb62`, dirty | Not this session. Backup: `$CLAUDE_JOB_DIR/tmp/backup/PKB-lifter-c0e5bb62.tgz`. |
| 2026-12-01 02:58 UTC | `c039c9a1…` (= `tests/out/pkb-lift-wip42`), overlay `5699ebcc…` | `4ea3150`, dirty (unrelated `third_party/Simplifier`) | Section 14. **Current contents.** |

The current bundle was staged with `scripts/stage_web_lifter.sh PKB-lifter --src /home/kali/project/tools/pkb_lift
--allow-dirty --force`. The lifter's `build/` binary and overlay matched the frozen wip42 copies, so no file was
swapped. `LIFTER_VERSION` records `commit=4ea3150…`. The lifter HEAD was `66a39fd`, which only changes
`CHANGES.md` and `to_continue.md`; it is kept as `head_commit`. `SHA256SUMS` was regenerated after that edit.
The binary reports `Ubuntu LLVM version 21.1.8`.

Lifter changes since `c0e5bb62` that matter here (section 14.1):

- PROB-259: `.rdata` that the program re-protects with `VirtualProtect*` is no longer folded as constant.
  `lift.log` can show `protected at run time: 0x…`.
- `__vectorcall` public functions are now listed in `report.json` `functions[]`.
- The overlay makes legacy SSE4.1 `PINSRB/PINSRD/PINSRQ` work. They were no-ops before.
- `PKB_LIFTER_SKIP_PASS_SITES` is for experiments only. The worker's minimal environment keeps it out.

There is no new command-line option. The bundle has `--emit-build=<dir>` and the hidden
`--emit-build-object-in-kit`; the engine now uses both (WD.3, WD.5).

### WD.2 Lift options (what a user can ask for)

The contract is `FYP_initial_analyzer/config/lift_options.schema.json` (JSON Schema 2020-12,
`additionalProperties: false` at every level). The web mirrors it in `my-app/lib/lift/options-schema.js`
(generated by `npm run gen:lift-schema`) and in the zod schema `my-app/lib/lift/options.js`.

**Entry (`entry.mode`):**

| Mode | Root |
|---|---|
| `auto` (default) | DLL: `--dll`. Executable: the MSVC `main` from `findmain.py`; if none is found, the PE entry point, with a warning that CRT start-up code is lifted too. |
| `main` | The MSVC `main`. The job fails with `entry.mode=main: no MSVC main found in this image` if there is none. |
| `pe_entry` | `ImageBase + AddressOfEntryPoint`. |
| `va` | `entry.va`, pattern `^0x[0-9a-fA-F]{1,16}$`, which must lie in an executable section. |

**Profile:** `standard` (default) turns on `--deobfuscate --resolve-targets --refine-signatures --ipcp
--resolve-exceptions` with 10 iterations. `fast` drops `--resolve-targets` and `--ipcp`. `thorough` is standard
with `--max-iterations=20`.

**Outputs:**

| Field | Default | Effect |
|---|---|---|
| `opt_ll` | false | `opt-21 -S -passes=verify,default<O3>` gives `opt.ll`. |
| `coff_obj` | false | `lifted.obj` from clang-21. Rejected when the engine has no clang (`WITH_COFF=0`). |
| `harness_kit` | true | `build.json` and `harness-kit.zip` (WD.5). When clang-21 is present it also makes `lifted.obj`. |

**Advanced (any user) to flag:**

| Field | Values (default) | Flag |
|---|---|---|
| `max_iterations` | 1 to 50 (from the profile) | `--max-iterations=N` |
| `crt_boundary` | `auto`, `none`, `0x<va>` inside the image (`auto`) | `--crt-boundary=` |
| `crt_startup` | `auto`, `on`, `off` (`auto`) | `--crt-startup=` |
| `check_image_addresses` | `off`, `warn`, `error` (`warn`) | `--check-image-addresses=` |
| `strict_semantics` | bool (false) | `--strict-semantics` |
| `vector_returns` | bool (true) | `--vector-returns` / `=false` |
| `translate_indirect_calls` | bool (true) | `--translate-indirect-calls` |
| `ipcp_closed_world` | bool (false) | `--ipcp-closed-world` |
| `no_abi` | bool (false) | `--no-abi` |
| `event_detail` | `basic`, `detailed` (`basic`) | `--event-detail=` |
| `timeout_s` | 30 to 600 for users, up to 1800 for admins (600) | wall-clock limit, not a lifter flag |

**Diagnostics (admin only).** The engine returns 400 if a non-admin sends this block; the web strips it first.

| Field | Values (default) | Flag |
|---|---|---|
| `all_functions` | bool (false) | `--all-functions` |
| `min_func_size` | 16 to 4096 (64), sent only with `all_functions` or `deobf_section` | `--min-func-size=` |
| `deobf_section` | `^\.[A-Za-z0-9_$]{1,7}$`, must exist in the image (null) | `--deobf-section=` |
| `block_lift` | bool (false) | `--block-lift` |
| `signature_solver` | `off`, `shadow` (`off`) | `--signature-solver=` |
| `verify_each` | bool (false) | `--verify-each` |
| `time_passes` | bool (false) | `--pkb-time-passes` |
| `semantics_overlay` | bool (true) | `--semantics-overlay` |

**Uploads:** `hints` (JSONL, at most 5 MB, every line must parse) becomes `--hints <job>/hints.jsonl`.
`extern_map` (at most 256 KB, each line `0x<hex> <symbol>`) becomes `--extern-map <job>/extern.map`.

**Never exposed:** every file-taking or early-exit flag (`--dump-ir`, `--trace-func`, `--scan-*`, `--raw`,
`--base`, …), every generic LLVM `cl::opt`, and `--return-by-use` (kept off by project rule).
`--emit-build` and `--emit-build-object-in-kit` are not options either: the engine adds them itself (WD.3).

### WD.3 How a lift runs

**argv** is built by `orchestrator/lift_args.py` `build_argv()` from constant tables. No shell is used, and no
client string reaches argv except a validated VA, a validated section name or an enum. Shape:

```
/usr/local/bin/pkb-lift <job>/input.bin (--dll | --va=0x<root>) <profile switches> <advanced flags>
  [<diagnostic flags>] [--hints <job>/hints.jsonl] [--extern-map <job>/extern.map]
  -o <job>/out/clean.ll --report <job>/out/report.json --event-jsonl <job>/out/events.jsonl
  [--emit-def <job>/out/exports.def]          # DLL only
  [--emit-build=<job>/out/build [--emit-build-object-in-kit]]   # kit on and the lifter has --emit-build
```

The kit flags are engine-controlled. They come after the user's flags, like `-o` and `--report`.
`--emit-build-object-in-kit` is added only when the engine has clang-21, because the worker then compiles
`lifted.obj` into the kit. `healthcheck.lifter_kit_flags()` decides whether the lifter has the flags, by running
`pkb-lift --help-hidden` once per process and binary. `PKB_KIT_GENERATOR` overrides it: `engine` forces the
fallback generator, `lifter` assumes the flags exist, and `auto` (the default) asks the lifter. The job record
gets `kit_generator {name, version}`.

**Input checks** (`orchestrator/pe_probe.py` and `validate_against_pe`): `MZ` and `PE\0\0`, PE32+, machine AMD64,
at most 20 MB, the custom VA inside an executable section, `crt_boundary` inside the image, `deobf_section`
present. An x86 (PE32) file is rejected for lifting with `not_x64`; triage still runs.

**Worker** (`orchestrator/lift_worker.py`, the `lift-worker` container):

- Claims the oldest queued job with an `O_EXCL` claim file. `LIFT_CONCURRENCY` defaults to 1.
- Wraps every child in `prlimit --as=$LIFT_MEM_BYTES (6 GiB) --fsize=1 GiB --nofile=256 --core=0 -- timeout
  --signal=TERM --kill-after=15 <timeout_s>`. The child runs in its own session. Its environment is only
  `PATH`, `LANG=C.UTF-8`, `HOME=/tmp` and `PKB_LIFTER_SEMANTICS_OVERLAY`.
- Copies stdout and stderr into `lift.log` with a 16 MB cap, and keeps the `LIFT_REPORT` line, which is parsed
  into counters.
- Tails `events.jsonl` and writes `progress {phase, round, last_seq}` into `job.json`. The web relays this as SSE
  `lift-progress`.
- Cancel: `DELETE /jobs/<id>` touches a cancel file, and the worker kills the process group.

**Result mapping:**

| Outcome | State |
|---|---|
| exit 0, `run_done.payload.status == "success"` and `clean.ll` exists | `completed` |
| exit 124 | `failed`, code `timeout` |
| exit 137 | `failed`, code `killed` (memory limit or cancel) |
| exit 0 without a success `run_done` | `failed`, code `no_run_done` |
| exit 1 | `failed`, code `lift_error`, reason from `run_done.payload.reason` (no stack text) |
| any other exit | `failed`, code `exit_<n>` |
| cancel | `cancelled` |

**Post steps** after a successful lift, each with its own 600 s limit, in this order. The clang line is always
`clang-21 -Wno-override-module -target x86_64-pc-windows-msvc -O3 -fno-stack-protector -mno-stack-arg-probe
-mllvm -trap-unreachable -c clean.ll -o <obj>` (`CLANG_OBJ_ARGV = ["clang-21", *harness_kit.COMPILE_IR]`).

When the lifter wrote the kit (`--emit-build`; `lift_worker.finish_lifter_kit`):

1. `opt-21` when `opt_ll` is set.
2. clang-21 writes `out/build/lifted.obj` when the engine has clang-21. That is where `build.json`
   `inputs.object` points. `out/lifted.obj` is a hard link to it (a copy when linking fails), for the
   artifact route, as before. If the compile fails although `--emit-build-object-in-kit` was passed, the
   kit warning `lifted.obj not produced: run build.ps1 -CompileIr` is added. For a DLL, `out/exports.def` is
   copied to `out/build/exports.def`, because `link_dll` reads `/DEF:exports.def` from the kit folder.
3. `harness_kit.finish_lifter_kit()` fills only the engine-owned fields of `build.json`: `checks`,
   `tool.lifter`, `tool.lifter_commit` and appended `warnings`. The key order is kept.
4. `harness_kit.zip_lifter_kit()` writes the zip (WD.5).
5. The job's `harness` summary is read from `build.json` (`harness_kit.kit_summary`).
6. zstd of `clean.ll` and `opt.ll`.

If the lifter wrote no `build.json`, the job gets the warning `harness kit not produced: the lifter wrote no
build.json`. A failure inside the lifter's own kit writer fails the lift itself, with exit 1 and
`failed to write the build kit`.

Fallback, when the lifter has no `--emit-build`, or with `PKB_KIT_GENERATOR=engine`:

1. `opt-21` as above.
2. clang-21 writes `out/lifted.obj` when `coff_obj` is set, or when `harness_kit` is set and the engine has
   clang-21.
3. `harness_kit.build_kit()` when `harness_kit` is set.
4. zstd.

In both paths a failed post step or a kit exception is a warning on a `completed` job, not a failure.

**Cache (D6, `orchestrator/lift_cache.py`).** Key: `sha256(input_sha | options_sha | sorted upload shas |
lifter binary sha256 | LLVM version | kit generator)`. The kit generator is `pkb-lift/1` with `--emit-build`, else
`peekaboo-web-kit/<GENERATOR_VERSION>` (now 2). Adding it changed every key, so entries made before
2026-12-01 are never hit again; they expire with the TTL. Only completed lifts are stored, under `WORK_DIR/lift-cache/<key>`, for
`LIFT_CACHE_TTL_H` (168 h). The stored fields are `root`, `pe`, `lift_report`, `warnings`, `exit_code`, `argv`,
`log_truncated` and `harness`. A hit gives a new job record with `cached: true`.

**Cleanup:** finished job directories are removed after `WORK_TTL_H` (24 h).

### WD.4 Engine API, artifacts and the web side

Engine (`orchestrator/main.py`). Every route except `/health` needs `Authorization: Bearer <token>` (at least 32
bytes, `hmac.compare_digest`; 503 when the token is not configured).

| Route | Use |
|---|---|
| `POST /jobs` | multipart `binary`, `options` (JSON), optional `hints`, `extern_map`; header `X-User-Role`. Returns 202 `{job_id}` (UUIDv4). |
| `GET /jobs/<id>` | `job.json`: state, root, progress, counters, warnings, error, `harness` summary. |
| `GET /jobs/<id>/events?after=<seq>` | Up to 500 event lines, paths redacted. |
| `GET /jobs/<id>/artifacts/<name>` | One artifact from the allowlist below. |
| `DELETE /jobs/<id>` | Cancels a queued or running job; removes a finished one. |
| `GET /health` | Liveness, lifter version, `coff` (clang-21 present), `emit_build` (the lifter writes the kit). |

Artifact allowlist (engine `jobs.ARTIFACTS`, web `my-app/lib/lift/artifacts.js`):

| Name | Path in the job | Web type, cap | When |
|---|---|---|---|
| `clean.ll.zst` | `out/clean.ll.zst` | application/zstd, 512 MB | always |
| `opt.ll.zst` | `out/opt.ll.zst` | application/zstd, 512 MB | `opt_ll` |
| `lifted.obj` | `out/lifted.obj` | octet-stream, 256 MB | `coff_obj`, or kit with clang |
| `report.json` | `out/report.json` | application/json, 64 MB | always |
| `exports.def` | `out/exports.def` | text/plain, 4 MB | DLL |
| `lift.log` | `lift.log` | text/plain, 17 MB | always |
| `build.json` | `out/build/build.json` | application/json, 16 MB | kit |
| `harness-kit.zip` | `out/harness-kit.zip` | application/zip, 256 MB | kit |

Web (`my-app/lib/jobs/lift.js` and routes under `app/api/jobs/[id]/`):

- Upload size: `POST /api/jobs` takes a binary of at most 20 MB, plus hints and an extern map.
  `next.config.mjs` sets `experimental.proxyClientMaxBodySize: "26mb"`. Without it, `proxy.js` cut every body
  at Next's default of 10 MB, and the route failed with `Failed to parse body as FormData`, so no job was
  created (fixed 2026-12-01).
  - The route returns 413 `FILE_TOO_LARGE` when `Content-Length` is over 26 MB.
  - New Analysis rejects a file over 20 MB as soon as it is chosen.
- Quotas: at most 2 lifts in flight and 20 per day per user; admins are exempt. The quota is reserved atomically.
- A server-side poller per job, with backoff from 2 s to 15 s. On completion it streams each artifact into GridFS
  (`lift/<jobId>/<name>`) with a sha256 check.
- `clean.ll` is decompressed into GridFS and indexed by function byte offset (collection `lift_ir_index`).
- Owner-only routes: `lift` (status, DELETE cancel), `lift/events`, `lift/report`, `lift/log` (first and last
  2,000 lines), `lift/build` (`build.json`), `artifacts/[name]` (RFC 5987 file name), `ir` (index, or a slice of at
  most 5,000 lines). `app/api/lift/health` is the engine health check.

Containers (`docker-compose.yml`):

- `analysis-engine` and `lift-worker` both use image `pe-pipeline:0.5`.
- The image build has `WITH_COFF=${WITH_COFF:-1}`, so clang-21 is installed, and `llvm-21` for `opt-21` and
  `llvm-objdump-21`.
- `lift-worker`: `network_mode: none`, uid 10001, read-only root, `cap_drop: ALL`, `mem_limit: 8g`, 2 CPUs,
  `pids_limit: 128`, `LIFT_TIMEOUT_S: "600"`, shared volume `lift-work` at `/work`.
- The build sections need `network: host`: Docker bridge DNS is broken on this host.

### WD.5 The harness kit: what it is

After each completed lift with `outputs.harness_kit`, the engine writes a kit that turns the lift into something
an analyst can run on Windows x64:

- the whole program, through the lifted `main`;
- any single lifted function, with typed arguments;
- for a DLL, any export, and a differential call against the original DLL.

There are two generators. They give the same facts, steps, harnesses, warnings and harness sources; this was
checked on four fixtures (WD.10).

- **The lifter** (`pkb-lift --emit-build=<job>/out/build`, `lib/Tools/BuildKit.cpp`; `build.json` `generator`
  is `{"name": "pkb-lift", "version": 1}`). This is the default with the current bundle. The engine does not
  change the facts, steps, harnesses or sources (WD.3 post steps). It does three things:
  - compiles `lifted.obj` into the kit;
  - fills `checks`, `tool` and extra `warnings`;
  - writes the zip.
- **The fallback** `FYP_initial_analyzer/orchestrator/harness_kit.py` (`build_kit(out, input_path, record,
  clang=None, run=None)`; generator `peekaboo-web-kit`, version 2 since the `_onexit` fix). It is used for a
  lifter without `--emit-build`. Its inputs are only the lift's outputs and the image:

| Input | What is read |
|---|---|
| `clean.ll` (streamed) | `define` lines whose attribute groups contain `"pkb.public_entry"`, their calling convention, return and parameter types, `"pkb.address_taken"`, and `!llvm.linker.options`. |
| `report.json` | Per-function caution flags. |
| `exports.def` | Export name, target, ordinal, `NONAME`, `DATA`, forwarders. |
| `input.bin` (pefile) | Imports and delay imports, subsystem, DLL characteristics, relocations, entry point. |

Output, in `out/build/` (both generators write the same file set):

| File | When |
|---|---|
| `build.json` | always |
| `build.ps1`, `build.sh`, `README.txt` | always |
| `harness_main.c` | executable with an entry kind of main, wmain, winmain or wwinmain |
| `harness_funcs.c` | at least one callable public function |
| `harness_dll.c` | DLL |
| `msvcrt_legacy.def` | `msvcrt_legacy` profile |
| `lifted.obj` | when the worker produced it |
| `exports.def` | DLL (the worker copies it in for the lifter's kit) |

`msvcrt_legacy.def` leaves out `_HUGE`, `_onexit`, `_vsprintf_s_l`, `atexit` and `sprintf_s`. The start-up code
in VS 2022 `msvcrt.lib` defines these names itself, so importing them too fails the link. Both generators drop
them: the lifter with `kStartupDefinedNames`, the fallback with `harness_kit.STARTUP_DEFINED_NAMES`. The link
still prints a harmless `LNK4217 locally defined symbol imported: _onexit` warning.

**Zip layout of the lifter's kit** (`harness_kit.zip_lifter_kit`). Every regular file of `out/build` goes under
`kit/`. The `../<file>` inputs of `build.json` go at the zip root next to `kit/`, which keeps those relative
paths valid:

- `clean.ll`, when it is 128 MB or less (`MAX_LL_IN_KIT`);
- `report.json`;
- for a DLL, `exports.def`.

A larger `clean.ll` is left out. The worker then adds a `build.json` warning and a `NOTE:` line in
`README.txt`: download `clean.ll.zst`, decompress it and put `clean.ll` next to the kit folder. `inputs.image`
(`../../input.bin`) is never shipped. The fallback kit keeps its old layout: everything under `kit/`, including
`clean.ll`, and its `inputs.ll` is `clean.ll`. Its zip also carries the engine's compile-check objects
(`harness_*.obj`).

Zip members have fixed dates, and symlinks are skipped. The engine's compile check for the lifter's kit writes
its objects to `out/.kit-check/`, which is deleted afterwards, so the kit stays as the lifter wrote it.

The job record gets a `harness` summary: `crt_profile`, `entry_kind`, `entry_symbol`, `functions`, `harnesses`,
the warning count and, for the lifter's kit, `generator`.

### WD.6 Rules: CRT profile, entry kind, callable functions

**CRT profile** (`classify_crt`, from the imported DLL names, first match wins):

| Profile | Imported DLL | Link libraries | Library paths |
|---|---|---|---|
| `v100` | `msvcr100.dll` or `msvcp100.dll` | msvcrt, msvcprt, oldnames, kernel32, user32, gdi32, comctl32, advapi32, ws2_32, shlwapi, shell32, ole32 | `${VC10_LIB}`, `${SDK71_LIB}`, `${PKB_LIBS}` |
| `unsupported:<dll>` | `msvcr`/`msvcp` 70, 71, 80, 90, 110, 120 | none: compile steps only, no link step | — |
| `ucrt` | `vcruntime140*`, `ucrtbase*`, `api-ms-win-crt-*`, `msvcp140*` | ucrt, vcruntime, msvcrt, legacy_stdio_definitions, msvcprt, oldnames, kernel32, user32, gdi32, comctl32, advapi32, bcrypt, crypt32, ws2_32, shlwapi, shell32, ole32 | `${MSVC_LIB}`, `${UCRT_LIB}`, `${UM_LIB}` |
| `msvcrt_legacy` | `msvcrt.dll` (mingw) | the ucrt list plus `msvcrt_legacy.lib`, made by `llvm-dlltool` from the names the image imports | as ucrt |
| `static` | no CRT DLL (`/MT`) | the ucrt list | as ucrt |

Every other imported DLL adds `<stem>.lib`. Skipped: CRT DLLs, `api-ms-win-*` and `ext-ms-*`, and a stem that
does not match `^[A-Za-z0-9][A-Za-z0-9_.-]{0,63}$` (dropped with a warning). `libcrypto-3-x64.dll` and
`libssl-3-x64.dll` add their OpenSSL import libraries and `${OSSL_LIB}`.

**Entry kind** (`classify_entry`):

| Kind | When | Harness |
|---|---|---|
| `dll` | the image is a DLL | `harness_dll.exe` plus `lifted.dll` |
| `none` | `all_functions` lift, or no root VA | function harness only |
| `entry` | root strategy `pe_entry` | `lifted_entry.exe` linked with `/ENTRY:<root>`, no C harness. Experimental. |
| `wwinmain` | subsystem 2 and imports `_get_wide_winmain_command_line` or `_wcmdln` | `wWinMain` driver |
| `winmain` | subsystem 2 | `WinMain` driver |
| `wmain` | imports `_configure_wide_argv`, `__p___wargv`, `__wgetmainargs` or `_initialize_wide_environment` | `wmain` driver |
| `main` | otherwise | `main` driver. A root chosen by VA is assumed to be `main(argc, argv, envp)`, with a warning. |

**Which functions the harness can call** (`read_ir_facts`): a `define` with `"pkb.public_entry"`, not
`internal`/`private`, named `sub_<hex>_native` (the `\01` prefix of vectorcall names is removed). Supported:

- Calling convention: `win64cc`, `x86_vectorcallcc` or the default C convention.
- Return: `void`, `i1`, `i8`, `i16`, `i32`, `i64`, `ptr` (as i64), `double`, `float`, 128-bit vectors (`v128`) and
  256-bit vectors (`v256`).
- Parameters: slot codes `i` (any `iN` or `ptr`), `d` (`double`), `f` (`float`), `v` (128-bit vector), `w` (256-bit
  vector). Up to 96 slots of 64 bits.
- Variadic functions: the fixed parameters plus up to 8 extra i64 arguments.

Anything else is left out and listed in `build.json` with a warning. Each function carries notes from the report:
`return-by-vote`, `non-standard-regs`, the `state_fallback` entries, `raw-image-constants` and `variadic`. The
harness prints them as `caution=`.

### WD.7 The harnesses and how to call them

**`harness_main.c`**: a driver that calls the lifted root. A `__vectorcall` root is declared with
`__asm__("\01sub_<va>_native")`, which keeps the name undecorated.

| Kind | Driver |
|---|---|
| `main` | `int main(int argc, char **argv, char **envp)` calls `sub_<va>_native(argc, argv, envp)` |
| `wmain` | `int wmain(int, unsigned short **, unsigned short **)` |
| `winmain` | `int __stdcall WinMain(void *inst, void *prev, char *cmd, int show)`; the lifted root returns `long long` |
| `wwinmain` | `wWinMain` with `unsigned short *cmd` |

Warnings are raised when the lifted main has more than 3 parameters or the lifted WinMain has more than 4.

**`harness_funcs.c`**: every callable public function, in VA order.

```
harness_funcs.exe --list
harness_funcs.exe <sub_<va>_native | 0x<va>> <token> ...
```

`--list` prints `name va=0x… params=N (types) ret=… [variadic] [notes=…]`.

**`harness_dll.c`**: loads the DLL at run time (`LoadLibraryA` and `GetProcAddress`).

```
harness_dll.exe <dll> --list
harness_dll.exe <dll> <export | #ordinal> <token> ...
harness_dll.exe --diff <original.dll> <lifted.dll> <export | #ordinal> <token> ...
```

- A `NONAME` export is found by ordinal.
- Forwarders, `DATA` exports and exports with no typed target are listed as "not callable here".
- Export names reach C only as octal-escaped string literals (`c_string`).
- `--diff` calls the lifted DLL, then the original DLL with the same tokens and fresh buffers. It prints both
  results, any buffer difference (`diff=bufN offset=K`) and `verdict=same|different`.

**Argument tokens**: one token per parameter.

| Token | Meaning | Fits slot |
|---|---|---|
| `i8:` `i16:` `i32:` `i64:` | signed, sign-extended to 64 bits; decimal or `0x` hex | i |
| `u8:` `u16:` `u32:` `u64:` | unsigned, zero-extended | i |
| `f64:` | a double (also a double passed in a stack slot) | d, i |
| `f32:` | a float in the low 32 bits | f, d, i |
| `bits:0x…` | the raw 64-bit slot, up to 16 hex digits | any |
| `v128:0x<32 hex>` | a 128-bit vector, high lane first | v |
| `null` | a null pointer | i |
| `buf:<n>[:<fill>]` | pointer to a fresh heap buffer of n bytes (1 MiB max, 8 buffers max), filled with a byte; dumped after the call | i |
| `strhex:<hex>` | pointer to these bytes plus a NUL | i |
| `wstrhex:<hex>` | pointer to these bytes plus a 16-bit NUL (UTF-16LE) | i |

An integer token in a floating-point slot gives the note `arg<N> integer bits placed in a floating-point slot`.
A 256-bit (`w`) slot only takes `bits:`, which sets the low 64 bits; the rest is zero.

**Output**: every line starts with `PKB_HARNESS`.

- `fn=… va=… args=N` or `export=… symbol=… args=N`, and `caution=…`.
- Result: `ret=void`, `ret.i64=… ret.hex=… ret.i32=…`, `ret.f64=… ret.hex=…`, `ret.f32=… ret.hex=…`, or
  `ret.lane<i>=0x…` plus `ret.lane0.f64=…`.
- `buf<i>.arg=… bytes=… hex=…` for each buffer.
- `status=ok`, or `status=fault code=0x… address=0x…`.
- Errors: `error=bad-argument`, `error=argument-count` (with the expected prototype), `error=unknown-function`,
  `error=unknown-export`, `error=no-export`.

**Exit codes**: 0 OK (and `verdict=same`), 2 usage or argument error, 3 fault, 4 `verdict=different`.

**Faults** are caught by a vectored exception handler (`AddVectoredExceptionHandler`). It handles
`0xC0000005` access violation, `0xC000001D` illegal instruction, `0xC0000096` privileged instruction,
`0xC0000094` integer divide by zero, `0xC00000FD` stack overflow, `0xC0000006` in-page error and `0x80000002`
misalignment. It prints the status and the buffers, then calls `TerminateProcess(…, 3)`. Frame-based `__try`
does not work: on real Windows the dispatcher cannot unwind out of lifted frames.

### WD.8 Build steps, scripts and placeholders

`build.json` (`schema: "pkb-lift-build"`, `schema_version: 1`) holds `generator`, `facts`, `profile`,
`harnesses` (id, file, exe, kind, default, experimental), `steps.linux` and `steps.windows`,
`diagnostic_link_args`, `checks` (engine compile results), `warnings`, `kit.files` and `sources`.

Steps (each `{id, group, argv, note, optional}`):

| id | group | What |
|---|---|---|
| `compile_ir` | obj | `clang <COMPILE_IR> -c clean.ll -o lifted.obj`. Optional when the kit already has `lifted.obj`. |
| `import_lib` | obj | mingw only: `llvm-dlltool -m i386:x86-64 -D msvcrt.dll -d msvcrt_legacy.def -l msvcrt_legacy.lib` |
| `compile_main`, `link_main` | main | `harness_main.obj` plus `lifted.obj` to `lifted_main.exe` |
| `link_entry` | main | `lifted.obj` to `lifted_entry.exe` with `/ENTRY:<root>` |
| `link_dll` | dll | `lifted.obj` to `lifted.dll` with `/DLL /DEF:exports.def` and `/ENTRY:<DllMain>` or `/NOENTRY` |
| `compile_dll_host`, `link_dll_host` | dll | `harness_dll.exe` (not linked against the DLL) |
| `compile_funcs`, `link_funcs` | funcs | `harness_funcs.obj` plus `lifted.obj` to `harness_funcs.exe` |

- Harness C is compiled with `clang -target x86_64-pc-windows-msvc -O0 -c`.
- Every link starts `lld-link /nologo /OUT:<exe> /MAP:<exe>.map /SUBSYSTEM:<CONSOLE|WINDOWS> /MACHINE:X64
  /NODEFAULTLIB:libcmt.lib`, then the `/LIBPATH`s and libraries of the profile.
- Tools are `clang-21`, `lld-link-21`, `llvm-dlltool-21` on Linux, and `clang.exe`, `lld-link.exe`,
  `llvm-dlltool.exe` on Windows.
- Diagnostic link arguments, never used by default: `fixed_base` (`/DYNAMICBASE:NO /BASE:0x140000000 /FIXED`) and
  `force_unresolved` (`/FORCE:UNRESOLVED`).
- No string from the sample appears on any command line. A test checks this.

**Placeholders** in `steps`, filled by the scripts:

| Placeholder | `build.ps1` value | `build.sh` value |
|---|---|---|
| `${MSVC_LIB}` | `lib\x64` of the newest `Microsoft Visual Studio\2022\*\VC\Tools\MSVC\*` (x86 or x64 Program Files) | `$PKB_WINSDK/msvc/lib/x64` |
| `${UCRT_LIB}`, `${UM_LIB}` | newest `Windows Kits\10\Lib\*` with `ucrt\x64\ucrt.lib` | `$PKB_WINSDK/sdk/ucrt/x64`, `$PKB_WINSDK/sdk/um/x64` |
| `${VC10_LIB}` | `C:\Program Files (x86)\Microsoft Visual Studio 10.0\VC\lib\amd64` | `$PKB_WINSDK/vc10/amd64` |
| `${SDK71_LIB}` | `C:\Program Files\Microsoft SDKs\Windows\v7.1\Lib\x64` | `$PKB_WINSDK/sdk71/x64` |
| `${PKB_LIBS}` | `$env:PKB_LIBS`, default `C:\pkb_test\libs` | `$PKB_WINSDK/pkb_libs` |
| `${OSSL_LIB}` | `$env:PKB_OSSL_LIB`, default `C:\pkb_test\ossl3\libs` | `$PKB_WINSDK/ossl3/libs` |

**`build.ps1`** (Windows):

```
powershell -NoProfile -ExecutionPolicy Bypass -File build.ps1 [-Harness main|funcs|dll|entry|all] [-CompileIr]
           [-Compare <original.exe> [-RunArgs a,b]] [-FixedBase] [-ForceUnresolved]
```

- LLVM comes from `$env:PKB_LLVM_BIN`, default `C:\Program Files\LLVM\bin`.
- It prints `BUILD=OK` at the end, or throws `<step> failed (exit N)`.
- `-Compare` runs the original and `lifted_main.exe` with the same arguments, compares output and exit code, and
  prints `COMPARE=MATCH exit=N` or `COMPARE=DIFF …` (exit 1).

**`build.sh`** (Linux cross-build):

```
PKB_WINSDK=~/winsdk ./build.sh [main|funcs|dll|entry|all] [--compile-ir] [--fixed-base] [--force-unresolved] [--smoke]
```

- `PKB_WINSDK` is a copy of the Windows import libraries, for example made with `xwin splat`.
- The script links lowercased copies of the libraries, because lld-link looks names up case-sensitively.

**Engine compile check**: with clang-21, the worker compiles each harness source and records `checks`
(`"compiled"` or `"failed (exit N)"`, plus the warning `<file> did not compile on the engine`).

### WD.9 Web: the Harness tab

- **Data.** `GET /api/jobs/[id]/lift/build` (owner only, `readLiftBuild`) returns `build.json`. The public lift view
  carries the `harness` summary.
- **Tab** (`my-app/app/dashboard/jobs/[id]/_components/harness-tab.js`; helpers in `my-app/lib/lift/harness.js`).
  The tab badge is the CRT profile. It has four steps:
  1. Choose the harness: main (default for an executable), function, DLL or entry.
  2. Pick the function or export and edit the arguments.
     - Only kinds that fit the slot are offered (`kindsForSlot`). Defaults: i32 0, f64 0, f32 0, `bits:0x0` for
       vectors.
     - Every value is validated (`validateArg`).
     - Edge values come from a menu: 0, 1, -1, 0x7fffffff, 0x80000000, 0xffffffff, 0x7fffffffffffffff,
       0x8000000000000000.
     - Text is hex-encoded in the browser (`strhex:`/`wstrhex:`, at most 4,096 characters).
     - Program arguments for the main harness must match `^[A-Za-z0-9_.,:=+\-/\\@]{1,256}$`.
     - A symbol that is not `sub_<hex>_native`, or an export that fails `^[A-Za-z_][A-Za-z0-9_@?$.]{0,254}$`,
       falls back to `--list`. An ordinal is quoted (`'#7'`).
  3. Build lines for Windows (`Expand-Archive`, then `build.ps1 -Harness <id>`) or Linux (`unzip`, then
     `PKB_WINSDK=… ./build.sh <id>`). The exact steps and placeholders are behind a disclosure.
  4. The run line, the compare or `--diff` line, and a guide to the output.
- **Also on the tab:**
  - the facts panel, with the CRT evidence capped at 2 entries plus "+N more" and a Generator row (`pkb-lift
    v1` or `peekaboo-web-kit v2`, with the lifter commit);
  - the kit file list: `kit.files`, plus `exports.def` for a DLL. A line says which files sit beside `kit/`
    (the `../` inputs; `clean.ll` is left out of that line when its size warning is present);
  - the engine compile check, the warnings, the `harness_main.c` source, and the download.

  The tab reads `build.json` only, so it does not depend on the generator name.
- **Safety.** A fixed banner says to run only inside an isolated Windows x64 VM. The web never runs a harness.
- **Entry points into the tab.** "Call in the harness →" in the Lift Details pane (preselects the function),
  "Build and run the lifted code →" on Overview, notes in the Artifacts tab, and a "Harness kit" checkbox
  (default on) in New analysis.

### WD.10 Verification

- **Engine pytest: 151 pass** (130 before section 14, plus 21 new). `tests/test_harness_kit.py` covers:
  - the CRT rule table, extra libraries, and entry kinds;
  - IR parsing, including vectorcall and quoted names, and `c_string`;
  - the ucrt, v100 and DLL kits;
  - no sample string on a command line;
  - the `pe_entry` kit;
  - compile checks, with lifted symbols resolved by `llvm-nm-21`;
  - the undecorated vectorcall symbol;
  - section 14:
    - the fallback `msvcrt_legacy.def` leaves out the start-up names;
    - the lifter kit keeps everything except the engine-owned fields (same key order, same sources);
    - the zip layout, with symlinks skipped and a DLL's `exports.def` beside `kit/`;
    - a large `clean.ll` stays out of the zip;
    - a missing or foreign `build.json` is rejected;
    - the compile check leaves no objects in the kit.

  `tests/test_lift_args.py` checks that the two kit flags appear only with the kit and only after the user's
  flags, and that the schema never accepts them. `tests/test_engine_api.py` covers several cases:
  - the `--help-hidden` probe and `PKB_KIT_GENERATOR`;
  - `/health` `emit_build`;
  - the kit generator in the cache key;
  - a full worker run with a fake lifter that writes a kit, and the `lifted.obj` artifact as a hard link to the kit's copy.

  Fixtures are in `tests/fixtures/harness/`:
  - `stack_args.exe`, `noreturn_v100.exe` and `dll_exports.dll`, with their `.ll`, `.report.json` and `.def`;
  - `edge_variadic_mingw.exe`, a mingw image;
  - `stack_args.emit_build/`, an untouched kit from the 4ea3150 lifter.
- **Web `node --test`: 52 pass.** `my-app/tests/harness.test.mjs` covers tokens, validation, run and build lines,
  and the allowlist. eslint is clean on `harness-tab.js`.
- **Lifter kit against fallback kit (4ea3150 bundle, run through `lift_worker.run_job` locally).** Fixtures:
  `stack_args`, `noreturn_v100`, `dll_exports` and `edge_variadic_mingw`.
  - `facts`, `steps` (except the `compile_ir` input `../clean.ll` against `clean.ll`), `harnesses`, `warnings`,
    `profile` and `msvcrt_legacy.def` are identical.
  - `harness_main.c` is byte-identical.
  - `harness_funcs.c` and `harness_dll.c` differ only in the first comment line (WD.11 item 8).
  - `kit.files` differs as WD.11 item 9 describes.
- **On `ssh windows-vm`, 4ea3150 bundle, lifter kits (2026-12-01).**
  - `build.ps1 -Harness all` gives `BUILD=OK` for `stack_args` (ucrt), `noreturn_v100` (v100), `dll_exports`
    (static, DLL) and `edge_variadic_mingw` (`msvcrt_legacy`). This is the first mingw kit verified on the VM.
    It links with only the `LNK4217 _onexit` warning.
  - `-Compare` gives `COMPARE=MATCH exit=0` for the three executables.
  - `harness_dll.exe --diff … Sum3 i32:1 i32:2 i32:3` gives `verdict=same` (both sides `ret.i64=35`).
  - The fallback kit of the mingw image also gives `BUILD=OK` and `COMPARE=MATCH`, so the `_onexit` fix works
    there too.
- **Docker end to end, 4ea3150 bundle**, job `f69eaffc-2a82-448b-b3fd-d5582d50a706` (`stack_args`, VA
  `0x140001010`, through the web API).
  - The images were rebuilt; the canary smoke lift passed. Inside the image, `lifter_kit_flags()` is
    `{emit_build: true, emit_build_object: true}`.
  - The lift completed with `harness.generator = pkb-lift`, and the `build.json` `tool` and `checks` were
    filled.
  - The downloaded zip had `kit/` with `lifted.obj`, and `clean.ll` and `report.json` beside it. On the VM it
    gave `BUILD=OK` and `COMPARE=MATCH`.
  - The Harness tab screenshot (`.lift-test/ui/harness-shot42.mjs <outdir> <job>`) shows the Generator row and
    the "Beside kit/" line, with no console errors.
  - DLL job `c0f89206-c511-4568-bdad-e23d20fa44ad` (`dll_exports.dll`, default options), after the
    `lifted.obj` artifact fix. It produced 7 artifacts, including `lifted.obj` and `exports.def`. The zip had
    `kit/exports.def` and `exports.def` beside `kit/`. On the VM it gave `BUILD=OK`, and `--diff Sum3` gave
    `verdict=same`.
- **On `ssh windows-vm`** (wip36 bundle), kits of `edge_stack_args_v143_O2MD.exe` (ucrt),
  `edge_noreturn_v100_O2MD.exe` (v100) and `edge_dll_exports.dll`:
  - `build.ps1 -Harness all -CompileIr` gives `BUILD=OK` for all three.
  - `-Compare` gives `COMPARE=MATCH` for both executables.
  - `six(i32:2 i64:1000000000000 f64:2.5 i32:-2 f32:0.75 i64:7)` gives `ret.i64=1000000000107`.
  - `twelve` gives `ret.lane0.f64=400`.
  - The DLL `--diff Sum3` gives `verdict=same`.
  - A null function-pointer argument gives `status=fault code=0xc0000005`, exit 3.
- **Docker end to end, wip36 bundle**, job `d55d42e4-c91b-4416-a20f-b449f9ae1ea7`: 6 artifacts. The downloaded kit gave
  `BUILD=OK` and `COMPARE=MATCH` on the VM.
- **Lifter crash test** through the web: canary, xcpt4 and SynapseStudio completed, x86 was rejected, and dhtest
  timed out at 600 s. There were no crashes.

Not verified:

- `entry`, `wmain`, `winmain`, `wwinmain` and `unsupported` kits were checked by unit tests only, never on the
  VM. `static` was covered on the VM only through the DLL fixture.
- `build.sh` was not run end to end on Linux.
- With the 4ea3150 bundle, the fault test and the `six`/`twelve` function calls were not repeated on the VM.
  The harness sources are unchanged, so they are expected to behave as before.

### WD.11 Known problems and next steps

Section 14 (2026-12-01) is done. Items 1 to 4 and 7 are closed:

1. **Closed: mingw kits failed to link on `_onexit`.** Both generators now leave out the five names that the
   start-up code in `msvcrt.lib` defines. Verified on the VM (WD.10).
2. **Closed: switch to `--emit-build`.** The lifter writes the kit; the engine finishes and packages it (WD.3,
   WD.5). `build_kit()` stays as the fallback, chosen by the `--help-hidden` probe or `PKB_KIT_GENERATOR=engine`.
3. **Closed: cache key.** It now includes the kit generator (`pkb-lift/1` or `peekaboo-web-kit/2`).
4. **Closed: rebuild and retest.** Bundle `c039c9a1…`: Docker build, 151 engine tests and the VM kits pass
   (WD.10).
5. **Timeouts.** dhtest-class lifts exceed `LIFT_TIMEOUT_S=600`. Admins can set up to 1800 per job; raising the
   default is an open decision.
6. **Limits by design.**
   - Pointer arguments cannot point into the original image's data. The lifted object has its own copy, and some
     functions use hard-coded image addresses (`raw-image-constants`); `-FixedBase` exists for that case.
   - A `static` CRT image warns that lifted static CRT heap or stdio state is separate from the harness's CRT.
   - `unsupported:<dll>` profiles get compile steps only.
   - `entry` kits are experimental.
   - 256-bit arguments take only `bits:`.
7. **Closed: docs naming wip36.** `web_harness/PROGRESS.md` has an update section. Section 13 is kept as design
   history.

For the lifter's owner. These differences were found in the comparison and are not patched here:

8. **The kit's name is the input file's stem.** The lifter uses the stem of the input file in the `README.txt`
   title and the first comment line of `harness_funcs.c` and `harness_dll.c`. The engine stores every upload as
   `input.bin`, so the lifter's kits say "PEEK-A-BOO harness kit for input". The fallback used the uploaded file
   name. This is cosmetic. The download file name still carries the sample name. A fix would be an option that
   gives the lifter a display name.
9. **`kit.files` does not list everything in the kit.** The lifter's `build.json` `kit.files` does not list
   `exports.def` for a DLL lifted with `--emit-def`. The `link_dll` step still reads `/DEF:exports.def` from the
   kit folder, so the worker copies the file in and the web adds it to the list. The fallback listed
   `exports.def` and `clean.ll`.
10. **A kit-writer failure fails the whole lift.** If `--emit-build` fails inside the lifter (exit 1, `failed to
    write the build kit`), the lift fails even though `clean.ll` was already written. The fallback only added a
    warning. This has not been seen in practice.

Engine-side leftovers (small, optional):

11. The fallback zip still carries the engine's compile-check objects (`kit/harness_*.obj`). A test relies on
    `build/harness_funcs.obj`, so this was left as it is.
State at the end of this session (2026-12-01): images `pe-pipeline:0.5` (clang-21, bundle 4ea3150) and
`peekaboo-web` were rebuilt, and the stack is running (`docker compose up -d`). The volumes `lift-work` and
`mongodb-data` were kept. Stop it with `docker compose down`; add `--build` to `up` after code changes or a new
bundle.
Backups of every edited file are in `/home/kali/.claude/jobs/14cac65a/tmp/backup/`. They are deleted when the job
is deleted.
