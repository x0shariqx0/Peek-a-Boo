import { cookies } from "next/headers";
import { AUTH_COOKIE_NAME, verifyJwt } from "@/lib/auth/index";

export async function getSessionUser() {
  const cookieStore = await cookies();
  const token = cookieStore.get(AUTH_COOKIE_NAME)?.value;

  if (!token) {
    return null;
  }

  const payload = verifyJwt(token);
  if (!payload?.sub) {
    return null;
  }

  return {
    id: payload.sub,
    email: payload.email || "",
    fullName: payload.fullName || "",
    role: payload.role === "admin" ? "admin" : "user",
  };
}

