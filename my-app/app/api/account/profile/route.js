import { cookies } from "next/headers";
import {
  AUTH_COOKIE_NAME,
  getAuthCookieOptions,
  signJwt,
  verifyJwt,
} from "@/lib/auth/index";
import { findUserById, updateUserProfile } from "@/lib/users/store";
import { apiError, apiSuccess } from "@/lib/api/response";
import { validateJson } from "@/lib/api/validation";
import { updateProfileSchema } from "@/lib/api/schemas";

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

export async function GET() {
  const payload = await getAuthPayload();
  if (!payload) {
    return apiError("Unauthorized.", 401, "UNAUTHORIZED");
  }

  const user = await findUserById(payload.sub);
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
  const payload = await getAuthPayload();
  if (!payload) {
    return apiError("Unauthorized.", 401, "UNAUTHORIZED");
  }

  const validation = await validateJson(request, updateProfileSchema);
  if (!validation.success) {
    return validation.response;
  }

  const { fullName, email } = validation.data;

  try {
    const { user, error } = await updateUserProfile(payload.sub, {
      fullName,
      email,
    });

    if (error === "not_found") {
      return apiError("User not found.", 404, "NOT_FOUND");
    }

    if (error === "email_taken") {
      return apiError("Email already in use.", 409, "EMAIL_TAKEN");
    }

    const token = signJwt({
      sub: user.id,
      email: user.email,
      fullName: user.fullName,
      role: user.role,
    });

    const response = apiSuccess({
      user: {
        id: user.id,
        fullName: user.fullName,
        email: user.email,
        role: user.role,
      },
    });

    response.cookies.set(AUTH_COOKIE_NAME, token, getAuthCookieOptions());
    return response;
  } catch {
    return apiError("Failed to update profile.", 500, "INTERNAL_SERVER_ERROR");
  }
}
