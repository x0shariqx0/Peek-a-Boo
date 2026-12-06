import { Readable } from "stream";
import { openArtifactStream } from "@/lib/jobs/lift";
import { loadOwnedJob } from "@/lib/jobs/route-helpers";
import { apiError } from "@/lib/api/response";
import { ARTIFACTS, artifactDownloadName, contentDisposition, isArtifactName } from "@/lib/lift/artifacts";
import { extractClientInfo, logAuditEvent } from "@/lib/security/audit-logger";

export const runtime = "nodejs";

/** One lift artifact, owner only, name from the allowlist (D5 header encoding). */
export async function GET(request, { params }) {
  const { name } = await params;
  if (!isArtifactName(name)) return apiError("Unknown artifact.", 404, "NOT_FOUND");
  const { user, job, response } = await loadOwnedJob(params);
  if (response) return response;

  const opened = await openArtifactStream(job, name);
  if (!opened) return apiError("Artifact not available.", 404, "NOT_READY");

  const { ipAddress, userAgent } = extractClientInfo(request);
  await logAuditEvent({
    action: "ARTIFACT_DOWNLOAD",
    userId: user.id,
    ipAddress,
    userAgent,
    details: { jobId: job.id, artifact: name, sha256: opened.artifact.sha256 },
  });

  return new Response(Readable.toWeb(opened.stream), {
    status: 200,
    headers: {
      "Content-Type": ARTIFACTS[name].contentType,
      "Content-Length": String(opened.artifact.size),
      "Content-Disposition": contentDisposition(artifactDownloadName(job.originalFilename, name)),
      "X-Content-SHA256": opened.artifact.sha256,
      "X-Content-Type-Options": "nosniff",
      "Cache-Control": "private, no-store",
    },
  });
}
