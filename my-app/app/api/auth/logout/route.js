import { AUTH_COOKIE_NAME, REFRESH_COOKIE_NAME, verifyJwt, verifyRefreshToken } from "@/lib/auth/index";
import { familyOf, findSession, revokeFamily } from "@/lib/auth/sessions";
import { extractClientInfo, logAuditEvent } from "@/lib/security/audit-logger";
import { clearSessionCookies } from "@/lib/session/index";
import { apiSuccess } from "@/lib/api/response";

export const runtime = "nodejs";

/**
 * End this browser's session family (S2): the refresh token and every access
 * token issued from it stop working at once.
 */
export async function POST(request) {
  let familyId = null;
  let userId = null;

  const refreshPayload = verifyRefreshToken(request.cookies.get(REFRESH_COOKIE_NAME)?.value || "");
  if (refreshPayload?.jti) {
    try {
      const session = await findSession(refreshPayload.jti);
      if (session?.userId === refreshPayload.sub) {
        familyId = familyOf(session);
        userId = session.userId;
      }
    } catch {
      // Fall back to the access token below.
    }
  }
  if (!familyId) {
    const accessPayload = verifyJwt(request.cookies.get(AUTH_COOKIE_NAME)?.value || "");
    familyId = accessPayload?.sid || null;
    userId = accessPayload?.sub || null;
  }

  if (familyId) {
    try {
      await revokeFamily(familyId, "logout");
      await logAuditEvent({
        action: "AUTH_LOGOUT",
        userId,
        ...extractClientInfo(request),
        status: "SUCCESS",
      });
    } catch (error) {
      console.error("[auth/logout] could not revoke the session:", error?.message);
    }
  }

  return clearSessionCookies(apiSuccess({ loggedOut: true }));
}
