import { readLiftLogHeadTail } from "@/lib/jobs/lift";
import { loadOwnedJob } from "@/lib/jobs/route-helpers";
import { apiError, apiSuccess } from "@/lib/api/response";

export const runtime = "nodejs";

/** The owner's lift.log: first and last 2,000 lines. */
export async function GET(_request, { params }) {
  const { job, response } = await loadOwnedJob(params);
  if (response) return response;
  try {
    const log = await readLiftLogHeadTail(job);
    if (!log) return apiError("Lift log not available.", 404, "NOT_READY");
    return apiSuccess({ log });
  } catch (err) {
    console.error("[jobs/[id]/lift/log]", err);
    return apiError("Failed to read the lift log.", 500, "INTERNAL_SERVER_ERROR");
  }
}
