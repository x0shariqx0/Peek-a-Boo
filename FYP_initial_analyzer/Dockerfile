# syntax=docker/dockerfile:1.7
# ─────────────────────────────────────────────────────────────
# PE Analysis Pipeline — Docker Image
# ─────────────────────────────────────────────────────────────
# Base:  Ubuntu 22.04 (jammy) — required by capa (GLIBC 2.35) and the DIE .deb.
#        pkb-lift needs GLIBC <= 2.34-compatible symbols and LLVM 21.
# Port:  3002
# Build: needs the staged lifter bundle as the "lifter" build context
#        (LIFTER_INTEGRATION_SPEC.md 4.3); docker compose passes it with
#        additional_contexts. By hand:
#          docker build --build-context lifter=../PKB-lifter -t pe-pipeline .
# Usage: the same image runs the API (default CMD) and the lift worker
#        (python3 -m orchestrator.lift_worker).
# ─────────────────────────────────────────────────────────────

FROM ubuntu:22.04

# Avoid interactive prompts during package installation
ENV DEBIAN_FRONTEND=noninteractive

# 1 to install clang-21 for the optional COFF .obj output
ARG WITH_COFF=0
# Pin LLVM 21 to an exact apt.llvm.org version (empty: newest 21.x). The
# bundle's LIFTER_VERSION records the version the lifter was built against.
ARG LLVM_PKG_VERSION=

# ── 1. System dependencies ──────────────────────────────────
RUN apt-get update && apt-get install -y --no-install-recommends \
        python3 \
        python3-pip \
        # ── tzdata (required by libicu66) ────────────────────
        tzdata \
        # ── General utilities ────────────────────────────────
        wget \
        unzip \
        ca-certificates \
        gnupg \
        util-linux \
        zstd \
        # ── pkb-lift runtime libraries (besides libLLVM) ─────
        libz3-4 \
        libffi8 \
        libedit2 \
        zlib1g \
        libzstd1 \
        libxml2 \
        libtinfo6 \
        libbsd0 \
        libicu70 \
    && rm -rf /var/lib/apt/lists/*

# ── 2. Python dependencies ──────────────────────────────────
WORKDIR /app
COPY requirements.txt .
RUN pip3 install --no-cache-dir -r requirements.txt

# ── 3. capa and Detect It Easy, fetched from their releases ─
#    Nothing is vendored in the repo. Each download is pinned to a version
#    and verified against a SHA-256; a mismatch fails the build. To upgrade,
#    change the version and hash (sha256sum the new asset).
ARG CAPA_VERSION=9.4.0
ARG CAPA_SHA256=07800a1d20a21eb18fc98716e2ae81b668e0c9a04defd588c8aa17ea3d3281e4
ARG DIE_VERSION=3.10
ARG DIE_SHA256=a2d2560ec494385c0fce9aa0e430fe70ad125b82c7421bb157f02adbcff967ff

# capa: PyInstaller one-file build (it unpacks itself into $TMPDIR at run time;
# see CAPA_TMPDIR in stages/stage_01_initial/runner.py).
RUN wget -q "https://github.com/mandiant/capa/releases/download/v${CAPA_VERSION}/capa-v${CAPA_VERSION}-linux.zip" -O /tmp/capa.zip \
    && echo "${CAPA_SHA256}  /tmp/capa.zip" | sha256sum -c - \
    && mkdir -p /app/tools \
    && unzip -q /tmp/capa.zip -d /app/tools \
    && chmod 0755 /app/tools/capa \
    && rm /tmp/capa.zip

# DIE: the Ubuntu 22.04 .deb. apt resolves its Qt libraries; /usr/bin/diec.
RUN wget -q "https://github.com/horsicq/DIE-engine/releases/download/${DIE_VERSION}/die_${DIE_VERSION}_Ubuntu_22.04_amd64.deb" -O /tmp/die.deb \
    && echo "${DIE_SHA256}  /tmp/die.deb" | sha256sum -c - \
    && apt-get update \
    && apt-get install -y --no-install-recommends /tmp/die.deb \
    && rm -rf /var/lib/apt/lists/* /tmp/die.deb

# ── 3b. Verify tools can load all shared libs ───────────────
RUN echo "=== Checking capa ===" \
    && (ldd /app/tools/capa 2>&1 | grep "not found" || true) \
    && echo "=== Checking diec ===" \
    && if ldd /usr/bin/diec | grep "not found"; then echo "diec: missing shared libraries" >&2; exit 1; fi \
    && echo "Shared library check complete."

# ── 4. LLVM 21 from apt.llvm.org (signed repo) ──────────────
#    libllvm21 for pkb-lift; llvm-21 for llvm-objdump-21 (findmain.py) and
#    opt-21 (optional opt.ll); clang-21 only with WITH_COFF=1.
RUN wget -qO- https://apt.llvm.org/llvm-snapshot.gpg.key \
      | gpg --dearmor -o /usr/share/keyrings/llvm.gpg \
    && echo "deb [signed-by=/usr/share/keyrings/llvm.gpg] http://apt.llvm.org/jammy/ llvm-toolchain-jammy-21 main" \
      > /etc/apt/sources.list.d/llvm21.list \
    && apt-get update \
    && V="${LLVM_PKG_VERSION:+=$LLVM_PKG_VERSION}" \
    && apt-get install -y --no-install-recommends "libllvm21$V" "llvm-21$V" \
    && if [ "$WITH_COFF" = "1" ]; then \
         apt-get install -y --no-install-recommends "clang-21$V"; \
       fi \
    && rm -rf /var/lib/apt/lists/*

# ── 5. The staged lifter bundle, verified ───────────────────
COPY --from=lifter / /opt/pkb/
RUN cd /opt/pkb && sha256sum -c --quiet SHA256SUMS \
    && install -m 0755 bin/pkb-lift /usr/local/bin/pkb-lift \
    && mkdir -p /usr/local/share/remill/21/semantics \
    && install -m 0644 share/semantics/*.bc /usr/local/share/remill/21/semantics/ \
    && install -m 0644 share/pkb_avx2_overlay.bc /opt/pkb/pkb_avx2_overlay.bc \
    && if ldd /usr/local/bin/pkb-lift | grep "not found"; then \
         echo "pkb-lift: missing shared libraries" >&2; exit 1; \
       fi \
    && dpkg-query -W -f='${Version}\n' libllvm21 > /opt/pkb/LLVM_INSTALLED
ENV PKB_LIFTER_SEMANTICS_OVERLAY=/opt/pkb/pkb_avx2_overlay.bc \
    PKB_FINDMAIN=/opt/pkb/tools/findmain.py

# ── 6. Build-time smoke lift of the bundled canary ──────────
#    Fails the build on a broken install (library, semantics or overlay).
RUN pkb-lift /opt/pkb/canary/canary.exe --va "$(cat /opt/pkb/canary/main_va)" \
      --deobfuscate --resolve-targets --refine-signatures --ipcp --resolve-exceptions \
      -o /tmp/canary.ll --report /tmp/canary.json > /tmp/canary.log 2>&1 \
    && grep -q '^define' /tmp/canary.ll \
    && ! grep -q 'semantics overlay: cannot read' /tmp/canary.log \
    && rm -f /tmp/canary.*

# ── 7. Application code and an unprivileged user ────────────
RUN useradd -u 10001 -r -M -d /tmp -s /usr/sbin/nologin pkb \
    && mkdir -p /work \
    && chown 10001:10001 /work
COPY config/   /app/config/
COPY stages/   /app/stages/
COPY orchestrator/ /app/orchestrator/

# ── 8. Runtime configuration ────────────────────────────────
ENV PORT=3002 \
    PYTHONUNBUFFERED=1 \
    PYTHONDONTWRITEBYTECODE=1 \
    HOME=/tmp \
    WORK_DIR=/work \
    ANALYSIS_CACHE_DIR=/work/cache
EXPOSE 3002
USER 10001
HEALTHCHECK --interval=30s --timeout=30s --start-period=10s --retries=3 \
    CMD ["python3", "-m", "orchestrator.healthcheck"]

# ── 9. Entry point ──────────────────────────────────────────
# /analyze is synchronous and capa may run up to 300 s: the worker timeout
# must exceed it, or gunicorn kills the worker mid-analysis.
CMD ["gunicorn", \
     "--bind", "0.0.0.0:3002", \
     "--workers", "2", \
     "--threads", "4", \
     "--timeout", "400", \
     "--chdir", "/app", \
     "orchestrator.main:app"]
