"""
harness_kit.py — the harness kit for a finished lift (PLAN_WEB_HARNESS.md, web_harness/).

Two generators (LIFTER_INTEGRATION_SPEC.md section 14.3):

- The lifter (`pkb-lift --emit-build=<out>/build`, staged since 4ea3150). The
  engine only finishes and packages that kit: `finish_lifter_kit()` fills the
  engine-owned fields of build.json (checks, tool, warnings) and
  `zip_lifter_kit()` writes the zip with `clean.ll` and `report.json` beside
  `kit/`, where build.json's `../clean.ll` and `../report.json` point.
- The fallback, `build_kit()`, for a bundle whose lifter has no --emit-build.
  It builds the same kit from the lift's own outputs:

    clean.ll      the public entry points (`pkb.public_entry`) and their prototypes,
                  and `!llvm.linker.options`
    report.json   per-function caution flags (return by vote, state fallback, ...)
    exports.def   the export mapping of a DLL lift (from --emit-def)
    input.bin     import directory, subsystem, DLL characteristics, relocations

Output, in <out>/build/ and zipped into <out>/harness-kit.zip:

    build.json        schema "pkb-lift-build" version 1 (facts, profile, steps)
    harness_main.c    default harness: calls the lifted main (executable lifts)
    harness_funcs.c   calls any lifted public function with typed arguments
    harness_dll.c     loads the lifted DLL and calls its exports (DLL lifts)
    build.ps1         Windows build (toolchain discovery as tests/win_verify_obj.ps1)
    build.sh          Linux cross-build with clang-21 and lld-link-21
    README.txt        the same steps in prose

Safety: nothing here runs a harness. Every token that reaches a command line is
fixed text, a name the lifter made (`sub_<hex>_native`), or a DLL stem that
passed a strict pattern. Names from the sample (exports, imports) reach C only
as escaped string literals.
"""

import json
import re
import zipfile
from pathlib import Path
from typing import Any, Dict, Iterable, List, Optional, Tuple

import pefile

GENERATOR = "peekaboo-web-kit"
GENERATOR_VERSION = 2  # 2: msvcrt_legacy.def leaves out STARTUP_DEFINED_NAMES
LIFTER_GENERATOR = "pkb-lift"
LIFTER_GENERATOR_VERSION = 1  # build.json "generator" of pkb-lift --emit-build
BUILD_DIR = "build"
KIT_ZIP = "harness-kit.zip"
MAX_LL_IN_KIT = 128 * 1024 * 1024
MAX_EXPORT_NAME = 255
VARIADIC_EXTRA = 8

SYMBOL_RE = re.compile(r"^sub_[0-9a-f]{1,16}_native$")
DLL_STEM_RE = re.compile(r"^[A-Za-z0-9][A-Za-z0-9_.\-]{0,63}$")
DEF_NAME_RE = re.compile(r"^[A-Za-z_][A-Za-z0-9_]{0,254}$")

# ── Libraries per CRT profile (web_harness/05_build_steps.md 6.3) ──────────

UCRT_LIBS = [
    "ucrt.lib", "vcruntime.lib", "msvcrt.lib", "legacy_stdio_definitions.lib", "msvcprt.lib",
    "oldnames.lib", "kernel32.lib", "user32.lib", "gdi32.lib", "comctl32.lib", "advapi32.lib",
    "bcrypt.lib", "crypt32.lib", "ws2_32.lib", "shlwapi.lib", "shell32.lib", "ole32.lib",
]
V100_LIBS = [
    "msvcrt.lib", "msvcprt.lib", "oldnames.lib", "kernel32.lib", "user32.lib", "gdi32.lib",
    "comctl32.lib", "advapi32.lib", "ws2_32.lib", "shlwapi.lib", "shell32.lib", "ole32.lib",
]
UCRT_PATHS = ["${MSVC_LIB}", "${UCRT_LIB}", "${UM_LIB}"]
V100_PATHS = ["${VC10_LIB}", "${SDK71_LIB}", "${PKB_LIBS}"]
OPENSSL_DLLS = {"libcrypto-3-x64.dll": "libcrypto-3-x64.lib", "libssl-3-x64.dll": "libssl-3-x64.lib"}

COMPILE_IR = ["-Wno-override-module", "-target", "x86_64-pc-windows-msvc", "-O3",
              "-fno-stack-protector", "-mno-stack-arg-probe", "-mllvm", "-trap-unreachable"]
COMPILE_C = ["-target", "x86_64-pc-windows-msvc", "-O0", "-c"]

WIDE_CONSOLE = {"_configure_wide_argv", "__p___wargv", "__wgetmainargs", "_initialize_wide_environment"}
WIDE_GUI = {"_get_wide_winmain_command_line", "_wcmdln"}

# msvcrt.dll exports that the static start-up code of VS 2022 msvcrt.lib (x64)
# defines itself: importing one of them too fails the link ("_onexit was
# replaced"). The same list as kStartupDefinedNames in the lifter's BuildKit.cpp.
STARTUP_DEFINED_NAMES = frozenset({"_HUGE", "_onexit", "_vsprintf_s_l", "atexit", "sprintf_s"})

PLACEHOLDERS = ["MSVC_LIB", "UCRT_LIB", "UM_LIB", "PKB_LIBS", "OSSL_LIB", "VC10_LIB", "SDK71_LIB"]


class KitError(RuntimeError):
    """The kit could not be produced. The message is safe to show."""


# ── Image facts ─────────────────────────────────────────────


def _ascii(raw) -> str:
    if raw is None:
        return ""
    if isinstance(raw, bytes):
        return raw.decode("latin-1")
    return str(raw)


def read_image_facts(path: Path) -> Dict[str, Any]:
    """Import directory, subsystem, DLL characteristics and relocations of a PE32+."""
    pe = pefile.PE(str(path), fast_load=True)
    try:
        pe.parse_data_directories(directories=[
            pefile.DIRECTORY_ENTRY["IMAGE_DIRECTORY_ENTRY_IMPORT"],
            pefile.DIRECTORY_ENTRY["IMAGE_DIRECTORY_ENTRY_DELAY_IMPORT"],
        ])
        oh = pe.OPTIONAL_HEADER
        imports: List[Dict[str, Any]] = []
        names: set = set()
        for attr, delay in (("DIRECTORY_ENTRY_IMPORT", False), ("DIRECTORY_ENTRY_DELAY_IMPORT", True)):
            for entry in getattr(pe, attr, []) or []:
                dll = _ascii(entry.dll)
                funcs = []
                for imp in entry.imports:
                    if imp.name:
                        funcs.append(_ascii(imp.name))
                        names.add(_ascii(imp.name))
                imports.append({"name": dll, "functions": len(entry.imports), "delay": delay,
                                "names": funcs})
        reloc_dir = oh.DATA_DIRECTORY[pefile.DIRECTORY_ENTRY["IMAGE_DIRECTORY_ENTRY_BASERELOC"]]
        subsystem = int(oh.Subsystem)
        return {
            "image_base": int(oh.ImageBase),
            "entry_va": int(oh.ImageBase) + int(oh.AddressOfEntryPoint),
            "is_dll": bool(pe.FILE_HEADER.Characteristics & 0x2000),
            "subsystem_id": subsystem,
            "subsystem": {2: "windows", 3: "console"}.get(subsystem, f"other:{subsystem}"),
            "dll_characteristics": int(oh.DllCharacteristics),
            "dynamic_base": bool(oh.DllCharacteristics & 0x0040),
            "has_relocations": bool(reloc_dir.VirtualAddress and reloc_dir.Size),
            "imports": imports,
            "import_names": names,
        }
    finally:
        pe.close()


# ── IR prototypes ───────────────────────────────────────────

_ATTR_RE = re.compile(r"^attributes #(\d+) = \{(.*)\}\s*$")
_DEFINE_HEAD_RE = re.compile(r"^define\s+(.*?)@")
_RET_RE = re.compile(r"(void|i\d+|double|float|ptr|<\d+ x (?:i\d+|double|float)>)\s*$")
_PARAM_TYPE_RE = re.compile(r"^\s*(<\d+ x (?:i\d+|double|float)>|i\d+|double|float|ptr)(?=[\s,)]|$)")
_META_LIST_RE = re.compile(r"^!llvm\.linker\.options = !\{(.*)\}\s*$")
_META_NODE_RE = re.compile(r'^!(\d+) = !\{(.*)\}\s*$')
_META_STR_RE = re.compile(r'!"((?:[^"\\]|\\.)*)"')


def _slot_kind(ir_type: str) -> Optional[str]:
    """IR parameter type to a harness slot code: i (64-bit GPR/stack), d, f, v (128), w (256)."""
    t = ir_type.strip()
    if t == "ptr" or re.fullmatch(r"i\d+", t):
        return "i"
    if t == "double":
        return "d"
    if t == "float":
        return "f"
    m = re.fullmatch(r"<(\d+) x (i\d+|double|float)>", t)
    if m:
        lanes = int(m.group(1))
        bits = {"double": 64, "float": 32}.get(m.group(2)) or int(m.group(2)[1:])
        total = lanes * bits
        return {128: "v", 256: "w"}.get(total)
    return None


def _ret_kind(ir_type: str) -> Optional[str]:
    t = ir_type.strip()
    if t == "void":
        return "void"
    m = re.fullmatch(r"i(\d+)", t)
    if m:
        return f"i{m.group(1)}" if int(m.group(1)) in (1, 8, 16, 32, 64) else None
    if t == "ptr":
        return "i64"
    return {"d": "f64", "f": "f32", "v": "v128", "w": "v256"}.get(_slot_kind(t) or "")


def _split_params(text: str) -> List[str]:
    out, depth, cur = [], 0, []
    for ch in text:
        if ch in "<{[(":
            depth += 1
        elif ch in ">}])":
            depth -= 1
        if ch == "," and depth == 0:
            out.append("".join(cur))
            cur = []
        else:
            cur.append(ch)
    if "".join(cur).strip():
        out.append("".join(cur))
    return out


def _parse_define(line: str) -> Optional[Dict[str, Any]]:
    head = _DEFINE_HEAD_RE.match(line)
    if not head:
        return None
    prefix = head.group(1)
    rest = line[head.end():]
    if rest.startswith('"'):
        end = rest.find('"', 1)
        if end < 0:
            return None
        name = rest[1:end].replace("\\01", "")
        rest = rest[end + 1:]
    else:
        m = re.match(r"[-\w$.]+", rest)
        if not m:
            return None
        name = m.group(0)
        rest = rest[m.end():]
    if not rest.startswith("("):
        return None
    depth, close = 0, -1
    for i, ch in enumerate(rest):
        if ch == "(":
            depth += 1
        elif ch == ")":
            depth -= 1
            if depth == 0:
                close = i
                break
    if close < 0:
        return None
    params_text = rest[1:close]
    tail = rest[close + 1:]
    cc = "win64" if "win64cc" in prefix else "vectorcall" if "x86_vectorcallcc" in prefix else (
        "c" if not re.search(r"\b\w+cc\b", prefix) else re.search(r"\b(\w+)cc\b", prefix).group(1))
    ret_m = _RET_RE.search(prefix)
    params: List[Optional[str]] = []
    variadic = False
    for p in _split_params(params_text):
        if p.strip() == "...":
            variadic = True
            continue
        pm = _PARAM_TYPE_RE.match(p)
        params.append(_slot_kind(pm.group(1)) if pm else None)
    return {
        "name": name,
        "cc": cc,
        "ret_ir": ret_m.group(1) if ret_m else None,
        "params": params,
        "ir_variadic": variadic,
        "attr_groups": [int(g) for g in re.findall(r"#(\d+)", tail.split("{")[0])],
        "internal": bool(re.search(r"\b(internal|private)\b", prefix)),
    }


def read_ir_facts(ll_path: Path) -> Dict[str, Any]:
    """Public entry points and linker options of a lifted module (streamed)."""
    defines: List[Dict[str, Any]] = []
    attrs: Dict[int, str] = {}
    linker_ids: List[int] = []
    nodes: Dict[int, str] = {}
    with open(ll_path, "r", encoding="utf-8", errors="replace") as fh:
        for line in fh:
            if line.startswith("define "):
                d = _parse_define(line)
                if d:
                    defines.append(d)
            elif line.startswith("attributes #"):
                m = _ATTR_RE.match(line)
                if m:
                    attrs[int(m.group(1))] = m.group(2)
            elif line.startswith("!llvm.linker.options"):
                m = _META_LIST_RE.match(line)
                if m:
                    linker_ids = [int(x) for x in re.findall(r"!(\d+)", m.group(1))]
            elif line.startswith("!"):
                m = _META_NODE_RE.match(line)
                if m:
                    nodes[int(m.group(1))] = m.group(2)
    public, skipped = [], []
    for d in defines:
        groups = " ".join(attrs.get(g, "") for g in d["attr_groups"])
        if '"pkb.public_entry"' not in groups or d["internal"]:
            continue
        if not SYMBOL_RE.match(d["name"]):
            skipped.append({"symbol": d["name"][:80], "why": "not a sub_<va>_native name"})
            continue
        ret = _ret_kind(d["ret_ir"] or "")
        if ret is None or any(p is None for p in d["params"]) or d["cc"] not in ("win64", "vectorcall", "c"):
            skipped.append({"symbol": d["name"], "why": "a parameter or return type the harness cannot pass"})
            continue
        d["ret"] = ret
        d["address_taken"] = '"pkb.address_taken"' in groups
        public.append(d)
    options = []
    for i in linker_ids:
        for s in _META_STR_RE.findall(nodes.get(i, "")):
            options.append("".join(c if 0x20 <= ord(c) < 0x7F else "?" for c in s)[:200])
    public.sort(key=lambda d: int(d["name"][4:-7], 16))
    return {"functions": public, "skipped": skipped, "linker_options": options}


# ── .def of a DLL lift ──────────────────────────────────────

_DEF_LINE_RE = re.compile(
    r"^\s*(\S+?)=(\S+?)(?:\s+@(\d+))?(\s+NONAME)?(\s+DATA)?\s*$"
)


def read_def(def_path: Path) -> List[Dict[str, Any]]:
    out = []
    if not def_path.is_file():
        return out
    in_exports = False
    for raw in def_path.read_text(encoding="utf-8", errors="replace").splitlines():
        line = raw.strip()
        if not line or line.startswith(";"):
            continue
        if line.upper() == "EXPORTS":
            in_exports = True
            continue
        if not in_exports:
            continue
        m = _DEF_LINE_RE.match(raw)
        if not m:
            continue
        name, target, ordinal, noname, data = m.groups()
        forwarder = "." in target and not SYMBOL_RE.match(target)
        out.append({
            "name": name, "target": target, "ordinal": int(ordinal) if ordinal else None,
            "noname": bool(noname), "data": bool(data), "forwarder": forwarder,
        })
    return out


# ── The rule table (web_harness/06_generated_commands.md 7.1) ────────────


def classify_crt(dlls: Iterable[str]) -> Tuple[str, List[str]]:
    low = [(d, d.lower()) for d in dlls]
    hits = [d for d, l in low if re.fullmatch(r"msvc[rp]100\.dll", l)]
    if hits:
        return "v100", hits
    hits = [d for d, l in low if re.fullmatch(r"msvc[rp](70|71|80|90|110|120)\.dll", l)]
    if hits:
        return f"unsupported:{hits[0].lower()}", hits
    hits = [d for d, l in low if re.fullmatch(r"(vcruntime140.*|ucrtbase.*|api-ms-win-crt-.*|msvcp140.*)\.dll", l)]
    if hits:
        return "ucrt", hits
    hits = [d for d, l in low if l == "msvcrt.dll"]
    if hits:
        return "msvcrt_legacy", hits
    return "static", []


def _is_crt_dll(lower: str) -> bool:
    return bool(re.fullmatch(
        r"(msvc[rp]\d*|vcruntime\d+.*|ucrtbase.*|api-ms-win-crt-.*|msvcrt|concrt\d+|vcomp\d+)\.dll", lower))


def extra_libs(dlls: Iterable[str], profile_libs: List[str]) -> Tuple[List[str], List[str], bool]:
    """Import libraries for every non-CRT DLL that the profile does not cover."""
    have = {l.lower() for l in profile_libs}
    libs, dropped, openssl = [], [], False
    for dll in dlls:
        low = dll.lower()
        if _is_crt_dll(low) or low.startswith("api-ms-win-") or low.startswith("ext-ms-"):
            continue
        if low in OPENSSL_DLLS:
            libs.append(OPENSSL_DLLS[low])
            openssl = True
            continue
        stem = low[:-4] if low.endswith(".dll") else low
        if not DLL_STEM_RE.match(stem):
            dropped.append(dll[:80])
            continue
        lib = f"{stem}.lib"
        if lib not in have and lib not in libs:
            libs.append(lib)
    return libs, dropped, openssl


def classify_entry(facts: Dict[str, Any], root: Dict[str, Any], all_functions: bool) -> Tuple[str, str]:
    if facts["is_dll"]:
        return "dll", "image"
    if all_functions or not root.get("va"):
        return "none", "all-functions"
    if root.get("strategy") == "pe_entry":
        return "entry", "root is the PE entry point"
    names = facts["import_names"]
    if facts["subsystem_id"] == 2:
        return ("wwinmain", "imports") if names & WIDE_GUI else ("winmain", "subsystem")
    if names & WIDE_CONSOLE:
        return "wmain", "imports"
    return "main", "default" if root.get("strategy") == "main" else "user VA (assumed to be main)"


# ── C text ──────────────────────────────────────────────────


def c_string(text: str) -> str:
    """A C string literal: printable ASCII kept, everything else as an octal escape."""
    out = []
    for b in text.encode("utf-8", "replace"):
        c = chr(b)
        if c in '"\\?':
            out.append("\\" + c)
        elif 0x20 <= b < 0x7F:
            out.append(c)
        else:
            out.append("\\%03o" % b)
    return '"' + "".join(out) + '"'


C_TYPE = {"i": "i64", "d": "double", "f": "float", "v": "pkb_v2", "w": "pkb_v4"}
C_RET = {"void": "void", "i1": "unsigned char", "i8": "signed char", "i16": "short", "i32": "int",
         "i64": "i64", "f64": "double", "f32": "float", "v128": "pkb_v2", "v256": "pkb_v4"}
SLOT_WIDTH = {"i": 1, "d": 1, "f": 1, "v": 2, "w": 4}


def _c_arg(kind: str, off: int) -> str:
    return {"i": f"(i64)s[{off}]", "d": f"pkb_f64(s[{off}])", "f": f"pkb_f32(s[{off}])",
            "v": f"pkb_v2_of(s + {off})", "w": f"pkb_v4_of(s + {off})"}[kind]


def _thunk(fn: Dict[str, Any], variadic: bool) -> Tuple[str, str]:
    """(typedef + call thunk text, thunk name) for one function."""
    va = fn["name"][4:-7]
    params = list(fn["params"]) + (["i"] * VARIADIC_EXTRA if variadic else [])
    cc = " __vectorcall" if fn["cc"] == "vectorcall" else ""
    ptypes = ", ".join(C_TYPE[p] for p in params) or "void"
    args, off = [], 0
    for p in params:
        args.append(_c_arg(p, off))
        off += SLOT_WIDTH[p]
    call = f"((pkb_fn_{va})fp)({', '.join(args)})"
    ret = fn["ret"]
    if ret == "void":
        body = f"  r->kind = PKB_RET_VOID;\n  {call};\n"
    elif ret.startswith("i"):
        body = f"  r->kind = PKB_RET_INT;\n  r->i = (i64){call};\n"
    elif ret == "f64":
        body = f"  r->kind = PKB_RET_F64;\n  r->f = {call};\n"
    elif ret == "f32":
        body = f"  r->kind = PKB_RET_F32;\n  r->f32 = {call};\n"
    else:
        vt = C_RET[ret]
        n = 2 if ret == "v128" else 4
        body = (f"  r->kind = PKB_RET_V{n * 64};\n  {{ {vt} v = {call};\n"
                f"    pkb_copy(r->lanes, &v, {n * 8}); }}\n")
    text = (f"typedef {C_RET[ret]} ({cc.strip() + ' ' if cc else ''}*pkb_fn_{va})({ptypes});\n"
            f"static void call_{va}(void *fp, const u64 *s, pkb_result *r) {{\n{body}}}\n")
    return text, f"call_{va}"


def _sig_text(fn: Dict[str, Any]) -> str:
    return ",".join({"i": "i64", "d": "f64", "f": "f32", "v": "v128", "w": "v256"}[p] for p in fn["params"])


C_PRELUDE = r"""
typedef long long i64;
typedef unsigned long long u64;
typedef i64 pkb_v2 __attribute__((vector_size(16)));
typedef i64 pkb_v4 __attribute__((vector_size(32)));

/* CRT functions are declared by hand so the file needs no SDK headers. */
int printf(const char *, ...);
int fflush(void *);
void *malloc(unsigned long long);
double strtod(const char *, char **);

enum { PKB_RET_VOID, PKB_RET_INT, PKB_RET_F64, PKB_RET_F32, PKB_RET_V128, PKB_RET_V256 };
typedef struct { int kind; i64 i; double f; float f32; u64 lanes[4]; } pkb_result;
typedef void (*pkb_thunk)(void *fp, const u64 *s, pkb_result *r);
typedef struct {
  const char *name; u64 va; int nparams; const char *types; const char *sig; const char *ret;
  int variadic; const char *notes; void *fp; pkb_thunk call;
} pkb_entry;

static void pkb_copy(void *d, const void *s, int n) {
  volatile unsigned char *dd = (volatile unsigned char *)d;
  const unsigned char *ss = (const unsigned char *)s;
  for (int i = 0; i < n; i++) dd[i] = ss[i];
}
static double pkb_f64(u64 b) { double d; pkb_copy(&d, &b, 8); return d; }
static float pkb_f32(u64 b) { float f; unsigned int lo = (unsigned int)b; pkb_copy(&f, &lo, 4); return f; }
static pkb_v2 pkb_v2_of(const u64 *s) { pkb_v2 v; pkb_copy(&v, s, 16); return v; }
static pkb_v4 pkb_v4_of(const u64 *s) { pkb_v4 v; pkb_copy(&v, s, 32); return v; }
static int pkb_eq(const char *a, const char *b) { while (*a && *a == *b) { a++; b++; } return *a == *b; }
static int pkb_starts(const char *s, const char *p) { while (*p) if (*s++ != *p++) return 0; return 1; }
static int pkb_hex(char c) {
  if (c >= '0' && c <= '9') return c - '0';
  if (c >= 'a' && c <= 'f') return c - 'a' + 10;
  if (c >= 'A' && c <= 'F') return c - 'A' + 10;
  return -1;
}
/* Decimal or 0x hex, optional sign. */
static int pkb_int(const char *p, u64 *out) {
  int neg = 0; u64 v = 0;
  if (*p == '-') { neg = 1; p++; } else if (*p == '+') p++;
  if (!*p) return 0;
  if (p[0] == '0' && (p[1] == 'x' || p[1] == 'X')) {
    p += 2; if (!*p) return 0;
    for (int n = 0; *p; p++, n++) { int h = pkb_hex(*p); if (h < 0 || n >= 16) return 0; v = v * 16 + (u64)h; }
  } else {
    for (; *p; p++) { if (*p < '0' || *p > '9') return 0; v = v * 10 + (u64)(*p - '0'); }
  }
  *out = neg ? (u64)(-(i64)v) : v;
  return 1;
}

#define PKB_MAX_BUFS 8
#define PKB_MAX_BUF (1024 * 1024)
typedef struct { unsigned char *p; int n; int argi; } pkb_buf;
static pkb_buf pkb_bufs[PKB_MAX_BUFS];
static int pkb_nbufs;

static unsigned char *pkb_hexbytes(const char *h, int *len, int extra_nul) {
  int n = 0; while (h[n]) n++;
  if (n % 2 || n / 2 > PKB_MAX_BUF) return 0;
  unsigned char *b = (unsigned char *)malloc((unsigned long long)(n / 2 + extra_nul));
  if (!b) return 0;
  for (int i = 0; i < n / 2; i++) {
    int hi = pkb_hex(h[2 * i]), lo = pkb_hex(h[2 * i + 1]);
    if (hi < 0 || lo < 0) return 0;
    b[i] = (unsigned char)(hi * 16 + lo);
  }
  for (int i = 0; i < extra_nul; i++) b[n / 2 + i] = 0;
  *len = n / 2;
  return b;
}

/* One argument token into its slot(s). Returns 0 on success, else prints why. */
static int pkb_token(const char *t, char type, u64 *slot, int argi) {
  u64 v = 0; slot[0] = 0;
  if (type == 'v' || type == 'w') { slot[1] = 0; if (type == 'w') { slot[2] = 0; slot[3] = 0; } }
  static const char *ik[] = {"i8:", "i16:", "i32:", "i64:", "u8:", "u16:", "u32:", "u64:"};
  static const int iw[] = {8, 16, 32, 64, 8, 16, 32, 64};
  for (int k = 0; k < 8; k++) {
    if (pkb_starts(t, ik[k])) {
      const char *p = t; while (*p != ':') p++;
      if (!pkb_int(p + 1, &v)) break;
      int w = iw[k];
      if (w < 64) {
        u64 mask = (1ull << w) - 1; v &= mask;
        if (k < 4 && (v >> (w - 1)) & 1) v |= ~mask;
      }
      if (type == 'd' || type == 'f') {
        printf("PKB_HARNESS note=arg%d integer bits placed in a floating-point slot\n", argi);
      }
      slot[0] = v; return 0;
    }
  }
  if (pkb_starts(t, "f64:")) {
    char *end = 0; double d = strtod(t + 4, &end);
    if (!end || *end || end == t + 4) goto bad;
    pkb_copy(&slot[0], &d, 8); return 0;
  }
  if (pkb_starts(t, "f32:")) {
    char *end = 0; float f = (float)strtod(t + 4, &end); unsigned int b;
    if (!end || *end || end == t + 4) goto bad;
    pkb_copy(&b, &f, 4); slot[0] = b; return 0;
  }
  if (pkb_starts(t, "bits:")) { if (!pkb_int(t + 5, &v)) goto bad; slot[0] = v; return 0; }
  if (pkb_starts(t, "v128:0x") && type == 'v') {
    const char *h = t + 7; int n = 0; while (h[n]) n++;
    if (n != 32) goto bad;
    for (int lane = 0; lane < 2; lane++) {
      u64 x = 0;
      for (int i = 0; i < 16; i++) { int d = pkb_hex(h[(1 - lane) * 16 + i]); if (d < 0) goto bad; x = x * 16 + (u64)d; }
      slot[lane] = x;
    }
    return 0;
  }
  if (pkb_eq(t, "null")) { slot[0] = 0; return 0; }
  if (pkb_starts(t, "buf:")) {
    const char *p = t + 4; u64 n = 0, fill = 0; char num[24]; int i = 0;
    while (*p && *p != ':' && i < 23) num[i++] = *p++;
    num[i] = 0;
    if (!pkb_int(num, &n) || n == 0 || n > PKB_MAX_BUF) goto bad;
    if (*p == ':') {
      const char *q = p + 1; int nd = 0;
      if (q[0] == '0' && (q[1] == 'x' || q[1] == 'X')) q += 2;
      for (; *q; q++, nd++) { int h = pkb_hex(*q); if (h < 0 || nd >= 2) goto bad; fill = fill * 16 + (u64)h; }
      if (!nd) goto bad;
    }
    if (pkb_nbufs >= PKB_MAX_BUFS) goto bad;
    unsigned char *b = (unsigned char *)malloc(n);
    if (!b) goto bad;
    for (u64 k = 0; k < n; k++) b[k] = (unsigned char)fill;
    pkb_bufs[pkb_nbufs].p = b; pkb_bufs[pkb_nbufs].n = (int)n; pkb_bufs[pkb_nbufs].argi = argi; pkb_nbufs++;
    slot[0] = (u64)b; return 0;
  }
  if (pkb_starts(t, "strhex:") || pkb_starts(t, "wstrhex:")) {
    int wide = t[0] == 'w', len = 0;
    unsigned char *b = pkb_hexbytes(t + (wide ? 8 : 7), &len, wide ? 2 : 1);
    if (!b) goto bad;
    slot[0] = (u64)b; return 0;
  }
bad:
  printf("PKB_HARNESS error=bad-argument arg=%d token=%s\n", argi, t);
  return 1;
}

static void pkb_print_result(const pkb_result *r) {
  switch (r->kind) {
  case PKB_RET_VOID: printf("PKB_HARNESS ret=void\n"); break;
  case PKB_RET_INT:
    printf("PKB_HARNESS ret.i64=%I64d ret.hex=0x%016I64x ret.i32=%d\n", r->i, (u64)r->i, (int)r->i);
    break;
  case PKB_RET_F64: {
    u64 b; pkb_copy(&b, &r->f, 8);
    printf("PKB_HARNESS ret.f64=%.17g ret.hex=0x%016I64x\n", r->f, b);
    break;
  }
  case PKB_RET_F32: {
    unsigned int b; pkb_copy(&b, &r->f32, 4);
    printf("PKB_HARNESS ret.f32=%.9g ret.hex=0x%08x\n", (double)r->f32, b);
    break;
  }
  default: {
    int n = r->kind == PKB_RET_V128 ? 2 : 4;
    for (int i = 0; i < n; i++) printf("PKB_HARNESS ret.lane%d=0x%016I64x\n", i, r->lanes[i]);
    printf("PKB_HARNESS ret.lane0.f64=%.17g\n", pkb_f64(r->lanes[0]));
  }
  }
}

static void pkb_print_bufs(void) {
  for (int i = 0; i < pkb_nbufs; i++) {
    int n = pkb_bufs[i].n < 4096 ? pkb_bufs[i].n : 4096;
    printf("PKB_HARNESS buf%d.arg=%d bytes=%d hex=", i, pkb_bufs[i].argi, pkb_bufs[i].n);
    for (int k = 0; k < n; k++) printf("%02x", pkb_bufs[i].p[k]);
    printf("%s\n", n < pkb_bufs[i].n ? "..." : "");
  }
}

/* Faults. Frame-based SEH (__try) cannot be used: the OS cannot always walk out of lifted
 * frames, and the process dies without a report. A vectored handler runs before any frame
 * walk; it reports only fatal codes (C++ throws and other first-chance exceptions that the
 * lifted code may handle itself pass through) and ends the process with exit code 3. */
typedef struct { unsigned long code; unsigned long flags; void *rec; void *addr; } pkb_exc_record;
typedef struct { pkb_exc_record *rec; void *ctx; } pkb_exc_pointers;
__declspec(dllimport) void *__stdcall AddVectoredExceptionHandler(unsigned long, long(__stdcall *)(pkb_exc_pointers *));
__declspec(dllimport) void *__stdcall GetCurrentProcess(void);
__declspec(dllimport) int __stdcall TerminateProcess(void *, unsigned int);
static unsigned long pkb_fault_code;
static const char *pkb_side = "";
static void pkb_print_bufs(void);
static long __stdcall pkb_veh(pkb_exc_pointers *p) {
  unsigned long c = p->rec->code;
  if (c != 0xC0000005ul && c != 0xC000001Dul && c != 0xC0000096ul && c != 0xC0000094ul && c != 0xC00000FDul &&
      c != 0xC0000006ul && c != 0x80000002ul)
    return 0; /* EXCEPTION_CONTINUE_SEARCH */
  pkb_fault_code = c;
  fflush(0);
  printf("PKB_HARNESS %sstatus=fault code=0x%08lx address=0x%016I64x\n", pkb_side, c, (u64)p->rec->addr);
  pkb_print_bufs();
  fflush(0);
  TerminateProcess(GetCurrentProcess(), 3);
  return 0;
}
static int pkb_call(const pkb_entry *e, void *fp, const u64 *s, pkb_result *r) {
  static int installed;
  if (!installed) { AddVectoredExceptionHandler(1, pkb_veh); installed = 1; }
  e->call(fp, s, r);
  return 0;
}

/* Parse argv[first..] into slots for entry e. Returns the slot count or -1. */
static int pkb_args(const pkb_entry *e, int argc, char **argv, int first, u64 *s) {
  int given = argc - first, need = e->nparams;
  if (given < need || (!e->variadic && given > need) || (e->variadic && given > need + 8)) {
    printf("PKB_HARNESS error=argument-count fn=%s given=%d expected=%d%s\n", e->name, given, need,
           e->variadic ? " (variadic: up to 8 more i64)" : "");
    printf("PKB_HARNESS prototype=%s(%s) -> %s\n", e->name, e->sig, e->ret);
    return -1;
  }
  int off = 0;
  for (int i = 0; i < given; i++) {
    char type = i < need ? e->types[i] : 'i';
    if (pkb_token(argv[first + i], type, s + off, i)) return -1;
    off += type == 'v' ? 2 : type == 'w' ? 4 : 1;
  }
  return off;
}

static void pkb_list(const pkb_entry *t, int n) {
  for (int i = 0; i < n; i++)
    printf("%s va=0x%I64x params=%d (%s) ret=%s%s%s%s\n", t[i].name, t[i].va, t[i].nparams, t[i].sig,
           t[i].ret, t[i].variadic ? " variadic" : "", t[i].notes[0] ? " notes=" : "", t[i].notes);
}
"""


def _entry_rows(fns: List[Dict[str, Any]], fp_expr) -> Tuple[str, str]:
    thunks, rows = [], []
    for fn in fns:
        variadic = bool(fn.get("variadic"))
        text, name = _thunk(fn, variadic)
        thunks.append(text)
        types = "".join(fn["params"])
        rows.append(
            f'  {{{c_string(fn["name"])}, 0x{fn["name"][4:-7]}ull, {len(fn["params"])}, {c_string(types)}, '
            f'{c_string(_sig_text(fn))}, {c_string(fn["ret"])}, {1 if variadic else 0}, '
            f'{c_string(",".join(fn.get("notes", [])))}, {fp_expr(fn)}, {name}}},'
        )
    return "\n".join(thunks), "\n".join(rows)


def render_main_harness(entry_kind: str, symbol: str) -> Optional[str]:
    head = "/* Generated by the PEEK-A-BOO harness kit. Default harness: calls the lifted main. */\n"
    if entry_kind == "main":
        return head + (f"extern int __cdecl {symbol}(int argc, char **argv, char **envp);\n"
                       f"int main(int argc, char **argv, char **envp) {{\n"
                       f"    return {symbol}(argc, argv, envp);\n}}\n")
    if entry_kind == "wmain":
        return head + (f"extern int __cdecl {symbol}(int argc, unsigned short **argv, unsigned short **envp);\n"
                       f"int wmain(int argc, unsigned short **argv, unsigned short **envp) {{\n"
                       f"    return {symbol}(argc, argv, envp);\n}}\n")
    if entry_kind == "winmain":
        return head + (f"extern long long __cdecl {symbol}(void *inst, void *prev, char *cmd, int show);\n"
                       f"int __stdcall WinMain(void *inst, void *prev, char *cmd, int show) {{\n"
                       f"    return (int){symbol}(inst, prev, cmd, show);\n}}\n")
    if entry_kind == "wwinmain":
        return head + (f"extern long long __cdecl {symbol}(void *inst, void *prev, unsigned short *cmd, int show);\n"
                       f"int __stdcall wWinMain(void *inst, void *prev, unsigned short *cmd, int show) {{\n"
                       f"    return (int){symbol}(inst, prev, cmd, show);\n}}\n")
    return None


def render_funcs_harness(fns: List[Dict[str, Any]], stem: str) -> str:
    externs = []
    for fn in fns:
        va = fn["name"][4:-7]
        ptypes = ", ".join(C_TYPE[p] for p in fn["params"]) or "void"
        if fn["cc"] == "vectorcall":
            # "\01" stops clang from decorating the name as sub_<va>_native@@<bytes>; the lifted
            # object defines the plain name (its IR name is "\01sub_<va>_native").
            externs.append(f'extern {C_RET[fn["ret"]]} __vectorcall pkb_sym_{va}({ptypes}) __asm__("\\01{fn["name"]}");')
        else:
            externs.append(f'extern {C_RET[fn["ret"]]} pkb_sym_{va}({ptypes}) __asm__("{fn["name"]}");')
    thunks, rows = _entry_rows(fns, lambda fn: f'(void *)pkb_sym_{fn["name"][4:-7]}')
    return (
        f"/* Generated by the PEEK-A-BOO harness kit for {c_string(stem)[1:-1]}.\n"
        " * Function harness: calls one lifted public function with typed arguments.\n"
        " *   harness_funcs.exe --list\n"
        " *   harness_funcs.exe <symbol|0xVA> <token> ...\n"
        " * Tokens: i8: i16: i32: i64: u8: u16: u32: u64: f32: f64: bits:0x.. v128:0x<32 hex>\n"
        " *         null  buf:<bytes>[:<fill>]  strhex:<hex>  wstrhex:<hex>\n"
        " */\n"
        + C_PRELUDE + "\n" + "\n".join(externs) + "\n\n" + thunks + "\n"
        + "static const pkb_entry kFunctions[] = {\n" + (rows or "  {0}") + "\n};\n"
        + f"static const int kCount = {len(fns)};\n"
        + r"""
static const pkb_entry *pkb_find(const char *key) {
  u64 va = 0; int by_va = pkb_starts(key, "0x") && pkb_int(key, &va);
  for (int i = 0; i < kCount; i++)
    if (by_va ? kFunctions[i].va == va : pkb_eq(kFunctions[i].name, key)) return &kFunctions[i];
  return 0;
}

int main(int argc, char **argv) {
  if (argc < 2 || pkb_eq(argv[1], "--help")) {
    printf("usage: %s --list | <symbol|0xVA> <token> ...\n", argv[0]);
    return 2;
  }
  if (pkb_eq(argv[1], "--list")) { pkb_list(kFunctions, kCount); return 0; }
  const pkb_entry *e = pkb_find(argv[1]);
  if (!e) { printf("PKB_HARNESS error=unknown-function key=%s (try --list)\n", argv[1]); return 2; }
  static u64 s[96];
  if (pkb_args(e, argc, argv, 2, s) < 0) return 2;
  printf("PKB_HARNESS fn=%s va=0x%I64x args=%d\n", e->name, e->va, argc - 2);
  if (e->notes[0]) printf("PKB_HARNESS caution=%s\n", e->notes);
  fflush(0);
  pkb_result r = {0};
  int fault = pkb_call(e, e->fp, s, &r);
  fflush(0);
  if (fault) {
    printf("PKB_HARNESS status=fault code=0x%08lx\n", pkb_fault_code);
    pkb_print_bufs();
    return 3;
  }
  pkb_print_result(&r);
  pkb_print_bufs();
  printf("PKB_HARNESS status=ok\n");
  return 0;
}
"""
    )


def render_dll_harness(exports: List[Dict[str, Any]], fns_by_sym: Dict[str, Dict[str, Any]], stem: str) -> str:
    callable_rows = []
    others = []
    for ex in exports:
        if ex["forwarder"]:
            others.append(f'  {{{c_string(ex["name"])}, {ex["ordinal"] or 0}, "forwarder", {c_string(ex["target"])}}},')
            continue
        if ex["data"]:
            others.append(f'  {{{c_string(ex["name"])}, {ex["ordinal"] or 0}, "data", {c_string(ex["target"])}}},')
            continue
        fn = fns_by_sym.get(ex["target"])
        if fn is None:
            others.append(f'  {{{c_string(ex["name"])}, {ex["ordinal"] or 0}, "untyped", {c_string(ex["target"])}}},')
            continue
        callable_rows.append((ex, fn))
    seen, thunks = set(), []
    rows = []
    for ex, fn in callable_rows:
        if fn["name"] not in seen:
            seen.add(fn["name"])
            thunks.append(_thunk(fn, bool(fn.get("variadic")))[0])
        va = fn["name"][4:-7]
        rows.append(
            f'  {{{{{c_string(ex["name"])}, 0x{va}ull, {len(fn["params"])}, {c_string("".join(fn["params"]))}, '
            f'{c_string(_sig_text(fn))}, {c_string(fn["ret"])}, {1 if fn.get("variadic") else 0}, '
            f'{c_string(",".join(fn.get("notes", [])))}, 0, call_{va}}}, {ex["ordinal"] or 0}, '
            f'{1 if ex["noname"] else 0}, {c_string(fn["name"])}}},'
        )
    return (
        f"/* Generated by the PEEK-A-BOO harness kit for {c_string(stem)[1:-1]}.\n"
        " * DLL harness: loads a DLL and calls one export with typed arguments.\n"
        " *   harness_dll.exe <dll> --list\n"
        " *   harness_dll.exe <dll> <export|#ordinal> <token> ...\n"
        " *   harness_dll.exe --diff <original.dll> <lifted.dll> <export|#ordinal> <token> ...\n"
        " */\n"
        + C_PRELUDE + r"""
__declspec(dllimport) void *__stdcall LoadLibraryA(const char *);
__declspec(dllimport) void *__stdcall GetProcAddress(void *, const char *);
__declspec(dllimport) unsigned long __stdcall GetLastError(void);

typedef struct { pkb_entry e; int ordinal; int noname; const char *symbol; } pkb_export;
typedef struct { const char *name; int ordinal; const char *kind; const char *target; } pkb_other;
"""
        + "\n".join(thunks) + "\n"
        + "static const pkb_export kExports[] = {\n" + ("\n".join(rows) or "  {{0}}") + "\n};\n"
        + f"static const int kCount = {len(rows)};\n"
        + "static const pkb_other kOthers[] = {\n" + ("\n".join(others) or "  {0}") + "\n};\n"
        + f"static const int kOtherCount = {len(others)};\n"
        + r"""
static const pkb_export *pkb_find(const char *key) {
  u64 ord = 0; int by_ord = key[0] == '#' && pkb_int(key + 1, &ord);
  for (int i = 0; i < kCount; i++)
    if (by_ord ? (u64)kExports[i].ordinal == ord : pkb_eq(kExports[i].e.name, key)) return &kExports[i];
  return 0;
}

static void *pkb_load(const char *path) {
  void *h = LoadLibraryA(path);
  if (!h) printf("PKB_HARNESS error=load-failed dll=%s code=%lu\n", path, GetLastError());
  return h;
}

static void *pkb_proc(void *h, const pkb_export *x) {
  const char *key = x->noname ? (const char *)(u64)x->ordinal : x->e.name;
  void *p = GetProcAddress(h, key);
  if (!p) printf("PKB_HARNESS error=no-export name=%s ordinal=%d\n", x->e.name, x->ordinal);
  return p;
}

static int pkb_same(const pkb_result *a, const pkb_result *b) {
  if (a->kind != b->kind) return 0;
  switch (a->kind) {
  case PKB_RET_VOID: return 1;
  case PKB_RET_INT: return a->i == b->i;
  case PKB_RET_F64: { u64 x, y; pkb_copy(&x, &a->f, 8); pkb_copy(&y, &b->f, 8); return x == y; }
  case PKB_RET_F32: { unsigned int x, y; pkb_copy(&x, &a->f32, 4); pkb_copy(&y, &b->f32, 4); return x == y; }
  default: for (int i = 0; i < 4; i++) if (a->lanes[i] != b->lanes[i]) return 0; return 1;
  }
}

int main(int argc, char **argv) {
  if (argc < 3 || pkb_eq(argv[1], "--help")) {
    printf("usage: %s <dll> --list | <dll> <export|#ordinal> <token> ...\n"
           "       %s --diff <original.dll> <lifted.dll> <export|#ordinal> <token> ...\n", argv[0], argv[0]);
    return 2;
  }
  if (pkb_eq(argv[2], "--list")) {
    for (int i = 0; i < kCount; i++)
      printf("%s ordinal=%d%s -> %s (%s) ret=%s%s%s\n", kExports[i].e.name, kExports[i].ordinal,
             kExports[i].noname ? " NONAME" : "", kExports[i].symbol, kExports[i].e.sig, kExports[i].e.ret,
             kExports[i].e.notes[0] ? " notes=" : "", kExports[i].e.notes);
    for (int i = 0; i < kOtherCount; i++)
      printf("%s ordinal=%d %s -> %s (not callable here)\n", kOthers[i].name, kOthers[i].ordinal, kOthers[i].kind,
             kOthers[i].target);
    return 0;
  }
  int diff = pkb_eq(argv[1], "--diff");
  if (diff && argc < 5) { printf("usage: %s --diff <original.dll> <lifted.dll> <export> ...\n", argv[0]); return 2; }
  const char *key = argv[diff ? 4 : 2];
  int first = diff ? 5 : 3;
  const pkb_export *x = pkb_find(key);
  if (!x) { printf("PKB_HARNESS error=unknown-export key=%s (try --list)\n", key); return 2; }
  static u64 s[96], s2[96];
  if (pkb_args(&x->e, argc, argv, first, s) < 0) return 2;
  void *h = pkb_load(argv[diff ? 3 : 1]);
  if (!h) return 2;
  void *fp = pkb_proc(h, x);
  if (!fp) return 2;
  printf("PKB_HARNESS export=%s symbol=%s args=%d\n", x->e.name, x->symbol, argc - first);
  if (x->e.notes[0]) printf("PKB_HARNESS caution=%s\n", x->e.notes);
  fflush(0);
  pkb_result r = {0};
  pkb_side = diff ? "side=lifted " : "";
  int fault = pkb_call(&x->e, fp, s, &r);
  fflush(0);
  if (!diff) {
    if (fault) { printf("PKB_HARNESS status=fault code=0x%08lx\n", pkb_fault_code); pkb_print_bufs(); return 3; }
    pkb_print_result(&r); pkb_print_bufs();
    printf("PKB_HARNESS status=ok\n");
    return 0;
  }
  /* Differential: the same tokens again (fresh buffers) against the original DLL. */
  int lifted_bufs = pkb_nbufs;
  if (pkb_args(&x->e, argc, argv, first, s2) < 0) return 2;
  void *h0 = pkb_load(argv[2]);
  if (!h0) return 2;
  void *fp0 = pkb_proc(h0, x);
  if (!fp0) return 2;
  pkb_result r0 = {0};
  unsigned long lifted_code = pkb_fault_code;
  pkb_side = "side=original ";
  int fault0 = pkb_call(&x->e, fp0, s2, &r0);
  fflush(0);
  printf("PKB_HARNESS side=lifted\n");
  if (fault) printf("PKB_HARNESS status=fault code=0x%08lx\n", lifted_code); else pkb_print_result(&r);
  printf("PKB_HARNESS side=original\n");
  if (fault0) printf("PKB_HARNESS status=fault code=0x%08lx\n", pkb_fault_code); else pkb_print_result(&r0);
  int same = !fault && !fault0 && pkb_same(&r, &r0);
  for (int i = 0; same && i < lifted_bufs; i++) {
    const pkb_buf *a = &pkb_bufs[i], *b = &pkb_bufs[lifted_bufs + i];
    for (int k = 0; k < a->n; k++) if (a->p[k] != b->p[k]) { same = 0; printf("PKB_HARNESS diff=buf%d offset=%d\n", i, k); break; }
  }
  printf("PKB_HARNESS verdict=%s\n", same ? "same" : "different");
  return same ? 0 : 4;
}
"""
    )


# ── Recipe ──────────────────────────────────────────────────


def _link(out: str, inputs: List[str], profile: Dict[str, Any], subsystem: str,
          extra: List[str] = ()) -> List[str]:
    argv = ["lld-link", "/nologo", f"/OUT:{out}", f"/MAP:{out}.map", f"/SUBSYSTEM:{subsystem}",
            "/MACHINE:X64", "/NODEFAULTLIB:libcmt.lib", *extra]
    argv += [f"/LIBPATH:{p}" for p in profile["libpaths"]]
    argv += inputs + profile["extra_libs"] + profile["libs"]
    return argv


def make_recipe(facts: Dict[str, Any], have_obj: bool, ll_in_kit: bool, msvcrt_def: bool) -> Dict[str, Any]:
    crt = facts["crt_profile"]
    if crt == "v100":
        libs, paths = list(V100_LIBS), list(V100_PATHS)
    else:
        libs, paths = list(UCRT_LIBS), list(UCRT_PATHS)
    extras, dropped, openssl = extra_libs([d["name"] for d in facts["imported_dlls"]], libs)
    if crt == "msvcrt_legacy":
        extras = ["msvcrt_legacy.lib"] + extras
    if openssl:
        paths = ["${OSSL_LIB}"] + paths
    profile = {"name": crt, "libpaths": paths, "libs": libs, "extra_libs": extras}
    linkable = not crt.startswith("unsupported:")
    subsystem = "WINDOWS" if facts["subsystem_id"] == 2 else "CONSOLE"
    kind = facts["entry_kind"]

    steps: List[Dict[str, Any]] = []

    def step(sid, group, argv, note, optional=False):
        steps.append({"id": sid, "group": group, "argv": argv, "note": note, "optional": optional})

    ll = "clean.ll" if ll_in_kit else "../clean.ll"
    step("compile_ir", "obj", ["clang", *COMPILE_IR, "-c", ll, "-o", "lifted.obj"],
         "LLVM IR to a COFF object (the Tier 2 line). Needs clang 21 or newer.",
         optional=have_obj)
    if msvcrt_def:
        step("import_lib", "obj", ["llvm-dlltool", "-m", "i386:x86-64", "-D", "msvcrt.dll",
                                   "-d", "msvcrt_legacy.def", "-l", "msvcrt_legacy.lib"],
             "Import library for the system msvcrt.dll, made from the names this image imports.")
    harnesses = []
    if kind in ("main", "wmain", "winmain", "wwinmain"):
        harnesses.append({"id": "main", "file": "harness_main.c", "exe": "lifted_main.exe",
                          "kind": kind, "default": True})
        step("compile_main", "main", ["clang", *COMPILE_C, "harness_main.c", "-o", "harness_main.obj"],
             "The default harness: a main that calls the lifted main.")
        if linkable:
            step("link_main", "main", _link("lifted_main.exe", ["harness_main.obj", "lifted.obj"], profile, subsystem),
                 "Link the harness with the lifted object.")
    if kind == "entry" and linkable:
        harnesses.append({"id": "entry", "file": None, "exe": "lifted_entry.exe", "kind": "entry",
                          "default": True, "experimental": True})
        step("link_entry", "main", _link("lifted_entry.exe", ["lifted.obj"], profile, subsystem,
                                         [f"/ENTRY:{facts['entry_symbol']}"]),
             "Experimental: the lifted PE entry point (CRT start-up included) as the program entry.")
    if facts["is_dll"]:
        harnesses.append({"id": "dll", "file": "harness_dll.c", "exe": "harness_dll.exe", "kind": "dll",
                          "default": True})
        if linkable:
            extra = ["/DLL", "/DEF:exports.def"]
            extra += [f"/ENTRY:{facts['entry_symbol']}"] if facts.get("entry_symbol") else ["/NOENTRY"]
            argv = _link("lifted.dll", ["lifted.obj"], profile, subsystem, extra)
            argv.remove(f"/SUBSYSTEM:{subsystem}")
            step("link_dll", "dll", argv, "The lifted DLL, re-exporting the original names and ordinals.")
        step("compile_dll_host", "dll", ["clang", *COMPILE_C, "harness_dll.c", "-o", "harness_dll.obj"],
             "The DLL host program (loads the DLL at run time).")
        if linkable:
            step("link_dll_host", "dll", _link("harness_dll.exe", ["harness_dll.obj"], profile, "CONSOLE"),
                 "Link the host program; it does not link against the DLL.")
    if facts["functions"]:
        harnesses.append({"id": "funcs", "file": "harness_funcs.c", "exe": "harness_funcs.exe",
                          "kind": "functions", "default": not harnesses})
        step("compile_funcs", "funcs", ["clang", *COMPILE_C, "harness_funcs.c", "-o", "harness_funcs.obj"],
             "The function harness: every lifted public function, callable by name or VA.")
        if linkable:
            step("link_funcs", "funcs", _link("harness_funcs.exe", ["harness_funcs.obj", "lifted.obj"], profile,
                                              "CONSOLE"),
                 "Link the function harness with the lifted object.")

    def per_os(os_name):
        tools = {"clang": "clang-21", "lld-link": "lld-link-21", "llvm-dlltool": "llvm-dlltool-21"} \
            if os_name == "linux" else {"clang": "clang.exe", "lld-link": "lld-link.exe",
                                        "llvm-dlltool": "llvm-dlltool.exe"}
        return [{**s, "argv": [tools.get(s["argv"][0], s["argv"][0]), *s["argv"][1:]]} for s in steps]

    diagnostics = [
        {"id": "fixed_base", "args": ["/DYNAMICBASE:NO", "/BASE:0x140000000", "/FIXED"],
         "note": "Diagnostic only: link at the original base (hard-coded image addresses)."},
        {"id": "force_unresolved", "args": ["/FORCE:UNRESOLVED"],
         "note": "Triage only: link with undefined symbols to list them."},
    ]
    return {"profile": profile, "harnesses": harnesses, "linkable": linkable,
            "steps": {"linux": per_os("linux"), "windows": per_os("windows")},
            "diagnostic_link_args": diagnostics, "dropped_dlls": dropped}


# ── Scripts ─────────────────────────────────────────────────


def _ps_quote(tok: str) -> str:
    return "'" + tok.replace("'", "''") + "'"


def _sh_token(tok: str) -> str:
    if "${" in tok:
        return '"' + tok + '"'
    return "'" + tok.replace("'", "'\\''") + "'"


def render_build_ps1(build: Dict[str, Any]) -> str:
    default = next((h["id"] for h in build["harnesses"] if h.get("default")), "all")
    step_lines = []
    for s in build["steps"]["windows"]:
        argv = ", ".join(_ps_quote(t) for t in s["argv"])
        step_lines.append(f"  @{{ id = '{s['id']}'; group = '{s['group']}'; optional = "
                          f"${'true' if s['optional'] else 'false'}; argv = @({argv}) }}")
    compare_exe = next((h["exe"] for h in build["harnesses"] if h["id"] in ("main", "entry")), "")
    return f"""# build.ps1 - generated by the PEEK-A-BOO harness kit (schema pkb-lift-build v1).
# Builds the harness for the lifted object on Windows x64 with LLVM (clang.exe, lld-link.exe)
# and the VS 2022 Build Tools + Windows 10/11 SDK import libraries.
#
#   powershell -NoProfile -ExecutionPolicy Bypass -File build.ps1 [-Harness {default}|all] [-CompileIr]
#              [-Compare <original.exe> [-RunArgs a,b]] [-FixedBase] [-ForceUnresolved]
#
# The lifted code comes from an untrusted sample. Run the results only inside an isolated VM.
[CmdletBinding()]
param(
  [ValidateSet('main', 'funcs', 'dll', 'entry', 'all')] [string]$Harness = '{default}',
  [switch]$CompileIr,
  [string]$Compare = '',
  [string[]]$RunArgs = @(),
  [switch]$FixedBase,
  [switch]$ForceUnresolved
)
$ErrorActionPreference = 'Stop'
Set-Location -LiteralPath $PSScriptRoot

function Newest([string]$Pattern, [scriptblock]$Filter = {{ $true }}) {{
  Get-ChildItem -Path $Pattern -Directory -ErrorAction SilentlyContinue | Where-Object $Filter |
    Sort-Object {{ try {{ [version]$_.Name }} catch {{ [version]'0.0' }} }} | Select-Object -Last 1
}}

# Toolchain discovery (as tests/win_verify_obj.ps1).
$LLVM = if ($env:PKB_LLVM_BIN) {{ $env:PKB_LLVM_BIN }} else {{ 'C:\\Program Files\\LLVM\\bin' }}
$Tools = @{{ 'clang.exe' = (Join-Path $LLVM 'clang.exe'); 'lld-link.exe' = (Join-Path $LLVM 'lld-link.exe');
            'llvm-dlltool.exe' = (Join-Path $LLVM 'llvm-dlltool.exe') }}
foreach ($k in @($Tools.Keys)) {{
  if (-not (Test-Path -LiteralPath $Tools[$k])) {{
    $c = Get-Command $k -ErrorAction SilentlyContinue
    if ($c) {{ $Tools[$k] = $c.Source }}
  }}
}}
$msvc = Newest 'C:\\Program Files (x86)\\Microsoft Visual Studio\\2022\\*\\VC\\Tools\\MSVC\\*'
if (-not $msvc) {{ $msvc = Newest 'C:\\Program Files\\Microsoft Visual Studio\\2022\\*\\VC\\Tools\\MSVC\\*' }}
$kit = Newest 'C:\\Program Files (x86)\\Windows Kits\\10\\Lib\\*' {{ Test-Path (Join-Path $_.FullName 'ucrt\\x64\\ucrt.lib') }}
$Paths = @{{
  'MSVC_LIB'  = if ($msvc) {{ Join-Path $msvc.FullName 'lib\\x64' }} else {{ '' }}
  'UCRT_LIB'  = if ($kit) {{ Join-Path $kit.FullName 'ucrt\\x64' }} else {{ '' }}
  'UM_LIB'    = if ($kit) {{ Join-Path $kit.FullName 'um\\x64' }} else {{ '' }}
  'PKB_LIBS'  = if ($env:PKB_LIBS) {{ $env:PKB_LIBS }} else {{ 'C:\\pkb_test\\libs' }}
  'OSSL_LIB'  = if ($env:PKB_OSSL_LIB) {{ $env:PKB_OSSL_LIB }} else {{ 'C:\\pkb_test\\ossl3\\libs' }}
  'VC10_LIB'  = 'C:\\Program Files (x86)\\Microsoft Visual Studio 10.0\\VC\\lib\\amd64'
  'SDK71_LIB' = 'C:\\Program Files\\Microsoft SDKs\\Windows\\v7.1\\Lib\\x64'
}}
function Expand([string]$Tok) {{
  foreach ($k in $Paths.Keys) {{ $Tok = $Tok.Replace('${{' + $k + '}}', $Paths[$k]) }}
  return $Tok
}}

$Steps = @(
{chr(10).join(step_lines)}
)

$wanted = if ($Harness -eq 'all') {{ @('obj', 'main', 'funcs', 'dll') }} else {{ @('obj', $Harness) }}
if ($Harness -eq 'entry') {{ $wanted = @('obj', 'main') }}
foreach ($s in $Steps) {{
  if ($wanted -notcontains $s.group) {{ continue }}
  if ($s.id -eq 'compile_ir' -and $s.optional -and -not $CompileIr -and (Test-Path lifted.obj)) {{
    Write-Host "== $($s.id): skipped (lifted.obj is in the kit; pass -CompileIr to rebuild it)"
    continue
  }}
  if ($s.id -eq 'compile_ir') {{
    $v = & $Tools['clang.exe'] --version 2>$null | Select-Object -First 1
    if ($v -notmatch 'version (\\d+)' -or [int]$Matches[1] -lt 21) {{
      throw "compile_ir needs clang 21 or newer (found: $v). Use the lifted.obj from the kit."
    }}
  }}
  $argv = @($s.argv | ForEach-Object {{ Expand $_ }})
  $exe = if ($Tools.ContainsKey($argv[0])) {{ $Tools[$argv[0]] }} else {{ $argv[0] }}
  $rest = @($argv | Select-Object -Skip 1)
  if ($argv[0] -eq 'lld-link.exe') {{
    if ($FixedBase) {{ $rest += @('/DYNAMICBASE:NO', '/BASE:0x140000000', '/FIXED') }}
    if ($ForceUnresolved) {{ $rest += @('/FORCE:UNRESOLVED') }}
    foreach ($p in $rest | Where-Object {{ $_ -like '/LIBPATH:*' }}) {{
      $dir = $p.Substring(9)
      if (-not $dir -or -not (Test-Path -LiteralPath $dir)) {{ Write-Warning "library path not found: '$dir'" }}
    }}
  }}
  Write-Host "== $($s.id): $exe $($rest -join ' ')"
  & $exe @rest
  if ($LASTEXITCODE -ne 0) {{ throw "$($s.id) failed (exit $LASTEXITCODE)" }}
}}

if ($Compare) {{
  $lifted = '{compare_exe}'
  if (-not $lifted) {{ throw '-Compare needs the main harness (this kit has none)' }}
  $env:PATH = "C:\\pkb_test\\ossl3\\dlls;C:\\pkb_test\\dlls;$env:PATH"
  $o1 = (& $Compare @RunArgs 2>&1 | Out-String); $e1 = $LASTEXITCODE
  $o2 = (& (Join-Path $PSScriptRoot $lifted) @RunArgs 2>&1 | Out-String); $e2 = $LASTEXITCODE
  if ($o1 -eq $o2 -and $e1 -eq $e2) {{ Write-Host "COMPARE=MATCH exit=$e1" }}
  else {{
    Write-Host "COMPARE=DIFF original_exit=$e1 lifted_exit=$e2"
    Write-Host '--- original'; Write-Host $o1
    Write-Host '--- lifted'; Write-Host $o2
    exit 1
  }}
}}
Write-Host 'BUILD=OK'
"""


def render_build_sh(build: Dict[str, Any]) -> str:
    default = next((h["id"] for h in build["harnesses"] if h.get("default")), "all")
    lines = []
    for s in build["steps"]["linux"]:
        lines.append(f"step {s['id']} {s['group']} {1 if s['optional'] else 0} "
                     + " ".join(_sh_token(t) for t in s["argv"]))
    funcs_exe = "harness_funcs.exe" if any(h["id"] == "funcs" for h in build["harnesses"]) else ""
    return f"""#!/usr/bin/env bash
# build.sh - generated by the PEEK-A-BOO harness kit (schema pkb-lift-build v1).
# Linux cross-build with clang-21 and lld-link-21. The Microsoft import libraries are not
# on Linux: copy them once into $PKB_WINSDK (see README.txt), for example with `xwin splat`.
#
#   PKB_WINSDK=~/winsdk ./build.sh [{default}|all] [--compile-ir] [--fixed-base] [--force-unresolved] [--smoke]
#
# The executables run on Windows only. --smoke runs `wine harness_funcs.exe --list` as a quick
# check; wine is never a verdict. The lifted code comes from an untrusted sample.
set -euo pipefail
cd "$(dirname "$0")"
HARNESS={default}; COMPILE_IR=0; LINK_EXTRA=(); SMOKE=0
for a in "$@"; do
  case "$a" in
    main|funcs|dll|entry|all) HARNESS=$a ;;
    --compile-ir) COMPILE_IR=1 ;;
    --fixed-base) LINK_EXTRA+=(/DYNAMICBASE:NO /BASE:0x140000000 /FIXED) ;;
    --force-unresolved) LINK_EXTRA+=(/FORCE:UNRESOLVED) ;;
    --smoke) SMOKE=1 ;;
    *) echo "unknown argument: $a" >&2; exit 2 ;;
  esac
done
: "${{PKB_WINSDK:?set PKB_WINSDK to your copy of the Windows import libraries (README.txt)}}"
MSVC_LIB="$PKB_WINSDK/msvc/lib/x64"; UCRT_LIB="$PKB_WINSDK/sdk/ucrt/x64"; UM_LIB="$PKB_WINSDK/sdk/um/x64"
VC10_LIB="$PKB_WINSDK/vc10/amd64"; SDK71_LIB="$PKB_WINSDK/sdk71/x64"; PKB_LIBS="$PKB_WINSDK/pkb_libs"
OSSL_LIB="$PKB_WINSDK/ossl3/libs"

# lld-link looks names up case-sensitively; some SDK libraries ship as Foo.Lib.
for d in "$MSVC_LIB" "$UCRT_LIB" "$UM_LIB" "$VC10_LIB" "$SDK71_LIB" "$PKB_LIBS"; do
  [ -d "$d" ] || continue
  for f in "$d"/*.[Ll][Ii][Bb]; do
    [ -e "$f" ] || continue
    low="$d/$(basename "$f" | tr '[:upper:]' '[:lower:]')"
    [ -e "$low" ] || ln -s "$(basename "$f")" "$low"
  done
done

want() {{ [ "$1" = obj ] || [ "$HARNESS" = all ] || [ "$HARNESS" = "$1" ] || {{ [ "$HARNESS" = entry ] && [ "$1" = main ]; }}; }}
step() {{
  local id=$1 group=$2 optional=$3; shift 3
  want "$group" || return 0
  if [ "$id" = compile_ir ] && [ "$optional" = 1 ] && [ "$COMPILE_IR" = 0 ] && [ -f lifted.obj ]; then
    echo "== $id: skipped (lifted.obj is in the kit; pass --compile-ir to rebuild it)"; return 0
  fi
  local extra=()
  [ "$1" = lld-link-21 ] && extra=("${{LINK_EXTRA[@]}}")
  echo "== $id: $* ${{extra[*]:-}}"
  "$@" ${{extra[@]+"${{extra[@]}}"}}
}}

{chr(10).join(lines)}

if [ "$SMOKE" = 1 ] && [ -n "{funcs_exe}" ] && [ -f "{funcs_exe}" ] && command -v wine >/dev/null; then
  WINEDEBUG=-all wine ./{funcs_exe} --list | head -n 20 || true
fi
echo BUILD=OK
"""


def render_readme(build: Dict[str, Any], stem: str) -> str:
    f = build["facts"]
    lines = [
        f"PEEK-A-BOO harness kit for {stem}",
        "=" * (26 + len(stem)),
        "",
        "WARNING: lifted.obj is code lifted from an uploaded, possibly hostile sample.",
        "Build anywhere, but run the executables only inside an isolated Windows x64 VM.",
        "",
        "Facts",
        f"  CRT profile    {f['crt_profile']}  (evidence: {', '.join(f['crt_profile_evidence']) or 'no CRT DLL imported'})",
        f"  entry          {f['entry_kind']}  {f.get('entry_symbol') or ''}  ({f['entry_kind_source']})",
        f"  subsystem      {f['subsystem']}   image base {f['image_base']}   relocations {'yes' if f['has_relocations'] else 'no'}",
        f"  functions      {len(f['functions'])} callable public functions",
        "",
        "Files",
    ]
    for name in build["kit"]["files"]:
        lines.append(f"  {name}")
    lines += [
        "",
        "Windows (PowerShell, LLVM + VS 2022 Build Tools + Windows SDK installed)",
        f"  powershell -NoProfile -ExecutionPolicy Bypass -File build.ps1 -Harness {next((h['id'] for h in build['harnesses'] if h.get('default')), 'all')}",
        "  powershell -NoProfile -ExecutionPolicy Bypass -File build.ps1 -Harness all",
        "",
        "Linux cross-build (clang-21, lld-link-21; Windows import libraries copied to $PKB_WINSDK)",
        "  PKB_WINSDK=~/winsdk ./build.sh all",
        "  $PKB_WINSDK/msvc/lib/x64   VC\\Tools\\MSVC\\<ver>\\lib\\x64 (VS 2022 Build Tools)",
        "  $PKB_WINSDK/sdk/ucrt/x64   Windows Kits\\10\\Lib\\<ver>\\ucrt\\x64",
        "  $PKB_WINSDK/sdk/um/x64     Windows Kits\\10\\Lib\\<ver>\\um\\x64",
        "  $PKB_WINSDK/vc10/amd64     VS 2010 VC\\lib\\amd64 (profile v100 only)",
        "  $PKB_WINSDK/sdk71/x64      Microsoft SDKs\\Windows\\v7.1\\Lib\\x64 (profile v100 only)",
        "  $PKB_WINSDK/pkb_libs       msvcr100.lib and similar project libraries (profile v100 only)",
        "",
        "Steps (Windows tool names)",
    ]
    for s in build["steps"]["windows"]:
        lines.append(f"  [{s['id']}] {s['note']}{' (optional)' if s['optional'] else ''}")
        lines.append("    " + " ".join(s["argv"]))
    lines += [
        "",
        "Running",
        "  lifted_main.exe <program arguments>       the lifted program, from its main",
        "  harness_funcs.exe --list                  every callable lifted function",
        "  harness_funcs.exe <symbol|0xVA> <tokens>  call one function",
        "  harness_dll.exe lifted.dll <export> <tokens>",
        "  harness_dll.exe --diff original.dll lifted.dll <export> <tokens>",
        "",
        "Argument tokens (one per parameter, no quoting needed in cmd, PowerShell or sh)",
        "  i8: i16: i32: i64:   signed decimal or 0x hex, sign-extended to 64 bits",
        "  u8: u16: u32: u64:   unsigned, zero-extended",
        "  f32:<d> f64:<d>      float/double bits (a float in a stack slot goes in the low half)",
        "  bits:0x<hex>         the raw 64-bit slot      v128:0x<32 hex>  a 128-bit vector slot",
        "  null                 0                        buf:<n>[:<fill>]  a zeroed heap buffer, dumped after the call",
        "  strhex:<hex>         bytes + NUL              wstrhex:<hex>    UTF-16LE bytes + 16-bit NUL",
        "",
        "Output lines start with PKB_HARNESS: fn=, ret.i64= / ret.f64= / ret.laneN=, bufN=, status=ok",
        "or status=fault code=0x... (exit code 3). A wrong argument count exits with code 2.",
        "",
    ]
    if build["warnings"]:
        lines.append("Warnings")
        lines += [f"  - {w}" for w in build["warnings"]]
        lines.append("")
    return "\n".join(lines)


# ── Driver ──────────────────────────────────────────────────


def _hex(v: Optional[int]) -> Optional[str]:
    return None if v is None else f"{v:#x}"


def _notes(rep: Optional[Dict[str, Any]]) -> List[str]:
    if not rep:
        return []
    out = []
    if rep.get("return_source") == "vote":
        out.append("return-by-vote")
    if rep.get("non_standard_regs"):
        out.append("non-standard-regs")
    for s in rep.get("state_fallback") or []:
        if isinstance(s, str) and s not in ("return-by-vote", "non-standard-registers"):
            out.append(re.sub(r"[^A-Za-z0-9_.:+-]", "_", s)[:60])
    if rep.get("raw_image_constants"):
        out.append("raw-image-constants")
    return out


def build_kit(
    out: Path,
    input_path: Path,
    record: Dict[str, Any],
    clang: Optional[str] = None,
    run=None,
) -> Dict[str, Any]:
    """Write <out>/build/ and <out>/harness-kit.zip. Returns a summary for job.json.

    `run(argv, cwd)` runs a compile check and returns its exit code (the worker
    passes its limited runner). Without `clang` no compile check is made.
    """
    build_dir = out / BUILD_DIR
    if build_dir.exists():
        for p in build_dir.iterdir():
            if p.is_file() and not p.is_symlink():
                p.unlink()
    build_dir.mkdir(mode=0o750, exist_ok=True)

    img = read_image_facts(input_path)
    ll_path = out / "clean.ll"
    if not ll_path.is_file():
        raise KitError("clean.ll is missing")
    ir = read_ir_facts(ll_path)
    report: Dict[str, Any] = {}
    rp = out / "report.json"
    if rp.is_file():
        try:
            report = json.loads(rp.read_text())
        except ValueError:
            report = {}
    rep_by_name = {f.get("name"): f for f in report.get("functions", []) if isinstance(f, dict)}

    root = record.get("root") or {}
    root_va = int(root["va"], 16) if root.get("va") else None
    opts = record.get("options") or {}
    all_functions = bool((opts.get("diagnostics") or {}).get("all_functions"))

    functions = []
    for fn in ir["functions"]:
        rep = rep_by_name.get(fn["name"])
        fn["variadic"] = bool(rep and rep.get("variadic")) or fn["ir_variadic"]
        fn["notes"] = _notes(rep) + (["variadic"] if fn["variadic"] else [])
        functions.append(fn)
    fn_names = {f["name"] for f in functions}

    crt, evidence = classify_crt([d["name"] for d in img["imports"]])
    entry_kind, kind_src = classify_entry(img, {"strategy": root.get("strategy"), "va": root_va}, all_functions)
    if img["is_dll"]:
        entry_symbol = f"sub_{img['entry_va']:x}_native"
        if entry_symbol not in fn_names:
            entry_symbol = None
    elif root_va is not None and entry_kind != "none":
        entry_symbol = f"sub_{root_va:x}_native"
    else:
        entry_symbol = None

    warnings: List[str] = []
    if crt.startswith("unsupported:"):
        warnings.append(f"{crt.split(':', 1)[1]}: only the v100 profile has an old-CRT link recipe; "
                        "no link step is generated (compile steps only)")
    if crt == "static":
        warnings.append("static CRT (/MT or no CRT DLL): a function that uses the lifted static CRT heap or stdio "
                        "may fault when called without the lifted start-up having run")
    if entry_symbol and not img["is_dll"] and entry_symbol not in fn_names:
        warnings.append(f"the root {entry_symbol} is not a public function of clean.ll; the main harness may not link")
    root_fn = next((f for f in functions if f["name"] == entry_symbol), None)
    if root_fn and entry_kind in ("main", "wmain") and len(root_fn["params"]) > 3:
        warnings.append(f"the lifted main has {len(root_fn['params'])} parameters; the main harness passes 3 "
                        "(argc, argv, envp)")
    if root_fn and entry_kind in ("winmain", "wwinmain") and len(root_fn["params"]) > 4:
        warnings.append(f"the lifted WinMain has {len(root_fn['params'])} parameters; the harness passes 4")
    if entry_kind == "entry":
        warnings.append("experimental: the root is the PE entry point; the kit links it as /ENTRY with no harness "
                        "(no Tier 2 row covers this yet)")
    if entry_kind == "main" and kind_src.startswith("user VA"):
        warnings.append("the root was chosen by VA; the main harness assumes it is main(argc, argv, envp). "
                        "Use the function harness if it is not")
    if any("raw-image-constants" in f["notes"] for f in functions):
        warnings.append("some functions use hard-coded image addresses; if the program misbehaves, "
                        "try the FixedBase link (diagnostic)")
    if ir["skipped"]:
        warnings.append(f"{len(ir['skipped'])} public function(s) left out of the function harness "
                        "(unsupported parameter or return type)")
    if not img["is_dll"] and functions:
        warnings.append("pointer arguments cannot point into the original image's data: the lifted object has "
                        "its own copy of the image at another address")
    if report.get("crt_startup", "").startswith("on"):
        warnings.append("crt_startup=on: the lifted root runs the image's own CRT start-up on its first call")

    # The import library for the system msvcrt.dll (mingw programs), from this image's own names.
    msvcrt_names = []
    if crt == "msvcrt_legacy":
        for d in img["imports"]:
            if d["name"].lower() == "msvcrt.dll":
                msvcrt_names += [n for n in d["names"]
                                 if DEF_NAME_RE.match(n) and n not in STARTUP_DEFINED_NAMES]
        msvcrt_names = sorted(set(msvcrt_names))

    have_obj = (out / "lifted.obj").is_file()
    ll_in_kit = ll_path.stat().st_size <= MAX_LL_IN_KIT

    facts = {
        "machine": "x64",
        "image_base": _hex(img["image_base"]),
        "entry_va": _hex(img["entry_va"]),
        "is_dll": img["is_dll"],
        "subsystem": img["subsystem"],
        "subsystem_id": img["subsystem_id"],
        "dynamic_base": img["dynamic_base"],
        "has_relocations": img["has_relocations"],
        "imported_dlls": [{"name": d["name"][:80], "functions": d["functions"], "delay": d["delay"]}
                          for d in img["imports"]],
        "crt_profile": crt,
        "crt_profile_evidence": [e[:80] for e in evidence],
        "crt_startup": report.get("crt_startup"),
        "crt_startup_reason": report.get("crt_startup_reason"),
        "root": {"strategy": root.get("strategy"), "va": root.get("va")},
        "entry_symbol": entry_symbol,
        "entry_kind": entry_kind,
        "entry_kind_source": kind_src,
        "wide_main": entry_kind in ("wmain", "wwinmain"),
        "exports": [],
        "linker_options": ir["linker_options"],
        "functions": [
            {"symbol": f["name"], "va": "0x" + f["name"][4:-7], "address_taken": f["address_taken"],
             "signature": {"cc": f["cc"], "ret": f["ret"],
                           "params": [{"i": "i64", "d": "f64", "f": "f32", "v": "v128", "w": "v256"}[p]
                                      for p in f["params"]],
                           "variadic": f["variadic"]},
             "notes": f["notes"]}
            for f in functions
        ],
        "skipped_functions": ir["skipped"][:200],
    }
    exports = read_def(out / "exports.def") if img["is_dll"] else []
    fns_by_sym = {f["name"]: f for f in functions}
    for ex in exports:
        safe = len(ex["name"]) <= MAX_EXPORT_NAME and "\0" not in ex["name"]
        facts["exports"].append({
            "name": ex["name"][:MAX_EXPORT_NAME], "ordinal": ex["ordinal"], "noname": ex["noname"],
            "data": ex["data"], "forwarder": ex["forwarder"], "target": ex["target"][:MAX_EXPORT_NAME],
            "callable": safe and not ex["data"] and not ex["forwarder"] and ex["target"] in fns_by_sym,
        })
    exports = [e for e in exports if len(e["name"]) <= MAX_EXPORT_NAME and "\0" not in e["name"]]
    if img["is_dll"] and not exports:
        warnings.append("no exports.def: the DLL link step needs it")

    recipe = make_recipe({**facts, "functions": functions}, have_obj, ll_in_kit, bool(msvcrt_names))
    if recipe["dropped_dlls"]:
        warnings.append("imported DLL names that are not safe on a command line were left out of the link: "
                        + ", ".join(recipe["dropped_dlls"][:5]))

    stem = re.sub(r"\.[^.]*$", "", record.get("filename") or "sample") or "sample"
    files: Dict[str, str] = {}
    main_c = render_main_harness(entry_kind, entry_symbol) if entry_symbol else None
    if main_c:
        files["harness_main.c"] = main_c
    if functions:
        files["harness_funcs.c"] = render_funcs_harness(functions, stem)
    if img["is_dll"]:
        files["harness_dll.c"] = render_dll_harness(exports, fns_by_sym, stem)
    if msvcrt_names:
        files["msvcrt_legacy.def"] = "LIBRARY msvcrt.dll\nEXPORTS\n" + "".join(f"  {n}\n" for n in msvcrt_names)

    kit_files = sorted(set(files) | {"build.json", "build.ps1", "build.sh", "README.txt"}
                       | ({"lifted.obj"} if have_obj else set())
                       | ({"exports.def"} if (out / "exports.def").is_file() else set())
                       | ({"clean.ll"} if ll_in_kit else set()))

    build: Dict[str, Any] = {
        "schema": "pkb-lift-build",
        "schema_version": 1,
        "generator": {"name": GENERATOR, "version": GENERATOR_VERSION,
                      "note": "generated by the engine from clean.ll, report.json and the PE headers "
                              "(the staged pkb-lift has no --emit-build)"},
        "tool": {"lifter": (record.get("lifter") or {}).get("binary_sha256"),
                 "lifter_commit": (record.get("lifter") or {}).get("commit"), "llvm": "21"},
        "inputs": {"image": "input.bin", "ll": "clean.ll" if ll_in_kit else "../clean.ll",
                   "report": "report.json", "def": "exports.def" if img["is_dll"] else None,
                   "object": "lifted.obj", "object_in_kit": have_obj},
        "facts": facts,
        "profile": recipe["profile"],
        "linkable": recipe["linkable"],
        "harnesses": recipe["harnesses"],
        "steps": recipe["steps"],
        "diagnostic_link_args": recipe["diagnostic_link_args"],
        "run": {"path_prefix_windows": ["C:\\pkb_test\\ossl3\\dlls", "C:\\pkb_test\\dlls"],
                "token_kinds": ["i8", "i16", "i32", "i64", "u8", "u16", "u32", "u64", "f32", "f64",
                                "bits", "v128", "null", "buf", "strhex", "wstrhex"],
                "variadic_extra": VARIADIC_EXTRA},
        "checks": {},
        "warnings": warnings,
        "kit": {"zip": KIT_ZIP, "files": kit_files},
        "sources": {"harness_main.c": main_c} if main_c else {},
    }

    for name, text in files.items():
        (build_dir / name).write_text(text)

    # Compile checks on the engine (Linux, no SDK needed: the harness files include no header).
    if clang and run:
        for name in ("harness_main.c", "harness_funcs.c", "harness_dll.c"):
            if name in files:
                obj = name[:-2] + ".obj"
                code = run([clang, *COMPILE_C, "-w", name, "-o", obj], build_dir)
                build["checks"][name] = "compiled" if code == 0 else f"failed (exit {code})"
                if code != 0:
                    warnings.append(f"{name} did not compile on the engine (clang-21 exit {code})")
                    (build_dir / obj).unlink(missing_ok=True)

    (build_dir / "build.ps1").write_text(render_build_ps1(build).replace("\n", "\r\n"))
    sh = build_dir / "build.sh"
    sh.write_text(render_build_sh(build))
    sh.chmod(0o755)
    (build_dir / "README.txt").write_text(render_readme(build, stem).replace("\n", "\r\n"))
    (build_dir / "build.json").write_text(json.dumps(build, indent=2))

    # The kit: fixed member names, regular files only.
    zip_path = out / KIT_ZIP
    tmp = zip_path.with_suffix(".zip.tmp")
    with zipfile.ZipFile(tmp, "w", compression=zipfile.ZIP_DEFLATED, compresslevel=6) as zf:
        members = [(build_dir / n, n) for n in sorted(p.name for p in build_dir.iterdir())]
        members += [(out / "lifted.obj", "lifted.obj"), (out / "exports.def", "exports.def")]
        if ll_in_kit:
            members.append((ll_path, "clean.ll"))
        for src, arc in members:
            if not src.is_file() or src.is_symlink():
                continue
            info = zipfile.ZipInfo(f"kit/{arc}", date_time=(2026, 1, 1, 0, 0, 0))
            info.external_attr = (0o755 if arc == "build.sh" else 0o644) << 16
            info.compress_type = zipfile.ZIP_DEFLATED
            with open(src, "rb") as fh, zf.open(info, "w") as dst:
                for chunk in iter(lambda: fh.read(1 << 20), b""):
                    dst.write(chunk)
    tmp.replace(zip_path)

    return {
        "crt_profile": crt,
        "entry_kind": entry_kind,
        "entry_symbol": entry_symbol,
        "functions": len(functions),
        "harnesses": [h["id"] for h in recipe["harnesses"]],
        "warnings": len(warnings),
    }


# ── The lifter's kit (pkb-lift --emit-build, section 14.3) ───


def kit_generator(emit_build: bool) -> Tuple[str, int]:
    """Name and version of the kit generator a lift will use (part of the cache key)."""
    return (LIFTER_GENERATOR, LIFTER_GENERATOR_VERSION) if emit_build else (GENERATOR, GENERATOR_VERSION)


def kit_summary(build: Dict[str, Any]) -> Dict[str, Any]:
    """The job record's `harness` summary, from a build.json."""
    facts = build.get("facts") or {}
    gen = build.get("generator") or {}
    return {
        "crt_profile": facts.get("crt_profile"),
        "entry_kind": facts.get("entry_kind"),
        "entry_symbol": facts.get("entry_symbol"),
        "functions": len(facts.get("functions") or []),
        "harnesses": [h.get("id") for h in build.get("harnesses") or [] if isinstance(h, dict)],
        "warnings": len(build.get("warnings") or []),
        "generator": gen.get("name"),
    }


def _kit_member(name: Any) -> Optional[str]:
    """`../<file>` of build.json `inputs` as a zip-root member name, else None."""
    if not isinstance(name, str) or not name.startswith("../"):
        return None
    rest = name[3:]
    if not rest or "/" in rest or "\\" in rest or rest in (".", ".."):
        return None
    return rest


def finish_lifter_kit(
    out: Path,
    record: Dict[str, Any],
    clang: Optional[str] = None,
    run=None,
    engine_warnings: Iterable[str] = (),
) -> Dict[str, Any]:
    """Fill the engine-owned fields of <out>/build/build.json and return it.

    Only `checks` (the harness compile check), `tool.lifter`, `tool.lifter_commit`
    and appended `warnings` change; facts, steps, harnesses and the sources stay
    as the lifter wrote them. The key order is kept.
    """
    build_dir = out / BUILD_DIR
    path = build_dir / "build.json"
    if not path.is_file() or path.is_symlink():
        raise KitError("the lifter wrote no build.json")
    try:
        build = json.loads(path.read_text())
    except ValueError as exc:
        raise KitError(f"build.json is not valid JSON: {exc}") from None
    if not isinstance(build, dict) or build.get("schema") != "pkb-lift-build":
        raise KitError("build.json has an unknown schema")

    warnings = build.get("warnings")
    if not isinstance(warnings, list):
        warnings = build["warnings"] = []
    warnings.extend(engine_warnings)

    lifter = record.get("lifter") or {}
    tool = build.get("tool")
    if not isinstance(tool, dict):
        tool = build["tool"] = {}
    tool["lifter"] = lifter.get("binary_sha256")
    tool["lifter_commit"] = lifter.get("commit")

    checks = build.get("checks")
    if not isinstance(checks, dict):
        checks = build["checks"] = {}
    # Compile checks on the engine (Linux, no SDK: the harness files include no header).
    # The objects go to a scratch directory so the kit stays as the lifter wrote it.
    if clang and run:
        scratch = out / ".kit-check"
        scratch.mkdir(mode=0o750, exist_ok=True)
        try:
            for name in ("harness_main.c", "harness_funcs.c", "harness_dll.c"):
                src = build_dir / name
                if not src.is_file() or src.is_symlink():
                    continue
                code = run([clang, *COMPILE_C, "-w", name, "-o", str(scratch / (name[:-2] + ".obj"))],
                           build_dir)
                checks[name] = "compiled" if code == 0 else f"failed (exit {code})"
                if code != 0:
                    warnings.append(f"{name} did not compile on the engine (clang-21 exit {code})")
        finally:
            for p in scratch.iterdir():
                p.unlink(missing_ok=True)
            scratch.rmdir()

    ll = out / "clean.ll"
    member = _kit_member((build.get("inputs") or {}).get("ll"))
    if member and ll.is_file() and ll.stat().st_size > MAX_LL_IN_KIT:
        note = (f"clean.ll ({ll.stat().st_size // (1024 * 1024)} MB) is not in the zip: download clean.ll.zst, "
                f"decompress it and put clean.ll next to the kit folder (build.json inputs.ll is ../clean.ll)")
        warnings.append(note)
        readme = build_dir / "README.txt"
        if readme.is_file() and not readme.is_symlink():
            with open(readme, "a", newline="") as fh:
                fh.write("\r\nNOTE: " + note + "\r\n")

    tmp = path.with_suffix(".json.tmp")
    tmp.write_text(json.dumps(build, indent=2) + "\n")
    tmp.replace(path)
    return build


def zip_lifter_kit(out: Path, build: Dict[str, Any]) -> Path:
    """Write <out>/harness-kit.zip for a lifter-made kit.

    Layout: every regular file of <out>/build under `kit/`, and at the zip root
    the `../<file>` inputs of build.json (clean.ll when it is MAX_LL_IN_KIT or
    less, report.json, and exports.def of a DLL), so the relative paths of
    build.json stay valid. Fixed member dates, no symlinks.
    """
    build_dir = out / BUILD_DIR
    members: List[Tuple[Path, str]] = []
    for p in sorted(build_dir.iterdir(), key=lambda q: q.name):
        if p.is_file() and not p.is_symlink():
            members.append((p, f"kit/{p.name}"))
    inputs = build.get("inputs") or {}
    for key in ("ll", "report", "def"):
        name = _kit_member(inputs.get(key))
        src = out / name if name else None
        if not src or not src.is_file() or src.is_symlink():
            continue
        if key == "ll" and src.stat().st_size > MAX_LL_IN_KIT:
            continue
        members.append((src, name))

    zip_path = out / KIT_ZIP
    tmp = zip_path.with_suffix(".zip.tmp")
    with zipfile.ZipFile(tmp, "w", compression=zipfile.ZIP_DEFLATED, compresslevel=6) as zf:
        for src, arc in members:
            info = zipfile.ZipInfo(arc, date_time=(2026, 1, 1, 0, 0, 0))
            info.external_attr = (0o755 if arc == "kit/build.sh" else 0o644) << 16
            info.compress_type = zipfile.ZIP_DEFLATED
            with open(src, "rb") as fh, zf.open(info, "w") as dst:
                for chunk in iter(lambda: fh.read(1 << 20), b""):
                    dst.write(chunk)
    tmp.replace(zip_path)
    return zip_path
