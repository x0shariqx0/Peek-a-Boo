import {
  AUTH_COOKIE_NAME,
  REFRESH_COOKIE_NAME,
  getAuthCookieOptions,
  getRefreshCookieOptions,
  signJwt,
  signRefreshToken,
  verifyPassword,
} from "@/lib/auth/index";
import { createSessionRecord } from "@/lib/auth/sessions";
import { enforceRateLimit, rateLimitHeaders } from "@/lib/security/rate-limit";
import { extractClientInfo, logAuditEvent } from "@/lib/security/audit-logger";
import { findUserByEmail } from "@/lib/users/store";
import { apiError, apiSuccess } from "@/lib/api/response";
import { validateJson } from "@/lib/api/validation";
import { loginSchema } from "@/lib/api/schemas";

export const runtime = "nodejs";

export async function POST(request) {
  const { ipAddress, userAgent } = extractClientInfo(request);

  const rateLimit = enforceRateLimit(request, "auth:login", {
    maxAttempts: 10,
    windowMs: 10 * 60 * 1000,
  });

  if (rateLimit.limited) {
    await logAuditEvent({
      action: "AUTH_LOGIN_BLOCKED",
      ipAddress,
      userAgent,
      status: "WARNING",
      details: { reason: "RATE_LIMITED" },
    });

    return apiError(
      "Too many login attempts from this network. Please try again later.",
      429,
      "RATE_LIMITED",
      null,
      {},
      rateLimitHeaders(rateLimit)
    );
  }

  const validation = await validateJson(request, loginSchema);
  if (!validation.success) {
    return validation.response;
  }

  const { email, password } = validation.data;

  try {
    const user = await findUserByEmail(email);
    if (!user || !verifyPassword(password, user.passwordHash)) {
      await logAuditEvent({
        action: "AUTH_LOGIN_FAILED",
        ipAddress,
        userAgent,
        status: "FAILURE",
        details: { emailAttempted: email, reason: "INVALID_CREDENTIALS" },
      });
      return apiError("Invalid email or password.", 401, "INVALID_CREDENTIALS");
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
      // Non-blocking in case of ephemeral DB setup
    }

    await logAuditEvent({
      action: "AUTH_LOGIN_SUCCESS",
      userId: user.id,
      ipAddress,
      userAgent,
      status: "SUCCESS",
      details: { email: user.email, role: user.role },
    });

    const response = apiSuccess({
      user: {
        id: user.id,
        fullName: user.fullName,
        email: user.email,
        role: user.role,
      },
    });

    response.cookies.set(AUTH_COOKIE_NAME, accessToken, getAuthCookieOptions());
    response.cookies.set(REFRESH_COOKIE_NAME, refreshToken, getRefreshCookieOptions());
    return response;
  } catch {
    return apiError("Failed to complete login.", 500, "INTERNAL_SERVER_ERROR");
  }
}
