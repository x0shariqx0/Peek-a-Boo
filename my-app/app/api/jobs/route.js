import crypto from "crypto";
import {
  createJob,
  listJobsByUser,
  saveInputFileForUser,
  toPublicJob,
  runRealAnalysis,
} from "@/lib/jobs/store";
import { getSessionUser } from "@/lib/session/index";
import { apiError, apiSuccess } from "@/lib/api/response";

export const runtime = "nodejs";

const MAX_FILE_SIZE_BYTES = 20 * 1024 * 1024;

export async function GET() {
  const user = await getSessionUser();
  if (!user) {
    return apiError("Unauthorized.", 401, "UNAUTHORIZED");
  }

  const jobs = await listJobsByUser(user.id);
  return apiSuccess({ jobs: jobs.map(toPublicJob) });
}

export async function POST(request) {
  const user = await getSessionUser();
  if (!user) {
    return apiError("Unauthorized.", 401, "UNAUTHORIZED");
  }

  try {
    const formData = await request.formData();
    const file = formData.get("binary");

    if (!file || typeof file.arrayBuffer !== "function") {
      return apiError("Binary file is required.", 400, "MISSING_BINARY");
    }

    const fileName = (file.name || "").trim();
    const lowerName = fileName.toLowerCase();
    if (!lowerName.endsWith(".exe") && !lowerName.endsWith(".dll")) {
      return apiError(
        "Only .exe and .dll PE binaries are supported.",
        400,
        "INVALID_FILE_TYPE"
      );
    }

    if (!file.size || file.size > MAX_FILE_SIZE_BYTES) {
      return apiError(
        "File size exceeds 20MB limit.",
        400,
        "FILE_TOO_LARGE"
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

    return apiSuccess({ job: toPublicJob(job) }, 201);
  } catch (error) {
    console.error("Failed to create analysis job:", error);
    return apiError(
      "Failed to create analysis job.",
      500,
      "INTERNAL_SERVER_ERROR",
      error instanceof Error ? error.message : null
    );
  }
}
