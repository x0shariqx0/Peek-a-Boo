# ─────────────────────────────────────────────────────────────
# PE Analysis Pipeline — Docker Image
# ─────────────────────────────────────────────────────────────
# Base:  Ubuntu 22.04 (jammy) — required by capa (GLIBC 2.35)
#        ICU 66 is pulled from focal archive for DIE.
# Port:  3002
# Usage: docker build -t pe-pipeline .
#        docker run -p 3002:3002 pe-pipeline
# ─────────────────────────────────────────────────────────────

FROM ubuntu:22.04

# Avoid interactive prompts during package installation
ENV DEBIAN_FRONTEND=noninteractive

# ── 1. System dependencies ──────────────────────────────────
RUN apt-get update && apt-get install -y --no-install-recommends \
        python3 \
        python3-pip \
        # ── tzdata (required by libicu66) ────────────────────
        tzdata \
        # ── Qt / X11 runtime libs for DIE CLI ────────────────
        libglib2.0-0 \
        libfontconfig1 \
        libfreetype6 \
        libxcb-xinerama0 \
        libxkbcommon0 \
        libdbus-1-3 \
        libxcb-icccm4 \
        libxcb-image0 \
        libxcb-keysyms1 \
        libxcb-randr0 \
        libxcb-render-util0 \
        libxcb-shape0 \
        libxcb-xfixes0 \
        libxcb1 \
        libgl1-mesa-glx \
        libsm6 \
        libxrender1 \
        libxi6 \
        libxext6 \
        libpcre2-16-0 \
        libdouble-conversion3 \
        # ── General utilities ────────────────────────────────
        wget \
        ca-certificates \
    && rm -rf /var/lib/apt/lists/*

# ── 1b. ICU 66 for DIE (diec was compiled against focal) ────
#    tzdata is already installed above, so dpkg won't complain.
RUN wget -q http://archive.ubuntu.com/ubuntu/pool/main/i/icu/libicu66_66.1-2ubuntu2.1_amd64.deb -O /tmp/libicu66.deb \
    && dpkg -i /tmp/libicu66.deb \
    && rm /tmp/libicu66.deb

# ── 2. Python dependencies ──────────────────────────────────
WORKDIR /app
COPY requirements.txt .
RUN pip3 install --no-cache-dir -r requirements.txt

# ── 3. Copy vendored tools ──────────────────────────────────
# capa binary
COPY Tools/capa /app/tools/capa
RUN chmod +x /app/tools/capa

# DIE portable (CLI + libraries + signature databases)
COPY Tools/die_linux_portable/ /app/tools/die_linux_portable/
RUN apt-get update && apt-get install -y dos2unix \
    && dos2unix /app/tools/die_linux_portable/diec.sh \
    && dos2unix /app/tools/die_linux_portable/base/diec \
    && chmod +x /app/tools/die_linux_portable/diec.sh \
    && chmod +x /app/tools/die_linux_portable/base/diec

# ── 3b. Verify tools can load all shared libs ───────────────
RUN echo "=== Checking capa ===" \
    && (ldd /app/tools/capa 2>&1 | grep "not found" || true) \
    && echo "=== Checking diec ===" \
    && export LD_LIBRARY_PATH="/app/tools/die_linux_portable/base:$LD_LIBRARY_PATH" \
    && (ldd /app/tools/die_linux_portable/base/diec 2>&1 | grep "not found" || true) \
    && echo "Shared library check complete."

# ── 4. Copy application code ────────────────────────────────
COPY config/   /app/config/
COPY stages/   /app/stages/
COPY orchestrator/ /app/orchestrator/

# ── 5. Runtime configuration ────────────────────────────────
ENV PORT=3002
ENV PYTHONUNBUFFERED=1
EXPOSE 3002

# ── 6. Entry point ──────────────────────────────────────────
CMD ["gunicorn", \
     "--bind", "0.0.0.0:3002", \
     "--workers", "2", \
     "--timeout", "600", \
     "--chdir", "/app", \
     "orchestrator.main:app"]
