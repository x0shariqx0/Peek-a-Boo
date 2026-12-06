import { NextResponse } from "next/server";
import { auditJobMiss } from "@/lib/jobs/route-helpers";
import { findJobByIdForUser, getReportForJob } from "@/lib/jobs/store";
import { getSessionUser } from "@/lib/session/index";
import { apiError } from "@/lib/api/response";
import { artifactDownloadName, contentDisposition } from "@/lib/lift/artifacts";

export const runtime = "nodejs";

export async function GET(request, { params }) {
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

  if (!job.reportId) {
    return apiError("Report not available yet.", 404, "REPORT_NOT_FOUND");
  }

  const url = new URL(request.url);
  const download = url.searchParams.get("download") === "1";

  try {
    const report = await getReportForJob(job.reportId);
    const headers = {};
    if (download) {
      headers["content-disposition"] = contentDisposition(artifactDownloadName(job.originalFilename, "triage-report.json"));
    }
    return NextResponse.json(report, { headers });
  } catch (error) {
    console.error(`Failed to fetch report for job ${id}:`, error);
    return apiError("Failed to fetch report.", 500, "INTERNAL_SERVER_ERROR");
  }
}
