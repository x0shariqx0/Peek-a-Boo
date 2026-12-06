import { readLiftEvents } from "@/lib/jobs/lift";
import { loadOwnedJob } from "@/lib/jobs/route-helpers";
import { apiError, apiSuccess } from "@/lib/api/response";

export const runtime = "nodejs";

/** Lift events after `after` (owner only, at most 500). */
export async function GET(request, { params }) {
  const { job, response } = await loadOwnedJob(params);
  if (response) return response;
  if (!job.lift?.requested) return apiError("No lift was requested for this job.", 404, "NO_LIFT");
  const after = Number.parseInt(new URL(request.url).searchParams.get("after") || "0", 10);
  try {
    const { events, lastSeq } = await readLiftEvents(job, Number.isFinite(after) ? after : 0);
    return apiSuccess({ events, lastSeq });
  } catch (err) {
    console.error("[jobs/[id]/lift/events]", err);
    return apiError("Failed to read lift events.", 502, "ENGINE_ERROR");
  }
}
