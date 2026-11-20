import { apiError } from "./response";

/**
 * Validates request JSON body against a Zod schema.
 *
 * @param {Request} request Next.js standard request object
 * @param {import("zod").ZodTypeAny} schema Zod schema to parse against
 * @returns {Promise<{ success: true, data: any } | { success: false, response: import("next/server").NextResponse }>}
 */
export async function validateJson(request, schema) {
  let body;
  try {
    body = await request.json();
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

