import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { AUTH_COOKIE_NAME, verifyJwt } from "@/lib/auth/index";

export default async function RootRedirect() {
  const cookieStore = await cookies();
  const token = cookieStore.get(AUTH_COOKIE_NAME)?.value;
  const payload = token ? verifyJwt(token) : null;

  if (payload) {
    redirect("/dashboard");
  }

  redirect("/login");
}

