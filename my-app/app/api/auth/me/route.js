import { getSessionUser } from "@/lib/session/index";
import { apiError, apiSuccess } from "@/lib/api/response";

export const runtime = "nodejs";

export async function GET() {
  const user = await getSessionUser();
  if (!user) {
    return apiError("Unauthorized.", 401, "UNAUTHORIZED");
  }

  return apiSuccess({
    user: {
      id: user.id,
      email: user.email,
      fullName: user.fullName,
      role: user.role,
    },
  });
}
