import { cookies } from "next/headers";
import {
  AUTH_COOKIE_NAME,
  hashPassword,
  verifyJwt,
  verifyPassword,
} from "@/lib/auth/index";
import { revokeAllUserSessions } from "@/lib/auth/sessions";
import { extractClientInfo, logAuditEvent } from "@/lib/security/audit-logger";
import { findUserById, updateUserPassword } from "@/lib/users/store";
import { apiError, apiSuccess } from "@/lib/api/response";
import { validateJson } from "@/lib/api/validation";
import { updatePasswordSchema } from "@/lib/api/schemas";

export const runtime = "nodejs";

async function getAuthPayload() {
  const cookieStore = await cookies();
  const token = cookieStore.get(AUTH_COOKIE_NAME)?.value;
  if (!token) {
    return null;
  }
  const payload = verifyJwt(token);
  if (!payload?.sub) {
    return null;
  }
  return payload;
}

export async function PATCH(request) {
  const { ipAddress, userAgent } = extractClientInfo(request);

  const payload = await getAuthPayload();
  if (!payload) {
    return apiError("Unauthorized.", 401, "UNAUTHORIZED");
  }

  const validation = await validateJson(request, updatePasswordSchema);
  if (!validation.success) {
    return validation.response;
  }

  const { currentPassword, newPassword } = validation.data;

  try {
    const user = await findUserById(payload.sub);
    if (!user) {
      return apiError("User not found.", 404, "NOT_FOUND");
    }

    if (!verifyPassword(currentPassword, user.passwordHash)) {
      await logAuditEvent({
        action: "PASSWORD_CHANGE_FAILED",
        userId: user.id,
        ipAddress,
        userAgent,
        status: "FAILURE",
        details: { reason: "INCORRECT_CURRENT_PASSWORD" },
      });
      return apiError("Current password is incorrect.", 401, "INVALID_CREDENTIALS");
    }

    const updated = await updateUserPassword(
      user.id,
      hashPassword(newPassword)
    );

    if (!updated) {
      return apiError("User not found.", 404, "NOT_FOUND");
    }

    // Invalidate all existing sessions upon password change
    try {
      await revokeAllUserSessions(user.id);
    } catch {
      // Non-blocking
    }

    await logAuditEvent({
      action: "PASSWORD_CHANGE_SUCCESS",
      userId: user.id,
      ipAddress,
      userAgent,
      status: "SUCCESS",
      details: { email: user.email },
    });

    return apiSuccess({ message: "Password updated successfully." });
  } catch {
    return apiError("Failed to update password.", 500, "INTERNAL_SERVER_ERROR");
  }
}
