import { readIrIndex, readIrSlice } from "@/lib/jobs/lift";
import { loadOwnedJob } from "@/lib/jobs/route-helpers";
import { apiError, apiSuccess } from "@/lib/api/response";

export const runtime = "nodejs";

/**
 * Without `fn`: the function index (name, first line, line count).
 * With `fn`: a server-side slice of clean.ll for that function
 * (`offset`/`limit` in lines), so the browser never loads the whole file.
 */
export async function GET(request, { params }) {
  const { job, response } = await loadOwnedJob(params);
  if (response) return response;
  if (!job.lift?.irFileId) return apiError("IR not available.", 404, "NOT_READY");

  const sp = new URL(request.url).searchParams;
  const fn = sp.get("fn");
  try {
    if (!fn) {
      const index = await readIrIndex(job.id);
      if (!index) return apiError("IR index not available.", 404, "NOT_READY");
      return apiSuccess({
        totalLines: index.totalLines,
        totalBytes: index.totalBytes,
        functions: index.functions.map(({ name, line, lines }) => ({ name, line, lines })),
      });
    }
    if (fn.length > 1024) return apiError("Function name too long.", 400, "BAD_REQUEST");
    const slice = await readIrSlice(job.id, fn, sp.get("offset"), sp.get("limit"));
    if (!slice) return apiError("IR index not available.", 404, "NOT_READY");
    if (slice.notFound) return apiError("No such function in the IR.", 404, "NOT_FOUND");
    return apiSuccess(slice);
  } catch (err) {
    console.error("[jobs/[id]/ir]", err);
    return apiError("Failed to read the IR.", 500, "INTERNAL_SERVER_ERROR");
  }
}
