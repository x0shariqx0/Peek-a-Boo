import { AUTH_COOKIE_NAME, verifyJwt } from "@/lib/auth/index";
import { revokeAllUserSessions } from "@/lib/auth/sessions";
import { extractClientInfo, logAuditEvent } from "@/lib/security/audit-logger";
import { apiError, apiSuccess } from "@/lib/api/response";

export const runtime = "nodejs";

export async function POST(request) {
  const { ipAddress, userAgent } = extractClientInfo(request);

  const token =
    request.cookies.get(AUTH_COOKIE_NAME)?.value ||
    request.headers.get("authorization")?.replace(/^Bearer\s+/i, "");

  if (!token) {
    return apiError("Unauthorized", 401, "UNAUTHORIZED");
  }

  const payload = verifyJwt(token);
  if (!payload?.sub) {
    return apiError("Invalid session", 401, "INVALID_SESSION");
  }

  try {
    const revokedCount = await revokeAllUserSessions(payload.sub);

    await logAuditEvent({
      action: "SESSIONS_REVOKE_ALL",
      userId: payload.sub,
      ipAddress,
      userAgent,
      status: "SUCCESS",
      details: { revokedCount },
    });

    return apiSuccess({
      revokedAll: true,
      revokedCount,
      message: "All active sessions have been successfully invalidated.",
    });
  } catch {
    return apiError("Failed to revoke sessions.", 500, "INTERNAL_SERVER_ERROR");
  }
}
