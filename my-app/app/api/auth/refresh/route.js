import { NextResponse } from "next/server";
import { REFRESH_COOKIE_NAME, verifyRefreshToken } from "@/lib/auth/index";
import {
  ROTATION_GRACE_MS,
  claimSessionForRotation,
  familyOf,
  findSession,
  isFamilyActive,
  revokeFamily,
} from "@/lib/auth/sessions";
import { extractClientInfo, logAuditEvent } from "@/lib/security/audit-logger";
import { clearSessionCookies, issueSession, setSessionCookies } from "@/lib/session/index";
import { findUserById } from "@/lib/users/store";
import { apiError, apiSuccess } from "@/lib/api/response";

export const runtime = "nodejs";

/**
 * Rotate the refresh token. Returns { tokens, user } on success, { benign }
 * when another request of the same browser rotated the token a moment ago,
 * or { status, code, message } on failure.
 *
 * S13: a rotated token replayed after the grace period means the token was
 * copied. The whole session family is revoked, so the copy and the original
 * both stop working.
 */
async function rotate(request) {
  const refreshToken = request.cookies.get(REFRESH_COOKIE_NAME)?.value;
  if (!refreshToken) {
    return { status: 401, code: "UNAUTHORIZED", message: "Missing refresh token." };
  }

  const payload = verifyRefreshToken(refreshToken);
  if (!payload?.sub || !payload?.jti) {
    return { status: 401, code: "INVALID_TOKEN", message: "Invalid or expired refresh token." };
  }

  const client = extractClientInfo(request);
  const session = await claimSessionForRotation(payload.jti);

  if (!session) {
    const previous = await findSession(payload.jti);
    if (previous?.revokedReason === "rotated" && previous.userId === payload.sub) {
      const familyId = familyOf(previous);
      const age = Date.now() - Date.parse(previous.rotatedAt || previous.revokedAt || 0);
      if (age < ROTATION_GRACE_MS && (await isFamilyActive(familyId, payload.sub))) {
        return { benign: true };
      }
      const revokedCount = await revokeFamily(familyId, "refresh_reuse");
      await logAuditEvent({
        action: "AUTH_REFRESH_REUSE",
        userId: payload.sub,
        ...client,
        status: "WARNING",
        details: { familyRevoked: true, revokedCount },
      });
    }
    return { status: 401, code: "SESSION_REVOKED", message: "Session has been revoked or expired." };
  }

  if (session.userId !== payload.sub) {
    return { status: 401, code: "SESSION_REVOKED", message: "Session has been revoked or expired." };
  }

  const user = await findUserById(payload.sub);
  if (!user) {
    await revokeFamily(familyOf(session), "user_missing");
    return { status: 401, code: "SESSION_REVOKED", message: "Session has been revoked or expired." };
  }

  const tokens = await issueSession({
    user,
    ipAddress: client.ipAddress,
    userAgent: client.userAgent,
    familyId: familyOf(session),
  });
  return { tokens, user };
}

export async function POST(request) {
  try {
    const result = await rotate(request);
    if (result.benign) {
      return apiSuccess({ refreshed: true });
    }
    if (!result.tokens) {
      return clearSessionCookies(apiError(result.message, result.status, result.code));
    }
    const { user, tokens } = result;
    const response = apiSuccess({
      refreshed: true,
      user: {
        id: user.id,
        email: user.email,
        fullName: user.fullName,
        role: user.role,
      },
    });
    return setSessionCookies(response, tokens);
  } catch (error) {
    console.error("[auth/refresh] failed:", error);
    return apiError("Failed to refresh session.", 500, "INTERNAL_SERVER_ERROR");
  }
}

/**
 * Only same-site paths, never `//host` or a scheme. Control characters and
 * whitespace are refused too: browsers drop tab, CR and LF while parsing a
 * Location, so `/\t/evil.example` would become `//evil.example`, and CR/LF
 * cannot go in a header at all.
 */
function safeNext(value) {
  if (
    typeof value !== "string" ||
    !value.startsWith("/") ||
    value.startsWith("//") ||
    value.includes("\\") ||
    /[\u0000- \u007f]/.test(value)
  ) {
    return "/dashboard";
  }
  return value;
}

/**
 * Page loads with an expired access token come here (see the dashboard
 * layout): rotate, then go back to the page, or to the login page.
 */
export async function GET(request) {
  const next = safeNext(new URL(request.url).searchParams.get("next"));
  let result;
  try {
    result = await rotate(request);
  } catch (error) {
    console.error("[auth/refresh] failed:", error);
    result = { status: 500 };
  }

  if (result.tokens || result.benign) {
    const response = redirectTo(next);
    if (result.tokens) setSessionCookies(response, result.tokens);
    // One refresh per page load: the layout sends the user to /login
    // instead of back here if the page still sees no session.
    response.cookies.set("pkb_refreshed", "1", {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "strict",
      path: "/",
      maxAge: 10,
    });
    return response;
  }

  return clearSessionCookies(redirectTo("/login"));
}

// A relative Location, so the redirect stays on the host the browser used
// even behind a reverse proxy.
function redirectTo(path) {
  return new NextResponse(null, { status: 303, headers: { Location: path } });
}
