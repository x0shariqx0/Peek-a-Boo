import crypto from "crypto";
import { NextResponse } from "next/server";
import {
  createJob,
  listJobsByUser,
  saveInputFileForUser,
  toPublicJob,
  runRealAnalysis,
} from "@/lib/jobs/store";
import { getSessionUser } from "@/lib/session/index";

export const runtime = "nodejs";

const MAX_FILE_SIZE_BYTES = 20 * 1024 * 1024;

export async function GET() {
  const user = await getSessionUser();
  if (!user) {
    return NextResponse.json({ message: "Unauthorized." }, { status: 401 });
  }

  const jobs = await listJobsByUser(user.id);
  return NextResponse.json({ jobs: jobs.map(toPublicJob) });
}

export async function POST(request) {
  const user = await getSessionUser();
  if (!user) {
    return NextResponse.json({ message: "Unauthorized." }, { status: 401 });
  }

  try {
    const formData = await request.formData();
    const file = formData.get("binary");

    if (!file || typeof file.arrayBuffer !== "function") {
      return NextResponse.json(
        { message: "Binary file is required." },
        { status: 400 }
      );
    }

    const fileName = (file.name || "").trim();
    const lowerName = fileName.toLowerCase();
    if (!lowerName.endsWith(".exe") && !lowerName.endsWith(".dll")) {
      return NextResponse.json(
        { message: "Only .exe and .dll PE binaries are supported." },
        { status: 400 }
      );
    }

    if (!file.size || file.size > MAX_FILE_SIZE_BYTES) {
      return NextResponse.json(
        { message: "File size exceeds 20MB limit." },
        { status: 400 }
      );
    }

    const jobId = crypto.randomUUID();
    const buffer = Buffer.from(await file.arrayBuffer());
    const inputFileId = await saveInputFileForUser(user.id, jobId, fileName, buffer);

    const job = await createJob({
      id: jobId,
      userId: user.id,
      originalFilename: fileName,
      fileSizeBytes: file.size,
      inputFileId,
    });

    // Start analysis in background (do not await)
    runRealAnalysis(jobId, user.id, buffer, fileName).catch(console.error);

    return NextResponse.json({ job: toPublicJob(job) }, { status: 201 });
  } catch (error) {
    console.error('Failed to create analysis job:', error);
    return NextResponse.json(
      { message: "Failed to create analysis job.", error: error.message },
      { status: 500 }
    );
  }
}

