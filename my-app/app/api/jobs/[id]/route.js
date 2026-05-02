import { NextResponse } from "next/server";
import { findJobByIdForUser, toPublicJob } from "@/lib/jobs/store";
import { getSessionUser } from "@/lib/session/index";

export const runtime = "nodejs";

export async function GET(_request, { params }) {
  const user = await getSessionUser();
  if (!user) {
    return NextResponse.json({ message: "Unauthorized." }, { status: 401 });
  }

  const { id } = await params;
  const job = await findJobByIdForUser(id, user.id);

  if (!job) {
    return NextResponse.json({ message: "Job not found." }, { status: 404 });
  }

  return NextResponse.json({ job: toPublicJob(job) });
}
