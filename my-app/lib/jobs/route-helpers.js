import { findJobByIdForUser, jobExists } from "@/lib/jobs/store";
import { getSessionUser } from "@/lib/session/index";
import { logAuditEvent } from "@/lib/security/audit-logger";
import { enforceRateLimit } from "@/lib/security/rate-limit";
import { apiError } from "@/lib/api/response";

/**
 * S11: audit a request for another user's job (an IDOR attempt). The caller
 * still gets a plain 404. Missing ids are not logged, and each user logs at
 * most 20 entries per 10 minutes, so the audit log cannot be flooded.
 */
export async function auditJobMiss(userId, jobId) {
  try {
    if (!(await jobExists(jobId))) return;
    const budget = enforceRateLimit({ headers: new Headers() }, "audit:job-denied", {
      maxAttempts: 20,
      windowMs: 10 * 60 * 1000,
      key: userId,
    });
    if (budget.limited) return;
    await logAuditEvent({
      action: "JOB_ACCESS_DENIED",
      userId,
      status: "WARNING",
      details: { jobId: String(jobId).slice(0, 64) },
    });
  } catch {
    // Auditing never changes the response.
  }
}

/**
 * Session check plus owner check for /api/jobs/[id]/… routes.
 * @returns {Promise<{user, job} | {response}>}
 */
export async function loadOwnedJob(params) {
  const user = await getSessionUser();
  if (!user) return { response: apiError("Unauthorized.", 401, "UNAUTHORIZED") };
  const { id } = await params;
  const job = await findJobByIdForUser(id, user.id);
  if (!job) {
    await auditJobMiss(user.id, id);
    return { response: apiError("Job not found.", 404, "NOT_FOUND") };
  }
  return { user, job };
}
