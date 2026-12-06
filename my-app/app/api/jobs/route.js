import crypto from "crypto";
import {
  createJob,
  listJobsByUser,
  saveInputFileForUser,
  toPublicJob,
  runRealAnalysis,
} from "@/lib/jobs/store";
import { reserveLiftQuota, resumeLiftPollers, submitLiftJob } from "@/lib/jobs/lift";
import { getSessionUser } from "@/lib/session/index";
import { apiError, apiSuccess } from "@/lib/api/response";
import { probePe } from "@/lib/lift/pe-probe";
import { canonicalJson, parseLiftOptions } from "@/lib/lift/options";
import { checkExternMap, checkHints, MAX_EXTERN_MAP_BYTES, MAX_HINTS_BYTES } from "@/lib/lift/uploads";
import { engineHealth } from "@/lib/lift/engine";
import { enforceRateLimit, rateLimitHeaders } from "@/lib/security/rate-limit";
import { extractClientInfo, logAuditEvent } from "@/lib/security/audit-logger";

export const runtime = "nodejs";

const MAX_FILE_SIZE_BYTES = 20 * 1024 * 1024;
// The whole multipart body: binary, hints (5 MB), extern map (256 KB) and
// overhead. Must not exceed experimental.proxyClientMaxBodySize in next.config.mjs.
const MAX_BODY_BYTES = 26 * 1024 * 1024;

export async function GET() {
  const user = await getSessionUser();
  if (!user) {
    return apiError("Unauthorized.", 401, "UNAUTHORIZED");
  }

  resumeLiftPollers();
  const jobs = await listJobsByUser(user.id);
  return apiSuccess({ jobs: jobs.map(toPublicJob) });
}

async function readOptionalText(formData, field, maxBytes) {
  const file = formData.get(field);
  if (!file || typeof file.arrayBuffer !== "function" || !file.size) return null;
  if (file.size > maxBytes) return { error: `${field} is larger than ${maxBytes} bytes.` };
  const buffer = Buffer.from(await file.arrayBuffer());
  return { buffer, text: buffer.toString("utf8"), size: file.size };
}

export async function POST(request) {
  const user = await getSessionUser();
  if (!user) {
    return apiError("Unauthorized.", 401, "UNAUTHORIZED");
  }

  // D4: keyed on the user id, which headers cannot spoof.
  const rateLimit = enforceRateLimit(request, "jobs:create", {
    maxAttempts: 30,
    windowMs: 10 * 60 * 1000,
    key: user.id,
  });
  if (rateLimit.limited && user.role !== "admin") {
    return apiError("Too many uploads. Please try again later.", 429, "RATE_LIMITED", null, {}, rateLimitHeaders(rateLimit));
  }

  const declared = Number(request.headers.get("content-length") || 0);
  if (declared > MAX_BODY_BYTES) {
    return apiError("File size exceeds 20MB limit.", 413, "FILE_TOO_LARGE");
  }

  let releaseQuota = () => {};
  try {
    const formData = await request.formData();
    const file = formData.get("binary");

    if (!file || typeof file.arrayBuffer !== "function") {
      return apiError("Binary file is required.", 400, "MISSING_BINARY");
    }

    const fileName = (file.name || "").trim();
    // The name is stored and shown on every job view; no file system allows
    // more than 255 characters, so anything longer is not a real file name.
    if (fileName.length > 255) {
      return apiError("File name is too long (at most 255 characters).", 400, "INVALID_FILE_NAME");
    }
    const lowerName = fileName.toLowerCase();
    if (!lowerName.endsWith(".exe") && !lowerName.endsWith(".dll")) {
      return apiError(
        "Only .exe and .dll PE binaries are supported.",
        400,
        "INVALID_FILE_TYPE"
      );
    }

    if (!file.size || file.size > MAX_FILE_SIZE_BYTES) {
      return apiError(
        "File size exceeds 20MB limit.",
        400,
        "FILE_TOO_LARGE"
      );
    }

    const buffer = Buffer.from(await file.arrayBuffer());

    // The header bytes decide, not the extension.
    const probe = probePe(buffer);
    if (!probe.isPe) {
      return apiError(probe.error || "Not a PE file.", 400, "INVALID_PE");
    }

    // ── Lift options (optional) ──
    let lift = null;
    let liftInputs = null;
    const rawLift = formData.get("liftOptions");
    if (typeof rawLift === "string" && rawLift.trim()) {
      let raw;
      try {
        raw = JSON.parse(rawLift);
      } catch {
        return apiError("liftOptions is not valid JSON.", 400, "INVALID_LIFT_OPTIONS");
      }
      if (user.role !== "admin" && raw && typeof raw === "object") {
        delete raw.diagnostics; // the web sends diagnostics only for admins
      }
      const health = await engineHealth();
      const parsed = parseLiftOptions(raw, { role: user.role, coffAvailable: Boolean(health?.coff) });
      if (!parsed.ok) {
        return apiError("Invalid lift options.", 400, "INVALID_LIFT_OPTIONS", parsed.errors);
      }

      const hints = await readOptionalText(formData, "hints", MAX_HINTS_BYTES);
      const externMap = await readOptionalText(formData, "externMap", MAX_EXTERN_MAP_BYTES);
      for (const [label, upload, check] of [["hints", hints, checkHints], ["externMap", externMap, checkExternMap]]) {
        if (!upload) continue;
        const err = upload.error || check(upload.text, upload.size);
        if (err) return apiError(err, 400, "INVALID_LIFT_UPLOAD", [label]);
      }

      const optionsJson = canonicalJson(parsed.value);
      lift = {
        requested: true,
        state: "queued",
        options: parsed.value,
        optionsHash: crypto.createHash("sha256").update(optionsJson).digest("hex"),
        uploads: [hints && "hints", externMap && "externMap"].filter(Boolean),
        error: null,
        warnings: [],
      };

      if (!probe.liftable) {
        // Rejected for the lifting stage; triage still runs (spec 3.4).
        lift.state = "rejected";
        lift.error = { code: "not_x64", reason: probe.liftError };
      } else {
        const quota = await reserveLiftQuota(user.id, user.role);
        releaseQuota = quota.release;
        if (!quota.ok) {
          return apiError(quota.message, 429, "LIFT_QUOTA_EXCEEDED");
        }
        liftInputs = { hints: hints?.buffer || null, externMap: externMap?.buffer || null };
      }
    }

    const jobId = crypto.randomUUID();
    const inputFileId = await saveInputFileForUser(user.id, jobId, fileName, buffer);

    const job = await createJob({
      id: jobId,
      userId: user.id,
      originalFilename: fileName,
      fileSizeBytes: file.size,
      inputFileId,
      lift,
    });
    releaseQuota();

    const { ipAddress, userAgent } = extractClientInfo(request);
    await logAuditEvent({
      action: "JOB_CREATE",
      userId: user.id,
      ipAddress,
      userAgent,
      details: {
        jobId,
        sha256: crypto.createHash("sha256").update(buffer).digest("hex"),
        lift: lift ? lift.state : "off",
        optionsHash: lift?.optionsHash || null,
      },
    });

    // Start triage and the lift in the background (do not await)
    runRealAnalysis(jobId, user.id, buffer, fileName).catch(console.error);
    if (liftInputs) {
      submitLiftJob(jobId, { buffer, options: lift.options, role: user.role, ...liftInputs }).catch(console.error);
    }

    return apiSuccess({ job: toPublicJob(job) }, 201);
  } catch (error) {
    releaseQuota();
    console.error("Failed to create analysis job:", error);
    return apiError("Failed to create analysis job.", 500, "INTERNAL_SERVER_ERROR");
  }
}
