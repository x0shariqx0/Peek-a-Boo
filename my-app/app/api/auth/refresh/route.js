import {
  AUTH_COOKIE_NAME,
  REFRESH_COOKIE_NAME,
  getAuthCookieOptions,
  getRefreshCookieOptions,
  signJwt,
  signRefreshToken,
  verifyRefreshToken,
} from "@/lib/auth/index";
import {
  createSessionRecord,
  getActiveSession,
  revokeSession,
} from "@/lib/auth/sessions";
import { findUserById } from "@/lib/users/store";
import { apiError, apiSuccess } from "@/lib/api/response";

export const runtime = "nodejs";

export async function POST(request) {
  const refreshToken = request.cookies.get(REFRESH_COOKIE_NAME)?.value;

  if (!refreshToken) {
    return apiError("Missing refresh token.", 401, "UNAUTHORIZED");
  }

  const payload = verifyRefreshToken(refreshToken);
  if (!payload?.sub || !payload?.jti) {
    return apiError("Invalid or expired refresh token.", 401, "INVALID_TOKEN");
  }

  try {
    // Check if session exists and is active in database
    const session = await getActiveSession(payload.jti);
    if (!session) {
      return apiError("Session has been revoked or expired.", 401, "SESSION_REVOKED");
    }

    const user = await findUserById(payload.sub);
    if (!user) {
      return apiError("User associated with session not found.", 404, "USER_NOT_FOUND");
    }

    // Refresh Token Rotation (RTR): Revoke previous token
    await revokeSession(payload.jti);

    // Issue newly rotated refresh token and fresh access token
    const newAccessToken = signJwt({
      sub: user.id,
      email: user.email,
      fullName: user.fullName,
      role: user.role,
    });

    const { token: newRefreshToken, jti: newJti, exp: newExp } = signRefreshToken({
      sub: user.id,
      role: user.role,
    });

    const ipAddress =
      request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "127.0.0.1";
    const userAgent = request.headers.get("user-agent") || "unknown";

    await createSessionRecord({
      jti: newJti,
      userId: user.id,
      ipAddress,
      userAgent,
      expiresAt: newExp,
    });

    const response = apiSuccess({
      refreshed: true,
      user: {
        id: user.id,
        email: user.email,
        fullName: user.fullName,
        role: user.role,
      },
    });

    response.cookies.set(AUTH_COOKIE_NAME, newAccessToken, getAuthCookieOptions());
    response.cookies.set(
      REFRESH_COOKIE_NAME,
      newRefreshToken,
      getRefreshCookieOptions()
    );

    return response;
  } catch {
    return apiError("Failed to refresh session.", 500, "INTERNAL_SERVER_ERROR");
  }
}

