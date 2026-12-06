import { readLiftReport } from "@/lib/jobs/lift";
import { loadOwnedJob } from "@/lib/jobs/route-helpers";
import { apiError, apiSuccess } from "@/lib/api/response";

export const runtime = "nodejs";

/** The lifter's report.json (function list, signatures, externals). */
export async function GET(_request, { params }) {
  const { job, response } = await loadOwnedJob(params);
  if (response) return response;
  try {
    const report = await readLiftReport(job);
    if (!report) return apiError("Lift report not available.", 404, "NOT_READY");
    return apiSuccess({ report });
  } catch (err) {
    console.error("[jobs/[id]/lift/report]", err);
    return apiError("Failed to read the lift report.", 500, "INTERNAL_SERVER_ERROR");
  }
}
