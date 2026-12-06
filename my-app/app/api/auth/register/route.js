import { hashPasswordAsync } from "@/lib/auth/index";
import { enforceRateLimit, rateLimitHeaders } from "@/lib/security/rate-limit";
import { emailFingerprint, extractClientInfo, logAuditEvent } from "@/lib/security/audit-logger";
import { issueSession, setSessionCookies } from "@/lib/session/index";
import { createUser } from "@/lib/users/store";
import { apiError, apiSuccess } from "@/lib/api/response";
import { validateJson } from "@/lib/api/validation";
import { registerSchema } from "@/lib/api/schemas";

export const runtime = "nodejs";

function blocked(rateLimit) {
  return apiError(
    "Too many registration attempts. Please try again later.",
    429,
    "RATE_LIMITED",
    null,
    {},
    rateLimitHeaders(rateLimit)
  );
}

export async function POST(request) {
  const { ipAddress, userAgent, forwardedFor } = extractClientInfo(request);

  // S5: a per-client limit before any hashing. Without trusted proxies all
  // clients share the "direct" bucket, so it is generous.
  const clientLimit = enforceRateLimit(request, "auth:register-client", {
    maxAttempts: 30,
    windowMs: 10 * 60 * 1000,
  });
  if (clientLimit.limited) {
    await logAuditEvent({
      action: "AUTH_REGISTER_BLOCKED",
      ipAddress,
      forwardedFor,
      userAgent,
      status: "WARNING",
      details: { reason: "RATE_LIMITED_CLIENT" },
    });
    return blocked(clientLimit);
  }

  const validation = await validateJson(request, registerSchema);
  if (!validation.success) {
    return validation.response;
  }

  const rateLimit = enforceRateLimit(request, "auth:register", {
    maxAttempts: 5,
    windowMs: 60 * 60 * 1000,
    key: String(validation.data.email || "").toLowerCase(),
  });

  if (rateLimit.limited) {
    await logAuditEvent({
      action: "AUTH_REGISTER_BLOCKED",
      ipAddress,
      forwardedFor,
      userAgent,
      status: "WARNING",
      details: { reason: "RATE_LIMITED" },
    });
    return blocked(rateLimit);
  }

  const { fullName, email, password } = validation.data;

  try {
    // S5: hashed on the libuv thread pool, not the event loop.
    const passwordHash = await hashPasswordAsync(password);
    const user = await createUser({ fullName, email, passwordHash });

    if (!user) {
      await logAuditEvent({
        action: "AUTH_REGISTER_CONFLICT",
        ipAddress,
        forwardedFor,
        userAgent,
        status: "FAILURE",
        details: { emailFingerprint: emailFingerprint(email), reason: "USER_ALREADY_EXISTS" },
      });
      return apiError("User already exists.", 409, "USER_ALREADY_EXISTS");
    }

    const tokens = await issueSession({ user, ipAddress, userAgent });

    await logAuditEvent({
      action: "AUTH_REGISTER_SUCCESS",
      userId: user.id,
      ipAddress,
      forwardedFor,
      userAgent,
      status: "SUCCESS",
      details: { email: user.email, role: user.role },
    });

    const response = apiSuccess(
      {
        user: {
          id: user.id,
          fullName: user.fullName,
          email: user.email,
          role: user.role,
        },
      },
      201
    );

    return setSessionCookies(response, tokens);
  } catch (error) {
    console.error("[auth/register] failed:", error);
    return apiError(
      "Failed to complete registration.",
      500,
      "INTERNAL_SERVER_ERROR"
    );
  }
}
