import {
  DEVICE_COOKIE_NAME,
  getDeviceCookieOptions,
  signDeviceToken,
  verifyDeviceToken,
  verifyPasswordAsync,
} from "@/lib/auth/index";
import {
  clearLimit,
  clientIp,
  enforceRateLimit,
  peekLimit,
  rateLimitHeaders,
  recordAttempt,
} from "@/lib/security/rate-limit";
import { emailFingerprint, extractClientInfo, logAuditEvent } from "@/lib/security/audit-logger";
import { issueSession, setSessionCookies } from "@/lib/session/index";
import { findUserByEmail } from "@/lib/users/store";
import { apiError, apiSuccess } from "@/lib/api/response";
import { validateJson } from "@/lib/api/validation";
import { loginSchema } from "@/lib/api/schemas";

export const runtime = "nodejs";

const FAIL_WINDOW_MS = 10 * 60 * 1000;
const MAX_FAILS_PER_CLIENT = 10;
const UNKNOWN_CLIENTS_WINDOW_MS = 60 * 60 * 1000;
const MAX_FAILS_UNKNOWN_CLIENTS = 100;

function blocked(rateLimit, message) {
  return apiError(message, 429, "RATE_LIMITED", null, {}, rateLimitHeaders(rateLimit));
}

/**
 * S3: failed logins are counted per client, not per account. A browser with a
 * valid device cookie for the account has its own bucket; other clients are
 * bucketed by address (one shared "direct" bucket without trusted proxies)
 * and, together, by a higher per-account ceiling. Successes are not counted.
 */
export async function POST(request) {
  const client = extractClientInfo(request);
  const { ipAddress, userAgent, forwardedFor } = client;
  const ip = clientIp(request);

  if (ip !== "direct") {
    const ipLimit = enforceRateLimit(request, "auth:login-ip", {
      maxAttempts: 50,
      windowMs: FAIL_WINDOW_MS,
    });
    if (ipLimit.limited) {
      return blocked(ipLimit, "Too many login attempts. Please try again later.");
    }
  }

  const validation = await validateJson(request, loginSchema);
  if (!validation.success) {
    return validation.response;
  }

  const { email, password } = validation.data;
  const deviceId = verifyDeviceToken(request.cookies.get(DEVICE_COOKIE_NAME)?.value, email);
  const clientKey = deviceId
    ? `auth:login-fail:${email}:device:${deviceId}`
    : `auth:login-fail:${email}:ip:${ip}`;
  const unknownClientsKey = `auth:login-fail-unknown:${email}`;

  const clientLimit = peekLimit(clientKey, { maxAttempts: MAX_FAILS_PER_CLIENT });
  const unknownLimit = deviceId
    ? { limited: false }
    : peekLimit(unknownClientsKey, { maxAttempts: MAX_FAILS_UNKNOWN_CLIENTS });

  if (clientLimit.limited || unknownLimit.limited) {
    await logAuditEvent({
      action: "AUTH_LOGIN_BLOCKED",
      ipAddress,
      forwardedFor,
      userAgent,
      status: "WARNING",
      details: {
        reason: "RATE_LIMITED",
        emailFingerprint: emailFingerprint(email),
        knownDevice: Boolean(deviceId),
      },
    });
    return blocked(
      clientLimit.limited ? clientLimit : unknownLimit,
      "Too many login attempts for this account. Please try again later."
    );
  }

  try {
    const user = await findUserByEmail(email);
    // An unknown e-mail still costs one full PBKDF2 run (S12).
    const passwordOk = await verifyPasswordAsync(password, user?.passwordHash || "");
    if (!user || !passwordOk) {
      recordAttempt(clientKey, { windowMs: FAIL_WINDOW_MS });
      if (!deviceId) recordAttempt(unknownClientsKey, { windowMs: UNKNOWN_CLIENTS_WINDOW_MS });
      await logAuditEvent({
        action: "AUTH_LOGIN_FAILED",
        userId: user?.id || null,
        ipAddress,
        forwardedFor,
        userAgent,
        status: "FAILURE",
        details: {
          emailFingerprint: emailFingerprint(email),
          knownUser: Boolean(user),
          knownDevice: Boolean(deviceId),
          reason: "INVALID_CREDENTIALS",
        },
      });
      return apiError("Invalid email or password.", 401, "INVALID_CREDENTIALS");
    }

    clearLimit(clientKey);
    const tokens = await issueSession({ user, ipAddress, userAgent });

    await logAuditEvent({
      action: "AUTH_LOGIN_SUCCESS",
      userId: user.id,
      ipAddress,
      forwardedFor,
      userAgent,
      status: "SUCCESS",
      details: { email: user.email, role: user.role, knownDevice: Boolean(deviceId) },
    });

    const response = apiSuccess({
      user: {
        id: user.id,
        fullName: user.fullName,
        email: user.email,
        role: user.role,
      },
    });

    setSessionCookies(response, tokens);
    if (!deviceId) {
      response.cookies.set(DEVICE_COOKIE_NAME, signDeviceToken(user.email), getDeviceCookieOptions());
    }
    return response;
  } catch (error) {
    console.error("[auth/login] failed:", error);
    return apiError("Failed to complete login.", 500, "INTERNAL_SERVER_ERROR");
  }
}
