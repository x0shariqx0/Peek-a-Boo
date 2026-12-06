import { apiError } from "./response";

/**
 * Validates request JSON body against a Zod schema.
 *
 * @param {Request} request Next.js standard request object
 * @param {import("zod").ZodTypeAny} schema Zod schema to parse against
 * @returns {Promise<{ success: true, data: any } | { success: false, response: import("next/server").NextResponse }>}
 */
// The JSON bodies these routes take (login, register, profile, password) are
// a few hundred bytes. proxy.js lets bodies up to 26 MB through for uploads,
// so without this cap one unauthenticated request could carry a 26 MB
// "e-mail": seconds of validation CPU and, through the rate-limit keys, up to
// gigabytes of memory.
export const MAX_JSON_BODY_BYTES = 16 * 1024;

/** The body as text, or null when it is larger than `limit` bytes. */
async function readBoundedText(request, limit) {
  const declared = Number(request.headers.get("content-length") || 0);
  if (declared > limit) return null;
  const reader = request.body?.getReader();
  if (!reader) return "";
  const chunks = [];
  let total = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    total += value.byteLength;
    if (total > limit) {
      reader.cancel().catch(() => {});
      return null;
    }
    chunks.push(value);
  }
  return Buffer.concat(chunks).toString("utf8");
}

export async function validateJson(request, schema) {
  let body;
  try {
    const text = await readBoundedText(request, MAX_JSON_BODY_BYTES);
    if (text === null) {
      return {
        success: false,
        response: apiError("Request body is too large.", 413, "PAYLOAD_TOO_LARGE"),
      };
    }
    body = JSON.parse(text);
  } catch {
    return {
      success: false,
      response: apiError(
        "Invalid request payload: could not parse JSON.",
        400,
        "INVALID_JSON"
      ),
    };
  }

  const result = schema.safeParse(body);
  if (!result.success) {
    const issues = result.error.issues || [];
    const firstErrorMessage =
      issues[0]?.message || "Validation failed for request data.";

    return {
      success: false,
      response: apiError(
        firstErrorMessage,
        400,
        "VALIDATION_ERROR",
        issues.map((i) => ({
          field: i.path.join("."),
          message: i.message,
        }))
      ),
    };
  }

  return {
    success: true,
    data: result.data,
  };
}

