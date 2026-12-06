"""API auth, path safety (D1, D2), /jobs endpoints, and the worker state machine
with a fake lifter (LIFTER_INTEGRATION_SPEC.md section 9)."""

import io
import json
import os
import stat
import struct
import uuid
from pathlib import Path

import pytest

from conftest import TOKEN, XCPT4
import shutil

from orchestrator import jobs, lift_args, lift_cache, lift_worker, main

AUTH = {"Authorization": f"Bearer {TOKEN}"}
needs_xcpt4 = pytest.mark.skipif(not XCPT4.is_file(), reason="xcpt4.exe not on this host")


@pytest.fixture
def client():
    main.app.config["TESTING"] = True
    return main.app.test_client()


def tiny_pe(machine=0x8664) -> bytes:
    data = bytearray(0x200)
    data[0:2] = b"MZ"
    struct.pack_into("<I", data, 0x3C, 0x80)
    data[0x80:0x84] = b"PE\0\0"
    struct.pack_into("<H", data, 0x84, machine)
    return bytes(data)


# ── Auth (D2) ───────────────────────────────────────────────


def test_health_needs_no_token(client):
    r = client.get("/health")
    assert r.status_code == 200 and r.json["status"] == "ok"
    assert "token" not in json.dumps(r.json).lower()


@pytest.mark.parametrize("headers", [{}, {"Authorization": "Bearer wrong"},
                                     {"Authorization": TOKEN}, {"Authorization": f"Basic {TOKEN}"}])
def test_protected_routes_need_the_token(client, headers):
    assert client.post("/analyze", json={}, headers=headers).status_code == 401
    assert client.post("/jobs", headers=headers).status_code == 401
    assert client.get(f"/jobs/{uuid.uuid4()}", headers=headers).status_code == 401


def test_missing_token_file_fails_closed(client, monkeypatch):
    monkeypatch.setenv("ENGINE_TOKEN_FILE", "/nonexistent/token")
    assert client.get(f"/jobs/{uuid.uuid4()}", headers=AUTH).status_code == 503


# ── Path safety (D1) ────────────────────────────────────────


@pytest.mark.parametrize("name", ["../../app/config/pipeline.yaml", "/etc/passwd", "..\\..\\x.exe", None])
def test_analyze_never_uses_client_filename(client, monkeypatch, name):
    seen = {}

    def fake_pipeline(path):
        seen["path"] = Path(path)
        return {}

    monkeypatch.setattr(main, "execute_pipeline", fake_pipeline)
    monkeypatch.setattr(main, "get_cached", lambda sha: None)
    monkeypatch.setattr(main, "store_cache", lambda sha, report: None)
    import base64
    body = {"binary_b64": base64.b64encode(b"MZ" + os.urandom(64)).decode(), "filename": name}
    r = client.post("/analyze", json=body, headers=AUTH)
    assert r.status_code == 200
    assert seen["path"].name == "sample.bin"
    assert seen["path"].parent.name.startswith("pe_")
    assert "/" not in r.json["meta"]["filename"] and ".." not in r.json["meta"]["filename"]


@pytest.mark.parametrize("bad", ["../etc", "..", "x", str(uuid.uuid1()), "%2e%2e", str(uuid.uuid4()) + "/.."])
def test_job_dir_rejects_non_uuid4(bad):
    with pytest.raises(jobs.JobNotFound):
        jobs.job_dir(bad)


def test_safe_path_refuses_escape():
    with pytest.raises(PermissionError):
        jobs.safe_path("..", "etc")


def test_unknown_artifact_names_rejected(client):
    for name in ["../job.json", "input.bin", "clean.ll", "job.json"]:
        r = client.get(f"/jobs/{uuid.uuid4()}/artifacts/{name}", headers=AUTH)
        assert r.status_code == 404


# ── /jobs submit ────────────────────────────────────────────


def submit(client, data: bytes, options=None, filename="../../evil.exe", headers=AUTH, **files):
    form = {"binary": (io.BytesIO(data), filename)}
    if options is not None:
        form["options"] = json.dumps(options)
    for field, content in files.items():
        form[field] = (io.BytesIO(content), field)
    return client.post("/jobs", data=form, headers=headers, content_type="multipart/form-data")


def test_x86_rejected_for_lifting(client):
    r = submit(client, tiny_pe(machine=0x14C))
    assert r.status_code == 400 and "x64" in r.json["details"][0]


def test_non_pe_rejected(client):
    assert submit(client, b"\x7fELF" + b"\0" * 100).status_code == 400


def test_bad_options_rejected(client):
    r = submit(client, tiny_pe(), {"advanced": {"dump_ir": True}})
    assert r.status_code == 400


def test_diagnostics_need_admin_role(client):
    r = submit(client, tiny_pe(), {"diagnostics": {"all_functions": True}})
    assert r.status_code == 400


@needs_xcpt4
def test_submit_stores_fixed_names(client):
    r = submit(client, XCPT4.read_bytes(), {"profile": "standard"},
               hints=b'{"a":1}\n\n{"b":2}\n', extern_map=b"0x1400010a0 puts\n")
    assert r.status_code == 202
    job_id = r.json["job_id"]
    path = jobs.job_dir(job_id)
    assert sorted(p.name for p in path.iterdir()) == ["extern.map", "hints.jsonl", "input.bin", "job.json", "out"]
    record = client.get(f"/jobs/{job_id}", headers=AUTH).json
    assert record["state"] == "queued"
    assert record["filename"] == "evil.exe"
    assert record["uploads"] == ["extern_map", "hints"]
    assert record["options"]["advanced"]["max_iterations"] == 10
    # Cancel while queued: the API takes the claim itself.
    r = client.delete(f"/jobs/{job_id}", headers=AUTH)
    assert r.json["state"] == "cancelled"
    assert not (path / "input.bin").exists()
    assert client.delete(f"/jobs/{job_id}", headers=AUTH).json["deleted"] is True
    assert not path.exists()


@needs_xcpt4
@pytest.mark.parametrize("field,content", [("hints", b"not json\n"), ("extern_map", b"0x1 bad name!\n"),
                                           ("extern_map", b"0x1 a\n" * 50000)])
def test_bad_uploads_rejected(client, field, content):
    assert submit(client, XCPT4.read_bytes(), **{field: content}).status_code == 400


# ── Worker state machine with a fake lifter ─────────────────

FAKE_LIFTER = r'''#!/usr/bin/env python3
import json, sys
from pathlib import Path
args = sys.argv[1:]
out = Path(args[args.index("-o") + 1])
events = Path(args[args.index("--event-jsonl") + 1])
mode = (Path(args[0]).parent / "fake_mode").read_text().strip()
def ev(seq, kind, payload=None):
    with open(events, "a") as fh:
        fh.write(json.dumps({"seq": seq, "kind": kind, "payload": payload or {}}) + "\n")
ev(1, "run_started", {"input": args[0]})
ev(2, "late_discovery_round_started", {"round": 1})
print("LIFT_REPORT functions=253 no_signature=0 crt_startup=auto:off", file=sys.stderr)
if mode == "ok":
    out.write_text("define void @sub_140002000_native() {\n  ret void\n}\n")
    ev(3, "run_done", {"status": "success", "output_file": str(out)})
    sys.exit(0)
if mode == "fail":
    ev(3, "run_done", {"status": "failed", "exit_code": 1, "reason": "failed to load PE input"})
    sys.exit(1)
if mode == "nodone":
    sys.exit(0)
sys.exit(int(mode))
'''


@pytest.fixture(autouse=True)
def empty_cache():
    shutil.rmtree(lift_cache.cache_root(), ignore_errors=True)
    yield


@pytest.fixture
def fake_lifter(tmp_path, monkeypatch):
    script = tmp_path / "fake-pkb-lift"
    script.write_text(FAKE_LIFTER)
    script.chmod(script.stat().st_mode | stat.S_IXUSR)
    monkeypatch.setattr(lift_args, "LIFTER_BIN", str(script))
    return script


@needs_xcpt4
@pytest.mark.parametrize(
    "mode,state,code",
    [("ok", "completed", None), ("fail", "failed", "lift_error"), ("124", "failed", "timeout"),
     ("137", "failed", "killed"), ("nodone", "failed", "no_run_done"), ("3", "failed", "exit_3")],
)
def test_worker_states(client, fake_lifter, mode, state, code):
    r = submit(client, XCPT4.read_bytes(), {"entry": {"mode": "pe_entry"}})
    job_id = r.json["job_id"]
    path = jobs.job_dir(job_id)
    (path / "fake_mode").write_text(mode)
    assert jobs.try_claim(path, "test")
    lift_worker.run_job(path)
    record = jobs.read_job(path)
    assert record["state"] == state
    assert (record["error"] or {}).get("code") == code
    assert record["root"] == {"strategy": "pe_entry", "va": "0x14000429c", "warning": None}
    assert record["lift_report"]["functions"] == 253
    assert record["progress"]["phase"] == "late_discovery" and record["progress"]["round"] == 1
    if mode == "fail":
        assert record["error"]["reason"] == "failed to load PE input"
    if state == "completed":
        names = {a["name"] for a in record["artifacts"]}
        # The harness kit is on by default; lifted.obj comes with it when clang-21 is installed.
        expected = {"clean.ll.zst", "lift.log", "build.json", "harness-kit.zip"}
        if shutil.which("clang-21"):
            expected.add("lifted.obj")
        assert names == expected
        assert record["harness"]["entry_kind"] == "entry"
        r = client.get(f"/jobs/{job_id}/artifacts/clean.ll.zst", headers=AUTH)
        assert r.status_code == 200 and r.data[:4] == b"\x28\xb5\x2f\xfd"
        ev = client.get(f"/jobs/{job_id}/events?after=1", headers=AUTH).json
        assert [e["seq"] for e in ev["events"]] == [2, 3]
        assert ev["events"][-1]["payload"]["output_file"] == "clean.ll"
    client.delete(f"/jobs/{job_id}", headers=AUTH)


# ── Dedup (D6) ──────────────────────────────────────────────

V = {"lifter_sha256": "a" * 64, "llvm": "1:21.1.8"}


def test_cache_key_covers_options_uploads_and_versions():
    base = lift_cache.cache_key("b" * 64, "o" * 64, [], V)
    assert base == lift_cache.cache_key("b" * 64, "o" * 64, [], dict(V))
    assert base != lift_cache.cache_key("b" * 64, "p" * 64, [], V)
    assert base != lift_cache.cache_key("c" * 64, "o" * 64, [], V)
    assert base != lift_cache.cache_key("b" * 64, "o" * 64, ["h" * 64], V)
    assert base != lift_cache.cache_key("b" * 64, "o" * 64, [], {**V, "llvm": "1:21.1.9"})
    assert base != lift_cache.cache_key("b" * 64, "o" * 64, [], {**V, "lifter_sha256": "d" * 64})


@needs_xcpt4
def test_completed_lift_is_reused_only_for_same_options(client, fake_lifter):
    r = submit(client, XCPT4.read_bytes(), {"entry": {"mode": "pe_entry"}})
    first = r.json["job_id"]
    path = jobs.job_dir(first)
    (path / "fake_mode").write_text("ok")
    assert jobs.try_claim(path, "test")
    lift_worker.run_job(path)
    assert jobs.read_job(path)["state"] == "completed"

    r = submit(client, XCPT4.read_bytes(), {"entry": {"mode": "pe_entry"}})
    assert r.json == {"job_id": r.json["job_id"], "state": "completed", "cached": True}
    hit = client.get(f"/jobs/{r.json['job_id']}", headers=AUTH).json
    assert hit["job_id"] != first and hit["cached_from"] == first
    assert hit["lift_report"]["functions"] == 253
    got = client.get(f"/jobs/{hit['job_id']}/artifacts/clean.ll.zst", headers=AUTH)
    assert got.status_code == 200

    r = submit(client, XCPT4.read_bytes(), {"entry": {"mode": "pe_entry"}, "profile": "fast"})
    assert r.json["state"] == "queued" and r.json["cached"] is False

    # Failed lifts are never cached.
    other = submit(client, XCPT4.read_bytes(), {"entry": {"mode": "pe_entry"}, "profile": "thorough"})
    p = jobs.job_dir(other.json["job_id"])
    (p / "fake_mode").write_text("fail")
    jobs.try_claim(p, "test")
    lift_worker.run_job(p)
    again = submit(client, XCPT4.read_bytes(), {"entry": {"mode": "pe_entry"}, "profile": "thorough"})
    assert again.json["state"] == "queued"


# ── The lifter's kit (--emit-build, section 14.3) ───────────

KIT_FIXTURE = Path(__file__).resolve().parent / "fixtures" / "harness" / "stack_args.emit_build"

FAKE_EMIT_LIFTER = r'''#!/usr/bin/env python3
import json, shutil, sys
from pathlib import Path
args = sys.argv[1:]
if args == ["--help-hidden"]:
    print("  --emit-build=<dir>   - Write build.json ...")
    print("  --emit-build-object-in-kit   - With --emit-build ...")
    sys.exit(0)
out = Path(args[args.index("-o") + 1])
events = Path(args[args.index("--event-jsonl") + 1])
Path(args[args.index("--report") + 1]).write_text(json.dumps({"version": 1, "functions": []}))
with open(events, "a") as fh:
    fh.write(json.dumps({"seq": 1, "kind": "run_started", "payload": {}}) + "\n")
out.write_text("define void @sub_140002000_native() {\n  ret void\n}\n")
kit = [a.split("=", 1)[1] for a in args if a.startswith("--emit-build=")]
if kit:
    shutil.copytree(@KIT@, kit[0])
with open(events, "a") as fh:
    fh.write(json.dumps({"seq": 2, "kind": "run_done", "payload": {"status": "success"}}) + "\n")
print("LIFT_REPORT functions=1", file=sys.stderr)
'''


@pytest.fixture
def emit_lifter(tmp_path, monkeypatch):
    script = tmp_path / "fake-pkb-lift-emit"
    script.write_text(FAKE_EMIT_LIFTER.replace("@KIT@", repr(str(KIT_FIXTURE))))
    script.chmod(script.stat().st_mode | stat.S_IXUSR)
    monkeypatch.setattr(lift_args, "LIFTER_BIN", str(script))
    monkeypatch.delenv("PKB_KIT_GENERATOR", raising=False)
    return script


def test_kit_flags_probe_and_override(emit_lifter, fake_lifter, monkeypatch):
    from orchestrator import healthcheck

    monkeypatch.setattr(lift_args, "LIFTER_BIN", str(emit_lifter))
    assert healthcheck.lifter_kit_flags() == {"emit_build": True, "emit_build_object": True}
    monkeypatch.setenv("PKB_KIT_GENERATOR", "engine")
    assert healthcheck.lifter_kit_flags() == {"emit_build": False, "emit_build_object": False}
    monkeypatch.delenv("PKB_KIT_GENERATOR")
    # A lifter without --emit-build (the fake lifter fails on --help-hidden): the fallback.
    monkeypatch.setattr(lift_args, "LIFTER_BIN", str(fake_lifter))
    assert healthcheck.lifter_kit_flags() == {"emit_build": False, "emit_build_object": False}
    monkeypatch.setattr(lift_args, "LIFTER_BIN", "/nonexistent/pkb-lift")
    assert healthcheck.emit_build_available() is False


def test_health_reports_emit_build(client, emit_lifter):
    assert client.get("/health").json["emit_build"] is True


def test_cache_key_covers_the_kit_generator(emit_lifter, fake_lifter, monkeypatch):
    base = lift_cache.cache_key("b" * 64, "o" * 64, [], {**V, "kit_generator": "pkb-lift/1"})
    assert base != lift_cache.cache_key("b" * 64, "o" * 64, [], {**V, "kit_generator": "peekaboo-web-kit/2"})
    monkeypatch.setattr(lift_args, "LIFTER_BIN", str(emit_lifter))
    assert lift_cache.tool_versions()["kit_generator"] == "pkb-lift/1"
    monkeypatch.setattr(lift_args, "LIFTER_BIN", str(fake_lifter))
    assert lift_cache.tool_versions()["kit_generator"].startswith("peekaboo-web-kit/")


@needs_xcpt4
def test_worker_packages_the_lifters_kit(client, emit_lifter):
    import zipfile

    r = submit(client, XCPT4.read_bytes(), {"entry": {"mode": "pe_entry"}})
    job_id = r.json["job_id"]
    path = jobs.job_dir(job_id)
    assert jobs.try_claim(path, "test")
    lift_worker.run_job(path)
    record = jobs.read_job(path)
    assert record["state"] == "completed", record.get("error")
    assert record["argv"][-2 if shutil.which("clang-21") else -1].startswith("--emit-build=out/build")
    assert ("--emit-build-object-in-kit" in record["argv"]) == bool(shutil.which("clang-21"))
    assert record["kit_generator"] == {"name": "pkb-lift", "version": 1}
    assert record["harness"]["generator"] == "pkb-lift" and record["harness"]["entry_kind"] == "main"
    build = client.get(f"/jobs/{job_id}/artifacts/build.json", headers=AUTH).json
    assert build["tool"]["lifter"] == record["lifter"].get("binary_sha256")
    assert build["facts"] == json.loads((KIT_FIXTURE / "build.json").read_text())["facts"]
    with zipfile.ZipFile(path / "out" / "harness-kit.zip") as zf:
        names = set(zf.namelist())
    assert {"clean.ll", "report.json", "kit/build.json", "kit/harness_main.c"} <= names
    assert "kit/clean.ll" not in names
    assert ("kit/lifted.obj" in names) == bool(shutil.which("clang-21"))
    assert not (path / "out" / ".kit-check").exists()
    client.delete(f"/jobs/{job_id}", headers=AUTH)


@needs_xcpt4
@pytest.mark.skipif(not shutil.which("clang-21"), reason="clang-21 not installed")
def test_lifter_kit_object_is_also_the_lifted_obj_artifact(client, emit_lifter):
    r = submit(client, XCPT4.read_bytes(), {"entry": {"mode": "pe_entry"}})
    path = jobs.job_dir(r.json["job_id"])
    assert jobs.try_claim(path, "test")
    lift_worker.run_job(path)
    record = jobs.read_job(path)
    assert "lifted.obj" in {a["name"] for a in record["artifacts"]}
    assert (path / "out/lifted.obj").samefile(path / "out/build/lifted.obj")
    client.delete(f"/jobs/{r.json['job_id']}", headers=AUTH)
