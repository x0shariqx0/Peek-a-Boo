import {
  AUTH_COOKIE_NAME,
  REFRESH_COOKIE_NAME,
  getAuthCookieOptions,
  getRefreshCookieOptions,
  hashPassword,
  signJwt,
  signRefreshToken,
} from "@/lib/auth/index";
import { createSessionRecord } from "@/lib/auth/sessions";
import { enforceRateLimit, rateLimitHeaders } from "@/lib/security/rate-limit";
import { extractClientInfo, logAuditEvent } from "@/lib/security/audit-logger";
import { createUser } from "@/lib/users/store";
import { apiError, apiSuccess } from "@/lib/api/response";
import { validateJson } from "@/lib/api/validation";
import { registerSchema } from "@/lib/api/schemas";

export const runtime = "nodejs";

export async function POST(request) {
  const { ipAddress, userAgent } = extractClientInfo(request);

  const rateLimit = enforceRateLimit(request, "auth:register", {
    maxAttempts: 5,
    windowMs: 60 * 60 * 1000,
  });

  if (rateLimit.limited) {
    await logAuditEvent({
      action: "AUTH_REGISTER_BLOCKED",
      ipAddress,
      userAgent,
      status: "WARNING",
      details: { reason: "RATE_LIMITED" },
    });

    return apiError(
      "Too many registration attempts. Please try again later.",
      429,
      "RATE_LIMITED",
      null,
      {},
      rateLimitHeaders(rateLimit)
    );
  }

  const validation = await validateJson(request, registerSchema);
  if (!validation.success) {
    return validation.response;
  }

  const { fullName, email, password } = validation.data;

  try {
    const passwordHash = hashPassword(password);
    const user = await createUser({ fullName, email, passwordHash });

    if (!user) {
      await logAuditEvent({
        action: "AUTH_REGISTER_CONFLICT",
        ipAddress,
        userAgent,
        status: "FAILURE",
        details: { emailAttempted: email, reason: "USER_ALREADY_EXISTS" },
      });
      return apiError("User already exists.", 409, "USER_ALREADY_EXISTS");
    }

    const accessToken = signJwt({
      sub: user.id,
      email: user.email,
      fullName: user.fullName,
      role: user.role,
    });

    const { token: refreshToken, jti, exp } = signRefreshToken({
      sub: user.id,
      role: user.role,
    });

    try {
      await createSessionRecord({
        jti,
        userId: user.id,
        ipAddress,
        userAgent,
        expiresAt: exp,
      });
    } catch {
      // Non-blocking in ephemeral setup
    }

    await logAuditEvent({
      action: "AUTH_REGISTER_SUCCESS",
      userId: user.id,
      ipAddress,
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

    response.cookies.set(AUTH_COOKIE_NAME, accessToken, getAuthCookieOptions());
    response.cookies.set(REFRESH_COOKIE_NAME, refreshToken, getRefreshCookieOptions());
    return response;
  } catch {
    return apiError(
      "Failed to complete registration.",
      500,
      "INTERNAL_SERVER_ERROR"
    );
  }
}
