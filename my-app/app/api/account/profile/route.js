import { verifyPasswordAsync } from "@/lib/auth/index";
import { revokeAllUserSessions } from "@/lib/auth/sessions";
import { extractClientInfo, logAuditEvent } from "@/lib/security/audit-logger";
import { enforceRateLimit, rateLimitHeaders } from "@/lib/security/rate-limit";
import { getSessionUser, setSessionCookies, signAccessToken } from "@/lib/session/index";
import { findUserById, updateUserProfile } from "@/lib/users/store";
import { apiError, apiSuccess } from "@/lib/api/response";
import { validateJson } from "@/lib/api/validation";
import { updateProfileSchema } from "@/lib/api/schemas";

export const runtime = "nodejs";

export async function GET() {
  const sessionUser = await getSessionUser();
  if (!sessionUser) {
    return apiError("Unauthorized.", 401, "UNAUTHORIZED");
  }

  const user = await findUserById(sessionUser.id);
  if (!user) {
    return apiError("User not found.", 404, "NOT_FOUND");
  }

  return apiSuccess({
    user: {
      id: user.id,
      fullName: user.fullName,
      email: user.email,
      role: user.role,
    },
  });
}

export async function PATCH(request) {
  const client = extractClientInfo(request);
  const sessionUser = await getSessionUser();
  if (!sessionUser) {
    return apiError("Unauthorized.", 401, "UNAUTHORIZED");
  }

  const validation = await validateJson(request, updateProfileSchema);
  if (!validation.success) {
    return validation.response;
  }

  const { fullName, email, currentPassword } = validation.data;

  try {
    const current = await findUserById(sessionUser.id);
    if (!current) {
      return apiError("User not found.", 404, "NOT_FOUND");
    }

    // S4: the e-mail is the login name, so changing it needs the password.
    const emailChanged = email !== current.email;
    if (emailChanged) {
      const rateLimit = enforceRateLimit(request, "account:email", {
        maxAttempts: 10,
        windowMs: 10 * 60 * 1000,
        key: current.id,
      });
      if (rateLimit.limited) {
        return apiError("Too many attempts. Please try again later.", 429, "RATE_LIMITED", null, {}, rateLimitHeaders(rateLimit));
      }
      if (!currentPassword) {
        return apiError(
          "Enter your current password to change your e-mail.",
          400,
          "PASSWORD_REQUIRED",
          [{ path: ["currentPassword"], message: "Current password is required." }]
        );
      }
      if (!(await verifyPasswordAsync(currentPassword, current.passwordHash))) {
        await logAuditEvent({
          action: "EMAIL_CHANGE_FAILED",
          userId: current.id,
          ...client,
          status: "FAILURE",
          details: { reason: "INCORRECT_CURRENT_PASSWORD" },
        });
        return apiError("Current password is incorrect.", 401, "INVALID_CREDENTIALS");
      }
    }

    const { user, error } = await updateUserProfile(current.id, {
      fullName,
      email,
    });

    if (error === "not_found") {
      return apiError("User not found.", 404, "NOT_FOUND");
    }

    if (error === "email_taken") {
      return apiError("Email already in use.", 409, "EMAIL_TAKEN");
    }

    if (emailChanged) {
      // Other sessions were opened with the old e-mail: end them.
      const revokedCount = await revokeAllUserSessions(user.id, {
        exceptFamilyId: sessionUser.sid,
        reason: "email_change",
      });
      await logAuditEvent({
        action: "EMAIL_CHANGE_SUCCESS",
        userId: user.id,
        ...client,
        status: "SUCCESS",
        details: { from: current.email, to: user.email, revokedCount },
      });
    }

    const response = apiSuccess({
      user: {
        id: user.id,
        fullName: user.fullName,
        email: user.email,
        role: user.role,
      },
    });

    return setSessionCookies(response, { accessToken: signAccessToken(user, sessionUser.sid) });
  } catch (error) {
    console.error("[account/profile] failed:", error);
    return apiError("Failed to update profile.", 500, "INTERNAL_SERVER_ERROR");
  }
}
