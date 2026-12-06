import { cancelLift, pollLiftJob, publicLift } from "@/lib/jobs/lift";
import { loadOwnedJob } from "@/lib/jobs/route-helpers";
import { apiError, apiSuccess } from "@/lib/api/response";
import { ACTIVE_LIFT_STATES } from "@/lib/lift/progress";
import { extractClientInfo, logAuditEvent } from "@/lib/security/audit-logger";

export const runtime = "nodejs";

/** Lift status and LIFT_REPORT counters. */
export async function GET(_request, { params }) {
  const { job, response } = await loadOwnedJob(params);
  if (response) return response;
  if (!job.lift?.requested) return apiError("No lift was requested for this job.", 404, "NO_LIFT");
  if (ACTIVE_LIFT_STATES.has(job.lift.state) && job.lift.engineJobId) pollLiftJob(job.id);
  return apiSuccess({ lift: publicLift(job.lift) });
}

/** Cancel a queued or running lift. */
export async function DELETE(request, { params }) {
  const { user, job, response } = await loadOwnedJob(params);
  if (response) return response;
  if (!job.lift?.requested) return apiError("No lift was requested for this job.", 404, "NO_LIFT");
  try {
    const result = await cancelLift(job);
    if (!result.ok) return apiError(`The lift is already ${result.state}.`, 409, "LIFT_NOT_ACTIVE");
    const { ipAddress, userAgent } = extractClientInfo(request);
    await logAuditEvent({ action: "LIFT_CANCEL", userId: user.id, ipAddress, userAgent, details: { jobId: job.id } });
    return apiSuccess({ state: result.state }, 202);
  } catch (err) {
    console.error("[jobs/[id]/lift]", err);
    return apiError("Failed to cancel the lift.", 502, "ENGINE_ERROR");
  }
}
