import { NextResponse } from "next/server";
import { getGridFSBucket } from "@/lib/database/mongodb";
import { findJobByIdForUser } from "@/lib/jobs/store";
import { getSessionUser } from "@/lib/session/index";
import { apiError } from "@/lib/api/response";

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

  if (job.status !== "completed" || !job.outputFileId) {
    return apiError("Output artifact is not ready yet.", 409, "ARTIFACT_NOT_READY");
  }

  try {
    const bucket = await getGridFSBucket();
    const downloadStream = bucket.openDownloadStream(job.outputFileId);

    const chunks = [];
    for await (const chunk of downloadStream) {
      chunks.push(chunk);
    }

    const data = Buffer.concat(chunks);

    return new NextResponse(data, {
      status: 200,
      headers: {
        "Content-Type": "application/octet-stream",
        "Content-Disposition": `attachment; filename="${job.outputFilename || "output.exe"}"`,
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
