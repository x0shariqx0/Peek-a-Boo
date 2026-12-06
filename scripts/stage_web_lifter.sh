#!/usr/bin/env bash
# stage_web_lifter.sh: fill the PKB-lifter/ bundle for the engine image
# (LIFTER_INTEGRATION_SPEC.md section 4.3).
#
# usage: stage_web_lifter.sh <dest> --src <tools/pkb_lift> [--allow-dirty] [--force]
#                            [--findmain <findmain.py>] [--canary <canary.exe>]
#
# The script only reads the lifter tree. It never writes into it: every output
# goes to <dest>. The bundle is built in a staging directory next to <dest> and
# moved into place only when every step succeeded.
#
# Layout written to <dest>:
#   bin/pkb-lift
#   share/semantics/{amd64,amd64_avx,amd64_avx512,x86,x86_avx,x86_avx512}.bc
#   share/pkb_avx2_overlay.bc
#   tools/findmain.py
#   canary/canary.exe, canary/main_va
#   LIFTER_VERSION
#   SHA256SUMS
set -euo pipefail

die() { echo "stage_web_lifter: $*" >&2; exit 1; }

DEST=""
SRC="${PKB_LIFT_SRC:-}"
ALLOW_DIRTY=0
FORCE=0
FINDMAIN=""
CANARY=""

while [ $# -gt 0 ]; do
  case "$1" in
    --src) SRC="${2:?--src needs a path}"; shift 2 ;;
    --allow-dirty) ALLOW_DIRTY=1; shift ;;
    --force) FORCE=1; shift ;;
    --findmain) FINDMAIN="${2:?--findmain needs a path}"; shift 2 ;;
    --canary) CANARY="${2:?--canary needs a path}"; shift 2 ;;
    -h|--help) sed -n '2,20p' "$0"; exit 0 ;;
    -*) die "unknown option: $1" ;;
    *) [ -z "$DEST" ] || die "only one <dest> allowed"; DEST="$1"; shift ;;
  esac
done

[ -n "$DEST" ] || die "missing <dest>"
[ -n "$SRC" ] || die "missing --src <tools/pkb_lift> (or set PKB_LIFT_SRC)"
[ -d "$SRC" ] || die "lifter tree not found: $SRC"
SRC="$(cd "$SRC" && pwd)"
PROJECT_ROOT="$(cd "$SRC/../.." && pwd)"

BUILD="$SRC/build"
BIN="$BUILD/tools/pkb-lift/pkb-lift"
OVERLAY="$BUILD/tools/pkb-lift/pkb_avx2_overlay.bc"
SEM_DIR="$BUILD/third_party/remill/lib/Arch/X86/Runtime"
SEMANTICS=(amd64 amd64_avx amd64_avx512 x86 x86_avx x86_avx512)
FINDMAIN="${FINDMAIN:-$PROJECT_ROOT/tests/findmain.py}"
CANARY="${CANARY:-$PROJECT_ROOT/tests/regression/orig_01_abi_strings_crt.exe}"

[ -x "$BIN" ] || die "lifter binary not found: $BIN"
[ -f "$OVERLAY" ] || die "semantics overlay not found: $OVERLAY"
for s in "${SEMANTICS[@]}"; do
  [ -f "$SEM_DIR/$s.bc" ] || die "semantics file not found: $SEM_DIR/$s.bc"
done
[ -f "$FINDMAIN" ] || die "findmain.py not found: $FINDMAIN"
[ -f "$CANARY" ] || die "canary binary not found: $CANARY"
command -v llvm-objdump-21 >/dev/null || die "llvm-objdump-21 is needed to find the canary main"

# ── Work-tree state ─────────────────────────────────────────
COMMIT="unknown"
DIRTY="unknown"
if git -C "$SRC" rev-parse --git-dir >/dev/null 2>&1; then
  COMMIT="$(git -C "$SRC" rev-parse HEAD)"
  if [ -n "$(git -C "$SRC" status --porcelain)" ]; then
    DIRTY="yes"
    if [ "$ALLOW_DIRTY" -ne 1 ]; then
      git -C "$SRC" status --porcelain >&2
      die "work tree $SRC is dirty (use --allow-dirty to stage anyway)"
    fi
  else
    DIRTY="no"
  fi
elif [ "$ALLOW_DIRTY" -ne 1 ]; then
  die "$SRC is not a git work tree (use --allow-dirty to stage anyway)"
fi

# ── Destination checks ──────────────────────────────────────
# Entries the bundle owns. The legacy lone binary (pkb-lift) is replaced too.
OWNED=(bin share tools canary LIFTER_VERSION SHA256SUMS pkb-lift)
mkdir -p "$DEST"
DEST="$(cd "$DEST" && pwd)"
[ "$DEST" != "/" ] || die "refusing to stage into /"
case "$DEST" in "$SRC"|"$SRC"/*) die "refusing to stage into the lifter tree" ;; esac
if [ "$FORCE" -ne 1 ]; then
  for entry in "$DEST"/* "$DEST"/.[!.]*; do
    [ -e "$entry" ] || continue
    name="$(basename "$entry")"
    owned=0
    for o in "${OWNED[@]}"; do [ "$name" = "$o" ] && owned=1; done
    [ "$owned" -eq 1 ] || die "$DEST holds an unknown entry '$name' (use --force to keep going)"
  done
fi

STAGE="$(mktemp -d "$(dirname "$DEST")/.pkb-stage.XXXXXX")"
trap 'rm -rf "$STAGE"' EXIT

# ── Copy ────────────────────────────────────────────────────
install -D -m 0755 "$BIN" "$STAGE/bin/pkb-lift"
for s in "${SEMANTICS[@]}"; do
  install -D -m 0644 "$SEM_DIR/$s.bc" "$STAGE/share/semantics/$s.bc"
done
install -D -m 0644 "$OVERLAY" "$STAGE/share/pkb_avx2_overlay.bc"
install -D -m 0755 "$FINDMAIN" "$STAGE/tools/findmain.py"
install -D -m 0644 "$CANARY" "$STAGE/canary/canary.exe"

# ── Canary main VA ──────────────────────────────────────────
MAIN_VA="$(python3 "$STAGE/tools/findmain.py" "$STAGE/canary/canary.exe" \
  | tr ' ' '\n' | grep -E '^main=0x[0-9a-f]+$' | head -n1 | cut -d= -f2)"
[ -n "$MAIN_VA" ] || die "findmain.py found no main in the canary"
printf '%s\n' "$MAIN_VA" > "$STAGE/canary/main_va"

# ── Version record ──────────────────────────────────────────
BIN_SHA="$(sha256sum "$STAGE/bin/pkb-lift" | cut -d' ' -f1)"
LLVM_PKG="$(dpkg-query -W -f='${Version}' libllvm21 2>/dev/null || echo unknown)"
BUILD_DATE="$(date -u -r "$BIN" +%Y-%m-%dT%H:%M:%SZ)"
{
  echo "commit=$COMMIT"
  echo "dirty=$DIRTY"
  echo "build_date=$BUILD_DATE"
  echo "staged_date=$(date -u +%Y-%m-%dT%H:%M:%SZ)"
  echo "llvm_package=$LLVM_PKG"
  echo "llvm_lib=system"
  echo "binary_sha256=$BIN_SHA"
  echo "canary=$(basename "$CANARY")"
  echo "canary_main_va=$MAIN_VA"
} > "$STAGE/LIFTER_VERSION"

(cd "$STAGE" && find . -type f ! -name SHA256SUMS -printf '%P\n' | LC_ALL=C sort \
  | xargs -d '\n' sha256sum > SHA256SUMS)
(cd "$STAGE" && sha256sum -c --quiet SHA256SUMS)

# ── Swap into place ─────────────────────────────────────────
for o in "${OWNED[@]}"; do rm -rf "${DEST:?}/$o"; done
for entry in "$STAGE"/*; do mv "$entry" "$DEST/"; done

echo "staged $BIN_SHA (commit $COMMIT, dirty=$DIRTY) into $DEST"
