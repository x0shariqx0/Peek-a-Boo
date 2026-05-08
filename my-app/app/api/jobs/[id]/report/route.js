import { NextResponse } from "next/server";
import { findJobByIdForUser, getReportForJob } from "@/lib/jobs/store";
import { getSessionUser } from "@/lib/session/index";

export const runtime = "nodejs";

export async function GET(request, { params }) {
  const user = await getSessionUser();
  if (!user) {
    return NextResponse.json({ message: "Unauthorized." }, { status: 401 });
  }

  const { id } = await params;
  const job = await findJobByIdForUser(id, user.id);
  if (!job) {
    return NextResponse.json({ message: "Job not found." }, { status: 404 });
  }

  if (!job.reportId) {
    return NextResponse.json({ message: "Report not available yet." }, { status: 404 });
  }

  const url = new URL(request.url);
  const download = url.searchParams.get("download") === "1";

  try {
    const report = await getReportForJob(job.reportId);
    const headers = {};
    if (download) {
      headers["content-disposition"] = `attachment; filename="${job.id}-report.json"`;
    }
    return NextResponse.json(report, { headers });
  } catch (error) {
    console.error(`Failed to fetch report for job ${id}:`, error);
    return NextResponse.json({ message: "Failed to fetch report." }, { status: 500 });
  }
}
