import { cookies } from "next/headers";
import { AUTH_COOKIE_NAME, verifyJwt } from "@/lib/auth/index";
import { apiError, apiSuccess } from "@/lib/api/response";

export const runtime = "nodejs";

export async function GET() {
  const cookieStore = await cookies();
  const token = cookieStore.get(AUTH_COOKIE_NAME)?.value;

  if (!token) {
    return apiError("Unauthorized.", 401, "UNAUTHORIZED");
  }

  const payload = verifyJwt(token);
  if (!payload) {
    return apiError("Unauthorized.", 401, "UNAUTHORIZED");
  }

  return apiSuccess({
    user: {
      id: payload.sub,
      email: payload.email,
      fullName: payload.fullName,
      role: payload.role === "admin" ? "admin" : "user",
    },
  });
}
