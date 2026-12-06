"""
stage_01_initial/strings_intel.py
─────────────────────────────────────────────
String extraction and indicator classification for the triage report.

Extraction: printable ASCII and UTF-16LE runs, with the file offset of the
first occurrence (so the UI can say which section a string lives in).

Classification: anchored, validated patterns per category, in the spirit of
Didier Stevens' re-search.py library (IPv4 with octet validation, domains
that must end in a real TLD, …), instead of loose substring tests such as
"contains a slash". Every string can carry several categories.

Ranking: a lightweight relevance score inspired by Mandiant's StringSifter
(which ranks strings by analyst relevance with a learned model). Here the
score is heuristic: category weight, length, character mix, and penalties for
well-known benign values (certificate authorities, XML namespaces, …) and for
code-byte noise. No model, no network.
"""

from __future__ import annotations

import base64
import binascii
import math
import re
from collections import Counter
from typing import Any, Dict, Iterable, List, Optional, Sequence, Tuple

MIN_STRING_LEN = 4
MAX_ALL = 2000          # strings returned in "all"
MAX_PER_CATEGORY = 200  # per category in "interesting"
MAX_RANKED = 300        # indicators returned in "ranked"

# ── Extraction ───────────────────────────────────────────────
_ASCII_RE = re.compile(rb"[\x20-\x7E]{%d,}" % MIN_STRING_LEN)
_WIDE_RE = re.compile(rb"(?:[\x20-\x7E]\x00){%d,}" % MIN_STRING_LEN)


def extract_strings(raw: bytes) -> Tuple[List[Tuple[str, int, str]], int, int]:
    """Return ([(string, first_offset, encoding)], ascii_count, wide_count).

    Order follows the file; duplicates keep their first offset.
    """
    found: Dict[str, Tuple[int, str]] = {}
    ascii_count = wide_count = 0
    for m in _ASCII_RE.finditer(raw):
        ascii_count += 1
        s = m.group().decode("ascii")
        found.setdefault(s, (m.start(), "ascii"))
    for m in _WIDE_RE.finditer(raw):
        wide_count += 1
        s = m.group().decode("utf-16-le", errors="replace")
        found.setdefault(s, (m.start(), "utf-16le"))
    items = sorted(((s, off, enc) for s, (off, enc) in found.items()), key=lambda t: t[1])
    return items, ascii_count, wide_count


# ── Category patterns ────────────────────────────────────────
_OCTET = r"(?:25[0-5]|2[0-4]\d|1\d\d|[1-9]?\d)"
IPV4_RE = re.compile(rf"(?<![\d.]){_OCTET}(?:\.{_OCTET}){{3}}(?::\d{{1,5}})?(?![\d.])")

URL_RE = re.compile(r"\b(?:https?|ftps?|wss?|smb|file)://[^\s\"'<>`{}|^\\]{2,}", re.I)

# TLDs: generic, popular abuse-prone and country codes. Ambiguous extensions
# that are also TLDs and common in binaries (.dll is not a TLD, but .zip,
# .mov, .py, .sh, .exe-like collisions are) are left out on purpose.
_TLDS = (
    "com|net|org|info|biz|edu|gov|mil|int|io|co|me|tv|cc|ws|us|uk|de|fr|ru|su|cn|jp|kr|in|br|"
    "nl|it|es|pl|ua|by|kz|ir|tr|vn|id|th|tw|hk|sg|au|ca|ch|se|no|fi|dk|cz|ro|hu|at|be|pt|gr|il|"
    "za|mx|ar|cl|eu|asia|xyz|top|site|online|club|live|icu|tk|ml|ga|cf|gq|pw|onion|bit|app|dev|"
    "cloud|link|space|website|tech|store|shop|ly|so|to|am|fm|gg|in"
)
DOMAIN_RE = re.compile(
    rf"(?<![\w.@-])(?:[a-z0-9](?:[a-z0-9-]{{0,61}}[a-z0-9])?\.)+(?:{_TLDS})(?![\w-])(?::\d{{1,5}})?",
    re.I,
)

EMAIL_RE = re.compile(r"(?<![\w.%+-])[A-Za-z0-9._%+-]{1,64}@(?:[A-Za-z0-9-]{1,63}\.)+[A-Za-z]{2,24}(?![\w-])")

_PATH_CHAR = r"[^\\/:*?\"<>|\r\n\t]"
WIN_PATH_RE = re.compile(rf"(?<![A-Za-z])[A-Za-z]:\\(?:{_PATH_CHAR}+\\)*{_PATH_CHAR}*")
UNC_PATH_RE = re.compile(rf"\\\\[A-Za-z0-9._$-]+(?:\\{_PATH_CHAR}+)+")
ENV_PATH_RE = re.compile(rf"%[A-Za-z_][A-Za-z0-9_()]*%(?:\\{_PATH_CHAR}*)+", re.I)
NT_PATH_RE = re.compile(r"\\(?:\?\?|Device|BaseNamedObjects|GLOBAL\?\?|DosDevices|KnownDlls|Sessions)\\[^\s\"<>|]+", re.I)
SYSDIR_PATH_RE = re.compile(
    rf"(?<![\w\\])(?:system32|syswow64|appdata|programdata|temp|startup|drivers|windows|users)\\(?:{_PATH_CHAR}+\\)*{_PATH_CHAR}+",
    re.I,
)
UNIX_PATH_RE = re.compile(r"(?<![\w/])/(?:usr|etc|bin|sbin|tmp|var|home|opt|proc|dev|lib|root|mnt)(?:/[\w.\-+@]+)+")
PDB_RE = re.compile(r"[^\s\"<>|]*\.pdb\b", re.I)

_HIVES = r"HKEY_(?:LOCAL_MACHINE|CURRENT_USER|CLASSES_ROOT|USERS|CURRENT_CONFIG|PERFORMANCE_DATA)|HKLM|HKCU|HKCR|HKU|HKCC"
REGISTRY_RE = re.compile(rf"(?<![\w])(?:{_HIVES})(?:\\[^\\\r\n\"]+)+|(?<![\w])(?:{_HIVES})(?![\w\\])", re.I)
REGISTRY_HIVELESS_RE = re.compile(
    r"(?<![\w\\])(?:SOFTWARE|SYSTEM)\\(?:Microsoft|Policies|Classes|CurrentControlSet|ControlSet00\d|Wow6432Node|Clients)\\[^\r\n\"]+",
    re.I,
)
REGISTRY_NT_RE = re.compile(r"\\Registry\\(?:Machine|User)\\[^\r\n\"]+", re.I)

FILE_NAME_RE = re.compile(
    r"(?<![\w\\/.-])[\w\-.]{1,64}\.(?:exe|dll|sys|scr|bat|cmd|ps1|psm1|vbs|vbe|js|jse|wsf|hta|lnk|msi|jar|cpl|ocx|drv|tmp|dat|bin|ini|cfg|log|db)(?![\w])",
    re.I,
)

COMMAND_RE = re.compile(
    r"\b(?:cmd(?:\.exe)?\s+/[ckq]|powershell(?:\.exe)?|pwsh(?:\.exe)?|-(?:enc|encodedcommand|nop|noprofile|w\s+hidden|windowstyle\s+hidden|exec(?:utionpolicy)?\s+bypass)\b|"
    r"rundll32(?:\.exe)?|regsvr32(?:\.exe)?|mshta(?:\.exe)?|[wc]script(?:\.exe)?|schtasks(?:\.exe)?\s+/|vssadmin(?:\.exe)?\s+delete|bcdedit(?:\.exe)?|"
    r"wbadmin(?:\.exe)?|wevtutil(?:\.exe)?\s+cl|certutil(?:\.exe)?\s+-(?:urlcache|decode)|bitsadmin(?:\.exe)?\s+/transfer|"
    r"net(?:1)?(?:\.exe)?\s+(?:user|localgroup|stop|start|use|share|view)|netsh(?:\.exe)?\s+|sc(?:\.exe)?\s+(?:create|config|start|stop|delete)\b|"
    r"reg(?:\.exe)?\s+(?:add|delete|query|save)\b|taskkill(?:\.exe)?\s+/|wmic(?:\.exe)?\s+|whoami(?:\.exe)?|attrib\s+\+[hs]|icacls\s+|cipher(?:\.exe)?\s+/w|"
    r"ping\s+-n\s+\d|timeout\s+/t|del\s+/[fqs]|copy\s+/y)",
    re.I,
)

USER_AGENT_RE = re.compile(r"\bMozilla/\d\.\d\s*\(|\b(?:curl|wget|python-requests|Go-http-client)/[\d.]+", re.I)

BASE64_RE = re.compile(r"^(?:[A-Za-z0-9+/]{4}){10,}(?:[A-Za-z0-9+/]{2}==|[A-Za-z0-9+/]{3}=)?$")

GUID_RE = re.compile(r"\{?[0-9A-Fa-f]{8}-[0-9A-Fa-f]{4}-[0-9A-Fa-f]{4}-[0-9A-Fa-f]{4}-[0-9A-Fa-f]{12}\}?")

# ── Suspicious Windows APIs (by behaviour) ───────────────────
SUSPICIOUS_APIS: Dict[str, Sequence[str]] = {
    "injection": (
        "VirtualAllocEx", "VirtualProtectEx", "WriteProcessMemory", "ReadProcessMemory", "CreateRemoteThread",
        "CreateRemoteThreadEx", "NtCreateThreadEx", "RtlCreateUserThread", "QueueUserAPC", "NtQueueApcThread",
        "SetThreadContext", "GetThreadContext", "NtUnmapViewOfSection", "ZwUnmapViewOfSection", "NtMapViewOfSection",
        "NtWriteVirtualMemory", "NtAllocateVirtualMemory", "SuspendThread", "ResumeThread", "OpenProcess",
        "NtOpenProcess", "CreateToolhelp32Snapshot", "Process32First", "Process32Next", "Thread32First",
        "Module32First", "SetWindowsHookEx", "SetWinEventHook",
    ),
    "anti_analysis": (
        "IsDebuggerPresent", "CheckRemoteDebuggerPresent", "NtQueryInformationProcess", "ZwQueryInformationProcess",
        "OutputDebugString", "NtSetInformationThread", "GetTickCount", "GetTickCount64", "QueryPerformanceCounter",
        "NtQuerySystemInformation", "FindWindow", "GetSystemFirmwareTable", "IsProcessorFeaturePresent", "NtDelayExecution",
    ),
    "persistence": (
        "RegSetValueEx", "RegCreateKeyEx", "RegOpenKeyEx", "RegDeleteKey", "RegDeleteValue", "CreateService",
        "OpenSCManager", "ChangeServiceConfig", "StartService", "StartServiceCtrlDispatcher", "CopyFile", "MoveFileEx",
    ),
    "execution": (
        "WinExec", "ShellExecute", "ShellExecuteEx", "CreateProcess", "CreateProcessAsUser", "CreateProcessWithToken",
        "CreateProcessWithLogon", "LoadLibrary", "LoadLibraryEx", "LdrLoadDll", "GetProcAddress", "LdrGetProcedureAddress",
    ),
    "network": (
        "InternetOpen", "InternetOpenUrl", "InternetConnect", "InternetReadFile", "HttpOpenRequest", "HttpSendRequest",
        "URLDownloadToFile", "URLDownloadToCacheFile", "WinHttpOpen", "WinHttpConnect", "WinHttpSendRequest",
        "WSAStartup", "socket", "connect", "send", "recv", "gethostbyname", "getaddrinfo", "DnsQuery",
    ),
    "credentials_privilege": (
        "AdjustTokenPrivileges", "LookupPrivilegeValue", "OpenProcessToken", "DuplicateToken", "DuplicateTokenEx",
        "ImpersonateLoggedOnUser", "LogonUser", "CredEnumerate", "CredRead", "LsaRetrievePrivateData",
        "SamConnect", "MiniDumpWriteDump",
    ),
    "crypto": (
        "CryptAcquireContext", "CryptEncrypt", "CryptDecrypt", "CryptGenKey", "CryptImportKey", "CryptDeriveKey",
        "CryptCreateHash", "BCryptEncrypt", "BCryptDecrypt", "BCryptGenerateSymmetricKey", "CryptStringToBinary",
        "CryptUnprotectData",
    ),
    "surveillance": (
        "GetAsyncKeyState", "GetKeyState", "GetKeyboardState", "GetForegroundWindow", "GetWindowText",
        "BitBlt", "GetDC", "OpenClipboard", "GetClipboardData", "RegisterRawInputDevices",
    ),
}
_API_GROUP = {name.lower(): group for group, names in SUSPICIOUS_APIS.items() for name in names}

# Values that show up in almost every signed PE: rank them down, never drop.
_BENIGN_HINTS = (
    "microsoft.com", "w3.org", "xmlsoap.org", "verisign", "digicert", "symantec", "thawte", "globalsign",
    "sectigo", "comodo", "usertrust", "entrust", "godaddy", "letsencrypt", "schemas.microsoft",
    "ocsp.", "crl.", "Microsoft Corporation", "Washington", "Redmond", "openxmlformats.org",
)

# Present in nearly every MSVC binary (CRT start-up, security cookie, fast
# fail): listed, but ranked down and tagged "common".
_CRT_COMMON_APIS = {
    "isprocessorfeaturepresent", "queryperformancecounter", "isdebuggerpresent", "getprocaddress",
    "loadlibraryexw", "loadlibraryexa", "gettickcount", "gettickcount64", "outputdebugstringw",
    "outputdebugstringa", "getmodulehandlew", "terminateprocess", "unhandledexceptionfilter",
}
_SYSTEM_DLL_RE = re.compile(
    r"^(?:api-ms-win-|ext-ms-win-|vcruntime|msvcp|msvcr|ucrtbase|kernel32|kernelbase|ntdll|user32|advapi32|gdi32|"
    r"ws2_32|shell32|ole32|oleaut32|msvcrt|comctl32|crypt32|wininet|winhttp|bcrypt|rpcrt4|shlwapi|version|imm32|"
    r"secur32|iphlpapi|dbghelp|psapi|setupapi|winmm|mscoree|sechost|combase)",
    re.I,
)


# Maintainer addresses that statically linked libraries embed in every binary
# built with them (OpenSSL, zlib, GNU libraries): provenance, not indicators.
_LIBRARY_EMAIL_RE = re.compile(
    r"@(?:openssl\.org|gzip\.org|alumni\.caltech\.edu|gnu\.org|fsf\.org|cryptopp\.com|libpng\.org)$",
    re.I,
)


def _is_common(value: str, category: str) -> bool:
    if category == "emails":
        return bool(_LIBRARY_EMAIL_RE.search(value))
    if category == "suspicious_apis":
        return value.lower() in _CRT_COMMON_APIS
    if category == "file_names":
        return bool(_SYSTEM_DLL_RE.match(value))
    return False


CATEGORY_WEIGHT = {
    "urls": 90,
    "commands": 88,
    "ip_addresses": 85,
    "user_agents": 82,
    "registry_keys": 78,
    "pdb_paths": 74,
    "suspicious_apis": 70,
    "emails": 68,
    "domains": 64,
    "file_paths": 60,
    "encoded": 48,
    "file_names": 42,
    "guids": 20,
}

CATEGORIES = tuple(CATEGORY_WEIGHT)


def _api_group(s: str) -> Optional[str]:
    name = s.strip()
    if not re.fullmatch(r"[A-Za-z_][A-Za-z0-9_]{2,63}", name):
        return None
    lowered = name.lower()
    for candidate in (lowered, lowered[:-1] if lowered[-1:] in ("a", "w") else lowered):
        if candidate in _API_GROUP:
            return _API_GROUP[candidate]
    return None


def _version_like(ip: str) -> bool:
    """1.0.0.0, 6.1.0.0, 2.5.29.37 (OIDs): common in PEs, rarely an address."""
    host = ip.split(":", 1)[0]
    a, b, c, d = (int(x) for x in host.split("."))
    if a == 0 and b == 0 and c == 0 and d == 0:
        return False  # 0.0.0.0 is meaningful (bind-all)
    if a <= 9 and c == 0 and d == 0:
        return True
    if (a, b) in ((1, 2), (1, 3), (2, 5), (2, 16)):  # ASN.1 OID arcs (1.3.101.110 = X25519, 2.5.29.x, …)
        return True
    return False


def _ip_tags(ip: str) -> List[str]:
    host = ip.split(":", 1)[0]
    a, b, *_ = (int(x) for x in host.split("."))
    if a == 10 or (a == 172 and 16 <= b <= 31) or (a == 192 and b == 168):
        return ["private"]
    if a == 127:
        return ["loopback"]
    if a == 0:
        return ["any"]
    return ["public"]


def _looks_like_code_noise(s: str) -> bool:
    """x64 prologue/epilogue byte runs ("AQAPRQVH", "UAWAVAUATVWSH", "D$0H")."""
    if len(s) > 24:
        return False
    letters = sum(ch.isalpha() for ch in s)
    if letters < len(s) * 0.5:
        return True
    if not re.search(r"[aeiouy]", s, re.I) and len(s) <= 12:
        return True
    if re.fullmatch(r"(?:[A-Z][A-Z@\\^_$])+[A-Z]?", s) and len(s) <= 16:
        return True
    return False


def _shannon(s: str) -> float:
    if not s:
        return 0.0
    counts = Counter(s)
    n = len(s)
    return -sum(c / n * math.log2(c / n) for c in counts.values())


def _strip_trailing(value: str) -> str:
    return value.rstrip(".,;:)]}'\"")


def classify(s: str) -> Dict[str, List[str]]:
    """Return {category: [matched values]} for one extracted string."""
    hits: Dict[str, List[str]] = {}

    def add(cat: str, values: Iterable[str]) -> None:
        vals = [v for v in (x.strip() for x in values) if v]
        if vals:
            bucket = hits.setdefault(cat, [])
            for v in vals:
                if v not in bucket:
                    bucket.append(v)

    urls = [_strip_trailing(m.group()) for m in URL_RE.finditer(s)]
    add("urls", urls)
    add("ip_addresses", [m.group() for m in IPV4_RE.finditer(s) if not _version_like(m.group())])
    add("emails", [m.group() for m in EMAIL_RE.finditer(s)])

    domains = []
    email_hosts = {e.split("@", 1)[1].lower() for e in hits.get("emails", [])}
    for m in DOMAIN_RE.finditer(s):
        d = m.group().lower()
        if d in email_hosts or any(d in u.lower() for u in urls):
            continue
        labels = d.split(":", 1)[0].split(".")
        # "lg.hk", "u.id": short code-byte collisions, not hosts.
        if len(d) < 6 or len(labels[0]) < 2 or max(len(x) for x in labels[:-1]) < 3:
            continue
        domains.append(d)
    add("domains", domains)

    paths = [m.group() for rx in (WIN_PATH_RE, UNC_PATH_RE, ENV_PATH_RE, NT_PATH_RE, SYSDIR_PATH_RE, UNIX_PATH_RE) for m in rx.finditer(s)]
    paths = [p.rstrip() for p in paths if len(p) >= 4]
    pdbs = [m.group() for m in PDB_RE.finditer(s)]
    add("pdb_paths", pdbs)
    add("file_paths", [p for p in paths if p not in pdbs])

    add("registry_keys", [m.group() for rx in (REGISTRY_RE, REGISTRY_HIVELESS_RE, REGISTRY_NT_RE) for m in rx.finditer(s)])
    if "file_paths" not in hits and "pdb_paths" not in hits and "urls" not in hits:
        add("file_names", [m.group() for m in FILE_NAME_RE.finditer(s)])
    if COMMAND_RE.search(s):
        add("commands", [s])
    if USER_AGENT_RE.search(s):
        add("user_agents", [s])
    group = _api_group(s)
    if group:
        add("suspicious_apis", [s.strip()])
    if len(s) >= 40 and BASE64_RE.match(s) and len(set(s)) >= 10:
        try:
            base64.b64decode(s, validate=True)
            add("encoded", [s])
        except (binascii.Error, ValueError):
            pass
    add("guids", [m.group() for m in GUID_RE.finditer(s)])
    return hits


def score(value: str, category: str) -> int:
    """Heuristic analyst relevance, 0–100 (StringSifter-style ranking, no model)."""
    base = CATEGORY_WEIGHT.get(category, 10)
    lowered = value.lower()
    if any(h.lower() in lowered for h in _BENIGN_HINTS):
        base -= 45
    if category == "ip_addresses":
        tags = _ip_tags(value)
        base += 5 if "public" in tags else -10
    if category == "file_paths" and re.search(r"\\(?:temp|appdata|startup|programdata|public)\\", lowered):
        base += 8
    if category == "registry_keys" and re.search(r"\\(?:run|runonce|services|winlogon|image file execution options|appinit_dlls)\b", lowered):
        base += 12
    if category == "commands" and re.search(r"-enc|hidden|bypass|vssadmin|shadows|bcdedit|wevtutil", lowered):
        base += 8
    if _is_common(value, category):
        base -= 30
    if len(value) > 160:
        base -= 6
    return max(0, min(100, base))


def analyze_strings(
    raw: bytes,
    sections: Optional[Sequence[Dict[str, Any]]] = None,
    imports: Optional[Sequence[Dict[str, Any]]] = None,
) -> Dict[str, Any]:
    """Full strings section of the triage report.

    Keeps the original keys (total_count, ascii_count, wide_count, interesting,
    all) and adds: ranked indicators with offset/section/encoding/score, and
    per-category counts.
    """
    items, ascii_count, wide_count = extract_strings(raw)
    ranges = []
    for sec in sections or ():
        try:
            start = int(str(sec.get("raw_offset", "0")), 16) if isinstance(sec.get("raw_offset"), str) else int(sec.get("raw_offset", 0))
            size = int(sec.get("raw_size", 0))
        except (TypeError, ValueError):
            continue
        if size:
            ranges.append((start, start + size, sec.get("name", "?")))

    def section_of(offset: int) -> Optional[str]:
        for start, end, name in ranges:
            if start <= offset < end:
                return name
        return "overlay" if ranges and offset >= max(e for _, e, _ in ranges) else None

    interesting: Dict[str, List[str]] = {cat: [] for cat in CATEGORIES}
    ranked: List[Dict[str, Any]] = []
    seen_ranked = set()
    kept: List[str] = []
    noise = 0

    for s, offset, enc in items:
        hits = classify(s)
        if not hits and _looks_like_code_noise(s):
            noise += 1
            continue
        kept.append(s)
        for cat, values in hits.items():
            for v in values:
                if v not in interesting[cat]:
                    interesting[cat].append(v)
                key = (cat, v)
                if key in seen_ranked:
                    continue
                seen_ranked.add(key)
                tags = _ip_tags(v) if cat == "ip_addresses" else ([_api_group(v)] if cat == "suspicious_apis" else [])
                if _is_common(v, cat):
                    tags = [*tags, "common"]
                ranked.append({
                    "value": v,
                    "category": cat,
                    "score": score(v, cat),
                    "offset": offset,
                    "encoding": enc,
                    "section": section_of(offset),
                    "tags": [t for t in tags if t],
                })

    # Imported APIs are stronger evidence than a bare string: add them with
    # their DLL, scored a little higher.
    for imp in imports or ():
        dll = imp.get("dll") or imp.get("name") or ""
        for fn in imp.get("functions", []) or []:
            name = fn.get("name") if isinstance(fn, dict) else fn
            if not name or not isinstance(name, str):
                continue
            group = _api_group(name)
            if not group:
                continue
            if name not in interesting["suspicious_apis"]:
                interesting["suspicious_apis"].append(name)
            key = ("suspicious_apis", name)
            existing = next((r for r in ranked if (r["category"], r["value"]) == key), None)
            if existing:
                existing["tags"] = sorted(set(existing["tags"]) | {"imported"})
                existing["score"] = min(100, existing["score"] + 6)
                existing["dll"] = dll
            else:
                seen_ranked.add(key)
                ranked.append({
                    "value": name, "category": "suspicious_apis", "score": min(100, score(name, "suspicious_apis") + 6),
                    "offset": None, "encoding": "import", "section": None,
                    "tags": [group, "imported", *(["common"] if _is_common(name, "suspicious_apis") else [])], "dll": dll,
                })

    ranked.sort(key=lambda r: (-r["score"], r["offset"] if r["offset"] is not None else 1 << 62))
    return {
        "total_count": len(items),
        "ascii_count": ascii_count,
        "wide_count": wide_count,
        "noise_filtered": noise,
        "counts": {cat: len(v) for cat, v in interesting.items()},
        "interesting": {cat: v[:MAX_PER_CATEGORY] for cat, v in interesting.items()},
        "ranked": ranked[:MAX_RANKED],
        "all": kept[:MAX_ALL],
    }
