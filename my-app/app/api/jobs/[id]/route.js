import { findJobByIdForUser, toPublicJob } from "@/lib/jobs/store";
import { getSessionUser } from "@/lib/session/index";
import { apiError, apiSuccess } from "@/lib/api/response";

export const runtime = "nodejs";

export async function GET(_request, { params }) {
  const user = await getSessionUser();
  if (!user) {
    return apiError("Unauthorized.", 401, "UNAUTHORIZED");
  }

  const { id } = await params;
  const job = await findJobByIdForUser(id, user.id);

  if (!job) {
    return apiError("Job not found.", 404, "NOT_FOUND");
  }

  return apiSuccess({ job: toPublicJob(job) });
}
