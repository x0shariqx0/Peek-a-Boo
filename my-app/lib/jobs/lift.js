// Lift jobs on the web side (LIFTER_INTEGRATION_SPEC.md section 6).
//
// A job document carries `lift`:
//   { requested, state, engineJobId, options, optionsHash, cached, progress,
//     root, pe, liftReport, error, warnings, lifter, timeoutS, uploads,
//     submittedAt, startedAt, finishedAt, durationS,
//     artifacts: [{name, size, sha256, gridfsId}], irFileId, eventsFileId }
// state: queued | submitting | running | cancelling | importing |
//        completed | failed | cancelled | rejected
//
// One server-side poller per active lift follows the engine job (backoff from
// 2 s to 15 s), imports the artifacts into GridFS when it completes, builds
// the IR function index, archives the events, then deletes the engine job.
import crypto from "crypto";
import { Readable, Transform } from "stream";
import { pipeline } from "stream/promises";
import { createZstdDecompress } from "zlib";
import { getCollection, getGridFSBucket } from "@/lib/database/mongodb";
import { ARTIFACTS, isArtifactName } from "@/lib/lift/artifacts";
import { IrIndexer } from "@/lib/lift/ir";
import { ACTIVE_LIFT_STATES, TERMINAL_LIFT_STATES } from "@/lib/lift/progress";
import {
  EngineError,
  engineArtifact,
  engineDeleteLift,
  engineGetLift,
  engineLiftEvents,
  engineSubmitLift,
} from "@/lib/lift/engine";

export const LIFT_MAX_IN_FLIGHT = 2;
export const LIFT_MAX_PER_DAY = 20;
const POLL_MIN_MS = 2000;
const POLL_MAX_MS = 15000;
const MAX_CONSECUTIVE_ENGINE_ERRORS = 40;
const IR_SLICE_MAX_LINES = 5000;
const LOG_HEAD_TAIL_LINES = 2000;

const globalForLift = globalThis;
const pollers = globalForLift.__peekabooLiftPollers || (globalForLift.__peekabooLiftPollers = new Map());

async function jobs() {
  return getCollection("jobs");
}

function nowIso() {
  return new Date().toISOString();
}

async function setLift(jobId, fields) {
  const $set = { updatedAt: nowIso() };
  for (const [k, v] of Object.entries(fields)) $set[`lift.${k}`] = v;
  const col = await jobs();
  await col.updateOne({ id: jobId }, { $set });
}

// ── Public view ─────────────────────────────────────────────

/** The lift fields a browser may see (no GridFS ids, no engine ids). */
export function publicLift(lift) {
  if (!lift) return null;
  return {
    requested: Boolean(lift.requested),
    state: lift.state,
    options: lift.options || null,
    optionsHash: lift.optionsHash || null,
    cached: Boolean(lift.cached),
    progress: lift.progress || null,
    root: lift.root || null,
    pe: lift.pe || null,
    liftReport: lift.liftReport || null,
    harness: lift.harness || null,
    error: lift.error || null,
    warnings: lift.warnings || [],
    lifter: lift.lifter || null,
    timeoutS: lift.timeoutS || null,
    uploads: lift.uploads || [],
    submittedAt: lift.submittedAt || null,
    startedAt: lift.startedAt || null,
    finishedAt: lift.finishedAt || null,
    durationS: lift.durationS ?? null,
    artifacts: (lift.artifacts || []).map(({ name, size, sha256 }) => ({ name, size, sha256 })),
    hasIr: Boolean(lift.irFileId),
  };
}

// ── Quotas (D4) ─────────────────────────────────────────────

/** At most 2 lifts in flight and 20 per day per user; admins are exempt. */
export async function checkLiftQuota(userId, role, pending = 0) {
  if (role === "admin") return { ok: true };
  const col = await jobs();
  const inFlight = await col.countDocuments({
    userId,
    "lift.requested": true,
    "lift.state": { $in: [...ACTIVE_LIFT_STATES] },
  });
  if (inFlight + pending >= LIFT_MAX_IN_FLIGHT) {
    return { ok: false, message: `At most ${LIFT_MAX_IN_FLIGHT} lifts may run at once. Wait for one to finish.` };
  }
  const since = new Date(Date.now() - 24 * 3600 * 1000).toISOString();
  const today = await col.countDocuments({
    userId,
    "lift.requested": true,
    "lift.state": { $ne: "rejected" },
    createdAt: { $gte: since },
  });
  if (today + pending >= LIFT_MAX_PER_DAY) {
    return { ok: false, message: `Daily lift quota reached (${LIFT_MAX_PER_DAY} per 24 hours).` };
  }
  return { ok: true };
}

// S14: uploads that passed the quota check but are not stored yet. The
// reservation is taken before the first await, so parallel uploads of one
// user see each other. Per process, like the rate limiter.
const pendingLifts = new Map();

/**
 * Check the quota and hold a slot until the job is stored. Call release()
 * once the job is in the database (or the upload failed).
 */
export async function reserveLiftQuota(userId, role) {
  if (role === "admin") return { ok: true, release() {} };
  const pending = pendingLifts.get(userId) || 0;
  pendingLifts.set(userId, pending + 1);
  let released = false;
  const release = () => {
    if (released) return;
    released = true;
    const left = (pendingLifts.get(userId) || 1) - 1;
    if (left > 0) pendingLifts.set(userId, left);
    else pendingLifts.delete(userId);
  };
  try {
    const quota = await checkLiftQuota(userId, role, pending);
    if (!quota.ok) release();
    return { ...quota, release };
  } catch (error) {
    release();
    throw error;
  }
}

// ── Submit and poll ─────────────────────────────────────────

/** Submit the lift to the engine, then start following it. Never throws. */
export async function submitLiftJob(jobId, { buffer, options, role, hints, externMap }) {
  try {
    await setLift(jobId, { state: "submitting" });
    const res = await engineSubmitLift({ buffer, options, role, hints, externMap });
    await setLift(jobId, {
      engineJobId: res.job_id,
      state: res.state === "completed" ? "running" : "queued",
      cached: Boolean(res.cached),
      submittedAt: nowIso(),
    });
    pollLiftJob(jobId);
  } catch (err) {
    const details = err instanceof EngineError && err.details ? err.details : null;
    await setLift(jobId, {
      state: "failed",
      finishedAt: nowIso(),
      error: {
        code: err instanceof EngineError && err.status === 400 ? "rejected_by_engine" : "submit_failed",
        reason: [err.message, ...(details || [])].join(" ").slice(0, 500),
      },
    });
  }
}

function sleep(ms) {
  return new Promise((r) => setTimeout(r, ms));
}

/** Start (once per process) a poller for the job's engine lift. */
export function pollLiftJob(jobId) {
  if (pollers.has(jobId)) return pollers.get(jobId);
  const run = followLift(jobId)
    .catch((err) => console.error(`[lift ${jobId}] poller crashed:`, err))
    .finally(() => pollers.delete(jobId));
  pollers.set(jobId, run);
  return run;
}

async function followLift(jobId) {
  const col = await jobs();
  let delay = POLL_MIN_MS;
  let errors = 0;
  let lastKey = "";
  for (;;) {
    const job = await col.findOne({ id: jobId }, { projection: { lift: 1, userId: 1 } });
    const lift = job?.lift;
    if (!lift?.engineJobId || TERMINAL_LIFT_STATES.has(lift.state)) return;

    let rec;
    try {
      rec = await engineGetLift(lift.engineJobId);
      errors = 0;
    } catch (err) {
      errors += 1;
      if (errors >= MAX_CONSECUTIVE_ENGINE_ERRORS) {
        await setLift(jobId, {
          state: "failed",
          finishedAt: nowIso(),
          error: { code: "engine_unreachable", reason: err.message },
        });
        return;
      }
      await sleep(POLL_MAX_MS);
      continue;
    }
    if (!rec) {
      await setLift(jobId, {
        state: "failed",
        finishedAt: nowIso(),
        error: { code: "engine_job_lost", reason: "the engine no longer knows this lift" },
      });
      return;
    }

    const progress = rec.progress
      ? { phase: rec.progress.phase ?? null, round: rec.progress.round ?? null, seq: rec.progress.last_seq ?? null }
      : null;
    const fields = {
      progress,
      root: rec.root || null,
      pe: rec.pe ? { isDll: rec.pe.is_dll, imageBase: rec.pe.image_base, entryVa: rec.pe.entry_va } : null,
      warnings: rec.warnings || [],
      lifter: rec.lifter || null,
      timeoutS: rec.options?.advanced?.timeout_s ?? null,
      startedAt: rec.started_at ? new Date(rec.started_at * 1000).toISOString() : null,
      cached: Boolean(rec.cached),
    };
    if (rec.state === "running" && lift.state !== "cancelling") fields.state = "running";

    if (["completed", "failed", "cancelled"].includes(rec.state)) {
      await finishLift(jobId, job.userId, rec, fields);
      return;
    }
    await setLift(jobId, fields);

    const key = JSON.stringify([rec.state, progress]);
    delay = key !== lastKey ? POLL_MIN_MS : Math.min(Math.round(delay * 1.5), POLL_MAX_MS);
    lastKey = key;
    await sleep(delay);
  }
}

async function finishLift(jobId, userId, rec, fields) {
  const done = {
    ...fields,
    liftReport: rec.lift_report || null,
    harness: rec.harness || null,
    finishedAt: rec.finished_at ? new Date(rec.finished_at * 1000).toISOString() : nowIso(),
    durationS: rec.duration_s ?? null,
  };
  try {
    await setLift(jobId, { ...done, state: "importing" });
    const imported = await importArtifacts(jobId, userId, rec);
    const eventsFileId = await archiveEvents(jobId, userId, rec.job_id);
    if (rec.state === "completed") {
      const irFileId = await buildIrIndex(jobId, userId, imported);
      await setLift(jobId, { ...done, state: "completed", artifacts: imported, irFileId, eventsFileId, error: null });
    } else {
      await setLift(jobId, {
        ...done,
        state: rec.state,
        artifacts: imported,
        eventsFileId,
        error: rec.error ? { code: rec.error.code, reason: rec.error.reason } : null,
      });
    }
    await engineDeleteLift(rec.job_id).catch(() => {});
  } catch (err) {
    console.error(`[lift ${jobId}] import failed:`, err);
    await setLift(jobId, {
      ...done,
      state: "failed",
      error: { code: "import_failed", reason: String(err.message || err).slice(0, 300) },
    });
  }
}

// ── GridFS import ───────────────────────────────────────────

function hashingLimiter(limit, name) {
  const hash = crypto.createHash("sha256");
  let size = 0;
  const t = new Transform({
    transform(chunk, _enc, cb) {
      size += chunk.length;
      if (size > limit) return cb(new Error(`${name} exceeds the ${limit} byte cap`));
      hash.update(chunk);
      cb(null, chunk);
    },
  });
  t.result = () => ({ size, sha256: hash.digest("hex") });
  return t;
}

async function deleteGridFile(bucket, id) {
  try {
    await bucket.delete(id);
  } catch {
    // already gone
  }
}

async function importArtifacts(jobId, userId, rec) {
  const bucket = await getGridFSBucket();
  const out = [];
  for (const a of rec.artifacts || []) {
    if (!isArtifactName(a.name)) continue;
    const res = await engineArtifact(rec.job_id, a.name);
    const limiter = hashingLimiter(ARTIFACTS[a.name].maxBytes, a.name);
    const upload = bucket.openUploadStream(`lift/${jobId}/${a.name}`, {
      metadata: { userId, jobId, type: "lift-artifact", name: a.name, savedAt: nowIso() },
    });
    try {
      await pipeline(Readable.fromWeb(res.body), limiter, upload);
    } catch (err) {
      await deleteGridFile(bucket, upload.id);
      throw err;
    }
    const { size, sha256 } = limiter.result();
    if (a.sha256 && a.sha256 !== sha256) {
      await deleteGridFile(bucket, upload.id);
      throw new Error(`${a.name}: sha256 mismatch after transfer`);
    }
    out.push({ name: a.name, size, sha256, gridfsId: upload.id });
  }
  return out;
}

async function archiveEvents(jobId, userId, engineJobId) {
  const lines = [];
  let after = 0;
  for (let page = 0; page < 200; page += 1) {
    const res = await engineLiftEvents(engineJobId, after).catch(() => null);
    if (!res?.events?.length) break;
    for (const e of res.events) lines.push(JSON.stringify(e));
    after = res.last_seq;
    if (res.events.length < 500) break;
  }
  if (!lines.length) return null;
  const bucket = await getGridFSBucket();
  const upload = bucket.openUploadStream(`lift/${jobId}/events.jsonl`, {
    metadata: { userId, jobId, type: "lift-events", savedAt: nowIso() },
  });
  await pipeline(Readable.from([Buffer.from(lines.join("\n") + "\n")]), upload);
  return upload.id;
}

/** Decompress clean.ll.zst into GridFS and index its functions (byte offsets). */
async function buildIrIndex(jobId, userId, imported) {
  const zst = imported.find((a) => a.name === "clean.ll.zst");
  if (!zst) return null;
  const bucket = await getGridFSBucket();
  const indexer = new IrIndexer();
  const tap = new Transform({
    transform(chunk, _enc, cb) {
      indexer.push(chunk);
      cb(null, chunk);
    },
  });
  const upload = bucket.openUploadStream(`lift/${jobId}/clean.ll`, {
    metadata: { userId, jobId, type: "lift-ir", savedAt: nowIso() },
  });
  try {
    await pipeline(bucket.openDownloadStream(zst.gridfsId), createZstdDecompress(), tap, upload);
  } catch (err) {
    await deleteGridFile(bucket, upload.id);
    throw err;
  }
  const { functions, totalBytes, totalLines } = indexer.finish();
  const col = await getCollection("lift_ir_index");
  await col.replaceOne(
    { jobId },
    { jobId, userId, irFileId: upload.id, totalBytes, totalLines, functions, createdAt: nowIso() },
    { upsert: true }
  );
  return upload.id;
}

// ── Reads for the routes ────────────────────────────────────

async function readGridText(id, { start, end, maxBytes = 64 * 1024 * 1024 } = {}) {
  const bucket = await getGridFSBucket();
  const opts = start !== undefined ? { start, end } : undefined;
  const chunks = [];
  let size = 0;
  for await (const chunk of bucket.openDownloadStream(id, opts)) {
    size += chunk.length;
    if (size > maxBytes) throw new Error("file too large to read inline");
    chunks.push(chunk);
  }
  return Buffer.concat(chunks).toString("utf8");
}

export function findArtifact(job, name) {
  return (job?.lift?.artifacts || []).find((a) => a.name === name) || null;
}

/** A GridFS download stream for one imported artifact (or null). */
export async function openArtifactStream(job, name) {
  const a = findArtifact(job, name);
  if (!a) return null;
  const bucket = await getGridFSBucket();
  return { artifact: a, stream: bucket.openDownloadStream(a.gridfsId) };
}

/** The harness kit's build.json (facts, profile, steps), or null. */
export async function readLiftBuild(job) {
  const a = findArtifact(job, "build.json");
  if (!a) return null;
  return JSON.parse(await readGridText(a.gridfsId, { maxBytes: 16 * 1024 * 1024 }));
}

export async function readLiftReport(job) {
  const a = findArtifact(job, "report.json");
  if (!a) return null;
  return JSON.parse(await readGridText(a.gridfsId));
}

/** First and last 2,000 lines of lift.log. */
export async function readLiftLogHeadTail(job) {
  const a = findArtifact(job, "lift.log");
  if (!a) return null;
  const lines = (await readGridText(a.gridfsId, { maxBytes: 32 * 1024 * 1024 })).split("\n");
  if (lines.length && lines[lines.length - 1] === "") lines.pop();
  if (lines.length <= LOG_HEAD_TAIL_LINES * 2) {
    return { totalLines: lines.length, head: lines, tail: [], omitted: 0 };
  }
  return {
    totalLines: lines.length,
    head: lines.slice(0, LOG_HEAD_TAIL_LINES),
    tail: lines.slice(-LOG_HEAD_TAIL_LINES),
    omitted: lines.length - LOG_HEAD_TAIL_LINES * 2,
  };
}

export async function readIrIndex(jobId) {
  const col = await getCollection("lift_ir_index");
  return col.findOne({ jobId });
}

/** Lines [offset, offset+limit) of one function's IR. */
export async function readIrSlice(jobId, fnName, offset = 0, limit = 2000) {
  const index = await readIrIndex(jobId);
  if (!index) return null;
  const fn = index.functions.find((f) => f.name === fnName);
  if (!fn) return { notFound: true };
  const text = await readGridText(index.irFileId, { start: fn.start, end: fn.end });
  const lines = text.split("\n");
  if (lines[lines.length - 1] === "") lines.pop();
  const lim = Math.max(1, Math.min(Number(limit) || 2000, IR_SLICE_MAX_LINES));
  const off = Math.max(0, Number(offset) || 0);
  return {
    fn: fn.name,
    firstLine: fn.line,
    totalLines: lines.length,
    offset: off,
    lines: lines.slice(off, off + lim),
  };
}

/** Events after `after`: from the engine while the lift runs, else from GridFS. */
export async function readLiftEvents(job, after = 0) {
  const lift = job.lift || {};
  const n = Math.max(0, Number(after) || 0);
  if (lift.eventsFileId) {
    const text = await readGridText(lift.eventsFileId);
    const events = text
      .split("\n")
      .filter(Boolean)
      .map((l) => {
        try {
          return JSON.parse(l);
        } catch {
          return null;
        }
      })
      .filter((e) => e && e.seq > n)
      .slice(0, 500);
    return { events, lastSeq: events.length ? events[events.length - 1].seq : n };
  }
  if (lift.engineJobId && ACTIVE_LIFT_STATES.has(lift.state)) {
    const res = await engineLiftEvents(lift.engineJobId, n);
    if (res) return { events: res.events, lastSeq: res.last_seq };
  }
  return { events: [], lastSeq: n };
}

// ── Cancel and resume ───────────────────────────────────────

export async function cancelLift(job) {
  const lift = job.lift || {};
  if (!ACTIVE_LIFT_STATES.has(lift.state)) return { ok: false, state: lift.state };
  if (!lift.engineJobId) {
    await setLift(job.id, { state: "cancelled", finishedAt: nowIso() });
    return { ok: true, state: "cancelled" };
  }
  await setLift(job.id, { state: "cancelling" });
  await engineDeleteLift(lift.engineJobId);
  pollLiftJob(job.id);
  return { ok: true, state: "cancelling" };
}

/** After a web restart, follow every lift that is still active (once per process). */
export async function resumeLiftPollers() {
  if (globalForLift.__peekabooLiftResumed) return;
  globalForLift.__peekabooLiftResumed = true;
  try {
    const col = await jobs();
    const active = await col
      .find({ "lift.state": { $in: [...ACTIVE_LIFT_STATES] }, "lift.engineJobId": { $exists: true } })
      .project({ id: 1 })
      .toArray();
    for (const j of active) pollLiftJob(j.id);
    // A lift stuck in "submitting" lost its request with the old process.
    await col.updateMany(
      { "lift.state": "submitting", "lift.engineJobId": { $exists: false } },
      { $set: { "lift.state": "failed", "lift.error": { code: "web_restart", reason: "the web server restarted during submission" } } }
    );
  } catch (err) {
    globalForLift.__peekabooLiftResumed = false;
    console.error("[lift] cannot resume pollers:", err);
  }
}
