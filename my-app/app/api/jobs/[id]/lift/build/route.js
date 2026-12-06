import { readLiftBuild } from "@/lib/jobs/lift";
import { loadOwnedJob } from "@/lib/jobs/route-helpers";
import { apiError, apiSuccess } from "@/lib/api/response";

export const runtime = "nodejs";

/** The harness kit's build.json: facts, CRT profile, harnesses and generated build steps. */
export async function GET(_request, { params }) {
  const { job, response } = await loadOwnedJob(params);
  if (response) return response;
  try {
    const build = await readLiftBuild(job);
    if (!build) return apiError("Harness kit not available for this lift.", 404, "NOT_READY");
    return apiSuccess({ build });
  } catch (err) {
    console.error("[jobs/[id]/lift/build]", err);
    return apiError("Failed to read the harness kit.", 500, "INTERNAL_SERVER_ERROR");
  }
}
