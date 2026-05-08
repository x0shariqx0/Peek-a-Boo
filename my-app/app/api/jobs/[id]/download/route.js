import { NextResponse } from "next/server";
import { getGridFSBucket } from "@/lib/database/mongodb";
import { findJobByIdForUser } from "@/lib/jobs/store";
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

  if (job.status !== "completed" || !job.outputFileId) {
    return NextResponse.json(
      { message: "Output artifact is not ready yet." },
      { status: 409 }
    );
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
    return NextResponse.json(
      { message: "Failed to read output artifact." },
      { status: 500 }
    );
  }
}
