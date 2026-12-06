import { hashPasswordAsync, verifyPasswordAsync } from "@/lib/auth/index";
import { revokeAllUserSessions } from "@/lib/auth/sessions";
import { extractClientInfo, logAuditEvent } from "@/lib/security/audit-logger";
import { enforceRateLimit, rateLimitHeaders } from "@/lib/security/rate-limit";
import { getSessionUser } from "@/lib/session/index";
import { findUserById, updateUserPassword } from "@/lib/users/store";
import { apiError, apiSuccess } from "@/lib/api/response";
import { validateJson } from "@/lib/api/validation";
import { updatePasswordSchema } from "@/lib/api/schemas";

export const runtime = "nodejs";

export async function PATCH(request) {
  const client = extractClientInfo(request);

  const sessionUser = await getSessionUser();
  if (!sessionUser) {
    return apiError("Unauthorized.", 401, "UNAUTHORIZED");
  }

  // A stolen session must not be able to guess the current password.
  const rateLimit = enforceRateLimit(request, "account:password", {
    maxAttempts: 10,
    windowMs: 10 * 60 * 1000,
    key: sessionUser.id,
  });
  if (rateLimit.limited) {
    return apiError("Too many attempts. Please try again later.", 429, "RATE_LIMITED", null, {}, rateLimitHeaders(rateLimit));
  }

  const validation = await validateJson(request, updatePasswordSchema);
  if (!validation.success) {
    return validation.response;
  }

  const { currentPassword, newPassword } = validation.data;

  try {
    const user = await findUserById(sessionUser.id);
    if (!user) {
      return apiError("User not found.", 404, "NOT_FOUND");
    }

    if (!(await verifyPasswordAsync(currentPassword, user.passwordHash))) {
      await logAuditEvent({
        action: "PASSWORD_CHANGE_FAILED",
        userId: user.id,
        ...client,
        status: "FAILURE",
        details: { reason: "INCORRECT_CURRENT_PASSWORD" },
      });
      return apiError("Current password is incorrect.", 401, "INVALID_CREDENTIALS");
    }

    const updated = await updateUserPassword(user.id, await hashPasswordAsync(newPassword));
    if (!updated) {
      return apiError("User not found.", 404, "NOT_FOUND");
    }

    // S2: every other session ends now; this browser stays signed in.
    const revokedCount = await revokeAllUserSessions(user.id, {
      exceptFamilyId: sessionUser.sid,
      reason: "password_change",
    });

    await logAuditEvent({
      action: "PASSWORD_CHANGE_SUCCESS",
      userId: user.id,
      ...client,
      status: "SUCCESS",
      details: { email: user.email, revokedCount },
    });

    return apiSuccess({ message: "Password updated successfully." });
  } catch (error) {
    console.error("[account/password] failed:", error);
    return apiError("Failed to update password.", 500, "INTERNAL_SERVER_ERROR");
  }
}
