import { cookies } from "next/headers";
import {
  AUTH_COOKIE_NAME,
  REFRESH_COOKIE_NAME,
  getAuthCookieOptions,
  getRefreshCookieOptions,
  signJwt,
  signRefreshToken,
  verifyJwt,
} from "@/lib/auth/index";
import { createSessionRecord, isFamilyActive } from "@/lib/auth/sessions";
import { findUserById } from "@/lib/users/store";

/**
 * The user behind an access token, or null (S2). The token must be valid and
 * unexpired, carry a session family id (`sid`) that is still active, and
 * belong to a user that still exists. Name, e-mail and role come from the
 * user record, not the token, so a role change applies at once.
 */
export async function resolveAccessToken(token) {
  if (!token) return null;
  const payload = verifyJwt(token);
  if (!payload?.sub || !payload.sid) return null;

  try {
    if (!(await isFamilyActive(payload.sid, payload.sub))) return null;
    const user = await findUserById(payload.sub);
    if (!user) return null;
    return {
      id: user.id,
      email: user.email,
      fullName: user.fullName,
      role: user.role === "admin" ? "admin" : "user",
      sid: payload.sid,
    };
  } catch (error) {
    console.error("[session] could not resolve the access token:", error?.message);
    return null;
  }
}

/** The signed-in user for server components and route handlers. */
export async function getSessionUser() {
  const cookieStore = await cookies();
  return resolveAccessToken(cookieStore.get(AUTH_COOKIE_NAME)?.value);
}

/** The signed-in user from a request's cookie or `Authorization: Bearer`. */
export async function getRequestUser(request) {
  const token =
    request.cookies?.get(AUTH_COOKIE_NAME)?.value ||
    request.headers.get("authorization")?.replace(/^Bearer\s+/i, "");
  return resolveAccessToken(token);
}

/** Sign an access token for a user in a session family. */
export function signAccessToken(user, familyId) {
  return signJwt({
    sub: user.id,
    sid: familyId,
    email: user.email,
    fullName: user.fullName,
    role: user.role,
  });
}

/**
 * Start a session (login, register) or continue a family (refresh): store a
 * new refresh session and return both tokens.
 */
export async function issueSession({ user, ipAddress, userAgent, familyId = null }) {
  const { token: refreshToken, jti, exp } = signRefreshToken({
    sub: user.id,
    role: user.role,
  });
  const family = familyId || jti;
  await createSessionRecord({
    jti,
    familyId: family,
    userId: user.id,
    ipAddress,
    userAgent,
    expiresAt: exp,
  });
  return { accessToken: signAccessToken(user, family), refreshToken, familyId: family };
}

export function setSessionCookies(response, { accessToken, refreshToken }) {
  response.cookies.set(AUTH_COOKIE_NAME, accessToken, getAuthCookieOptions());
  if (refreshToken) {
    response.cookies.set(REFRESH_COOKIE_NAME, refreshToken, getRefreshCookieOptions());
  }
  return response;
}

export function clearSessionCookies(response) {
  response.cookies.set(AUTH_COOKIE_NAME, "", { ...getAuthCookieOptions(), maxAge: 0 });
  response.cookies.set(REFRESH_COOKIE_NAME, "", { ...getRefreshCookieOptions(), maxAge: 0 });
  return response;
}
