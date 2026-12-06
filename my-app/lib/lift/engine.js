// Server-only client for the analysis engine's lift API
// (LIFTER_INTEGRATION_SPEC.md 5.1). The bearer token comes from
// ENGINE_TOKEN_FILE (a Docker secret), never from the browser.
import { readFileSync } from "fs";

export class EngineError extends Error {
  constructor(message, status = 502, details = null) {
    super(message);
    this.status = status;
    this.details = details;
  }
}

export function engineUrl() {
  return (
    process.env.ANALYSIS_ENGINE_URL ||
    (process.env.NODE_ENV === "production" ? "http://analysis-engine:3002" : "http://localhost:3002")
  ).replace(/\/+$/, "");
}

export function engineToken() {
  const tokenFile = process.env.ENGINE_TOKEN_FILE;
  if (!tokenFile) {
    throw new EngineError("ENGINE_TOKEN_FILE is not set; cannot authenticate to the analysis engine.", 500);
  }
  const token = readFileSync(tokenFile, "utf8").trim();
  if (token.length < 32) {
    throw new EngineError("Engine token in ENGINE_TOKEN_FILE is shorter than 32 characters.", 500);
  }
  return token;
}

function headers(role, extra = {}) {
  return {
    Authorization: `Bearer ${engineToken()}`,
    "X-User-Role": role === "admin" ? "admin" : "user",
    ...extra,
  };
}

async function call(path, { method = "GET", role = "user", body, timeoutMs = 30000 } = {}) {
  let res;
  try {
    res = await fetch(`${engineUrl()}${path}`, {
      method,
      headers: headers(role),
      body,
      signal: AbortSignal.timeout(timeoutMs),
      cache: "no-store",
    });
  } catch (err) {
    throw new EngineError(`Analysis engine unreachable: ${err?.cause?.code || err?.name || "error"}`, 503);
  }
  return res;
}

async function json(res) {
  const text = await res.text();
  try {
    return text ? JSON.parse(text) : {};
  } catch {
    throw new EngineError(`Engine returned invalid JSON (status ${res.status}).`, 502);
  }
}

/** POST /jobs. Returns {job_id, state, cached}. */
export async function engineSubmitLift({ buffer, filename, options, role, hints, externMap }) {
  const form = new FormData();
  form.append("binary", new Blob([buffer], { type: "application/octet-stream" }), "input.bin");
  form.append("options", JSON.stringify(options));
  if (hints) form.append("hints", new Blob([hints]), "hints.jsonl");
  if (externMap) form.append("extern_map", new Blob([externMap]), "extern.map");
  void filename; // the client file name is never sent to the engine
  const res = await call("/jobs", { method: "POST", role, body: form, timeoutMs: 120000 });
  const data = await json(res);
  if (res.status !== 202) {
    throw new EngineError(data?.error || `Engine refused the lift (status ${res.status}).`, res.status === 400 ? 400 : 502, data?.details || null);
  }
  return data;
}

export async function engineGetLift(engineJobId) {
  const res = await call(`/jobs/${encodeURIComponent(engineJobId)}`);
  if (res.status === 404) return null;
  if (!res.ok) throw new EngineError(`Engine status ${res.status}`, 502);
  return json(res);
}

export async function engineLiftEvents(engineJobId, after = 0) {
  const res = await call(`/jobs/${encodeURIComponent(engineJobId)}/events?after=${Number(after) || 0}`);
  if (res.status === 404) return null;
  if (!res.ok) throw new EngineError(`Engine status ${res.status}`, 502);
  return json(res);
}

/** Streams one artifact. Returns the fetch Response (caller consumes body). */
export async function engineArtifact(engineJobId, name) {
  const res = await call(`/jobs/${encodeURIComponent(engineJobId)}/artifacts/${encodeURIComponent(name)}`, {
    timeoutMs: 15 * 60 * 1000,
  });
  if (!res.ok) throw new EngineError(`Engine artifact ${name}: status ${res.status}`, 502);
  return res;
}

export async function engineDeleteLift(engineJobId) {
  const res = await call(`/jobs/${encodeURIComponent(engineJobId)}`, { method: "DELETE" });
  if (res.status === 404) return { deleted: true };
  return json(res);
}

let healthCache = { at: 0, value: null };

/** GET /health (no token), cached for 30 s. */
export async function engineHealth() {
  if (Date.now() - healthCache.at < 30000 && healthCache.value) return healthCache.value;
  try {
    const res = await fetch(`${engineUrl()}/health`, { signal: AbortSignal.timeout(5000), cache: "no-store" });
    const value = res.ok ? await res.json() : null;
    healthCache = { at: Date.now(), value };
    return value;
  } catch {
    healthCache = { at: Date.now(), value: null };
    return null;
  }
}
