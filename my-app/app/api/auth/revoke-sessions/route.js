import { revokeAllUserSessions } from "@/lib/auth/sessions";
import { extractClientInfo, logAuditEvent } from "@/lib/security/audit-logger";
import { getRequestUser } from "@/lib/session/index";
import { apiError, apiSuccess } from "@/lib/api/response";

export const runtime = "nodejs";

/** End every other session of the user; this browser stays signed in (S2). */
export async function POST(request) {
  const client = extractClientInfo(request);

  const user = await getRequestUser(request);
  if (!user) {
    return apiError("Unauthorized", 401, "UNAUTHORIZED");
  }

  try {
    const revokedCount = await revokeAllUserSessions(user.id, { exceptFamilyId: user.sid });

    await logAuditEvent({
      action: "SESSIONS_REVOKE_ALL",
      userId: user.id,
      ...client,
      status: "SUCCESS",
      details: { revokedCount },
    });

    return apiSuccess({
      revokedAll: true,
      revokedCount,
      message: "All other sessions have been signed out.",
    });
  } catch (error) {
    console.error("[auth/revoke-sessions] failed:", error);
    return apiError("Failed to revoke sessions.", 500, "INTERNAL_SERVER_ERROR");
  }
}
