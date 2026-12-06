import { Readable } from "stream";
import { auditJobMiss } from "@/lib/jobs/route-helpers";
import { getGridFSBucket } from "@/lib/database/mongodb";
import { findJobByIdForUser } from "@/lib/jobs/store";
import { getSessionUser } from "@/lib/session/index";
import { apiError } from "@/lib/api/response";
import { contentDisposition, sanitizeStem } from "@/lib/lift/artifacts";

export const runtime = "nodejs";

export async function GET(_request, { params }) {
  const user = await getSessionUser();
  if (!user) {
    return apiError("Unauthorized.", 401, "UNAUTHORIZED");
  }

  const { id } = await params;
  const job = await findJobByIdForUser(id, user.id);

  if (!job) {

    await auditJobMiss(user.id, id);
    return apiError("Job not found.", 404, "NOT_FOUND");
  }

  if (job.status !== "completed" || !job.outputFileId) {
    return apiError("Output artifact is not ready yet.", 409, "ARTIFACT_NOT_READY");
  }

  try {
    const bucket = await getGridFSBucket();
    const downloadStream = bucket.openDownloadStream(job.outputFileId);

    // D5: the name may derive from user input; RFC 5987 encoding keeps quotes,
    // CR and LF out of the header.
    const ext = /\.(exe|dll|bin)$/i.exec(job.outputFilename || "")?.[0] || ".exe";
    const name = `${sanitizeStem(job.outputFilename || "output")}${ext.toLowerCase()}`;

    return new Response(Readable.toWeb(downloadStream), {
      status: 200,
      headers: {
        "Content-Type": "application/octet-stream",
        "Content-Disposition": contentDisposition(name),
        "X-Content-Type-Options": "nosniff",
      },
    });
  } catch {
    return apiError(
      "Failed to read output artifact.",
      500,
      "INTERNAL_SERVER_ERROR"
    );
  }
}
