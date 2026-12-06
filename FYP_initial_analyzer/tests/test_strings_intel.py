"""String indicator classification, ranking and the entropy profile."""

import os

from stages.stage_01_initial.entropy import entropy_profile, shannon
from stages.stage_01_initial.strings_intel import analyze_strings, classify, extract_strings


def cats(s):
    return classify(s)


# ── True positives ─────────────────────────────────────────
def test_urls_and_trailing_punctuation():
    hits = cats('GET "http://evil.example.ru/gate.php?id=1",')
    assert hits["urls"] == ["http://evil.example.ru/gate.php?id=1"]
    assert "domains" not in hits  # the URL host is not repeated as a domain


def test_ipv4_validated_with_port():
    assert cats("connect 185.220.101.4:443")["ip_addresses"] == ["185.220.101.4:443"]
    assert "ip_addresses" not in cats("999.1.1.1")


def test_version_and_oid_are_not_ips():
    for s in ("1.0.0.0", "6.1.0.0", "1.3.6.1", "2.5.29.37", "1.3.101.110"):
        assert "ip_addresses" not in cats(s), s


def test_windows_unc_env_nt_paths():
    assert cats(r"C:\Users\Public\svc.exe")["file_paths"] == [r"C:\Users\Public\svc.exe"]
    assert cats(r"\\10.0.0.5\share\drop.bin")["file_paths"]
    assert cats(r"%APPDATA%\Microsoft\upd.exe")["file_paths"]
    assert cats(r"\Device\HarddiskVolume1\x")["file_paths"]
    assert cats(r"system32\drivers\etc\hosts")["file_paths"]


def test_slash_alone_is_not_a_path():
    for s in ("a/b c/d", "text/html", "1/2/3", "</div>"):
        assert "file_paths" not in cats(s), s


def test_pdb_is_its_own_category():
    hits = cats(r"D:\build\agent\Release\loader.pdb")
    assert hits["pdb_paths"] == [r"D:\build\agent\Release\loader.pdb"]
    assert "file_paths" not in hits


def test_registry_full_abbreviated_hiveless():
    assert cats(r"HKEY_CURRENT_USER\Software\Microsoft\Windows\CurrentVersion\Run")["registry_keys"]
    assert cats(r"HKLM\SYSTEM\CurrentControlSet\Services\x")["registry_keys"]
    assert cats(r"Software\Microsoft\Windows\CurrentVersion\RunOnce")["registry_keys"]
    assert cats(r"\Registry\Machine\Software\Foo")["registry_keys"]


def test_domains_need_real_tld_and_skip_dll_names():
    assert cats("update.badcdn.xyz")["domains"] == ["update.badcdn.xyz"]
    hits = cats("kernel32.dll")
    assert "domains" not in hits
    assert hits["file_names"] == ["kernel32.dll"]


def test_commands_user_agents_emails():
    assert cats("powershell -nop -w hidden -enc SQBFAFgA")["commands"]
    assert cats("vssadmin delete shadows /all /quiet")["commands"]
    assert cats("Mozilla/5.0 (Windows NT 10.0; Win64; x64)")["user_agents"]
    assert cats("ops@mail.example.com")["emails"] == ["ops@mail.example.com"]


def test_suspicious_api_suffixes():
    assert cats("CreateRemoteThread")["suspicious_apis"]
    assert cats("RegSetValueExW")["suspicious_apis"]
    assert "suspicious_apis" not in cats("CreateRemoteThreadingHelper")


def test_base64_blob():
    blob = "TVqQAAMAAAAEAAAA//8AALgAAAAAAAAAQAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAgAAAAA4fug4AtAnNIbgBTM0h"
    assert cats(blob)["encoded"] == [blob]
    assert "encoded" not in cats("AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA")  # low entropy


# ── Extraction, ranking, noise ─────────────────────────────
def test_extract_ascii_and_wide_with_offsets():
    raw = b"\x00\x00http://a.example.com/x\x00\x00\x00" + "C:\\Temp\\z.exe".encode("utf-16-le") + b"\x00\x00"
    items, a, w = extract_strings(raw)
    by = {s: (off, enc) for s, off, enc in items}
    assert by["http://a.example.com/x"] == (2, "ascii")
    assert by["C:\\Temp\\z.exe"][1] == "utf-16le"
    assert a >= 1 and w == 1


def test_analyze_ranks_noise_sections_and_imports():
    raw = (
        b"AQAPRQVH\x00UAWAVAUATVWSH\x00"  # x64 prologue noise
        + b"\x00" * 16 + b"http://185.220.101.4/payload\x00"
        + b"verisign.com\x00Hello world message\x00"
    )
    sections = [{"name": ".text", "raw_offset": "0x0", "raw_size": 32}, {"name": ".rdata", "raw_offset": "0x20", "raw_size": 400}]
    imports = [{"dll": "KERNEL32.dll", "functions": [{"name": "VirtualAllocEx"}, {"name": "ExitProcess"}]}]
    out = analyze_strings(raw, sections, imports)
    assert out["noise_filtered"] == 2
    assert "AQAPRQVH" not in out["all"]
    top = out["ranked"][0]
    assert top["category"] == "urls" and top["section"] == ".rdata"
    benign = next(r for r in out["ranked"] if r["value"] == "verisign.com")
    assert benign["score"] < 40
    api = next(r for r in out["ranked"] if r["value"] == "VirtualAllocEx")
    assert "imported" in api["tags"] and api["dll"] == "KERNEL32.dll"
    assert out["counts"]["suspicious_apis"] == 1
    for key in ("total_count", "ascii_count", "wide_count", "interesting", "all"):
        assert key in out  # the original report keys are kept


# ── Entropy ────────────────────────────────────────────────
def test_shannon_bounds():
    assert shannon(b"\x00" * 1024) == 0.0
    assert shannon(bytes(range(256)) * 4) == 8.0


def test_entropy_profile_regions():
    raw = b"\x00" * 8192 + os.urandom(16384) + b"A" * 8192
    prof = entropy_profile(raw, points=64)
    assert prof["file_size"] == len(raw)
    assert prof["block_size"] == 512
    assert len(prof["points"]) == 64
    assert prof["points"][0][1] == 0.0
    assert len(prof["high_regions"]) == 1
    region = prof["high_regions"][0]
    assert region["start"] == 8192 and region["end"] == 8192 + 16384
    assert entropy_profile(b"")["points"] == []


def test_crt_boilerplate_ranked_down_but_kept():
    out = analyze_strings(b"\x00IsProcessorFeaturePresent\x00CreateRemoteThread\x00api-ms-win-crt-heap-l1-1-0.dll\x00")
    by = {r["value"]: r for r in out["ranked"]}
    assert "common" in by["IsProcessorFeaturePresent"]["tags"]
    assert by["CreateRemoteThread"]["score"] > by["IsProcessorFeaturePresent"]["score"]
    assert "common" in by["api-ms-win-crt-heap-l1-1-0.dll"]["tags"]


def test_short_domain_collisions_rejected():
    for s in ("lg.hk", "h.ar", "u.id", "ab.co"):
        assert "domains" not in cats(s), s
    assert cats("cdn.ab.co")["domains"] == ["cdn.ab.co"]


def test_tool_timeout_kills_process_group(tmp_path):
    """A launcher whose worker outlives it must not be left running."""
    import subprocess
    import time

    import pytest

    from stages.stage_01_initial.runner import _run_tool

    marker = tmp_path / "worker.pid"
    script = tmp_path / "launcher.sh"
    script.write_text(f"#!/bin/sh\nsleep 30 &\necho $! > {marker}\nwait\n")
    script.chmod(0o755)
    with pytest.raises(subprocess.TimeoutExpired):
        _run_tool([str(script)], timeout=1)
    pid = int(marker.read_text())
    time.sleep(0.2)
    with pytest.raises(ProcessLookupError):
        os.kill(pid, 0)


def test_library_maintainer_emails_are_common():
    raw = b"\x00appro@openssl.org\x00jloup@gzip.org\x00attacker@evil-mail.ru\x00"
    out = analyze_strings(raw, [], {})
    by_value = {r["value"]: r for r in out["ranked"]}
    assert "common" in by_value["appro@openssl.org"]["tags"]
    assert "common" in by_value["jloup@gzip.org"]["tags"]
    assert "common" not in by_value["attacker@evil-mail.ru"]["tags"]
    assert by_value["attacker@evil-mail.ru"]["score"] > by_value["appro@openssl.org"]["score"]
