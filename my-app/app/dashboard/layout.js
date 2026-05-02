import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { AUTH_COOKIE_NAME, verifyJwt } from "@/lib/auth/index";
import DashboardNav from "./_components/dashboard-nav";

export default async function DashboardLayout({ children }) {
  const cookieStore = await cookies();
  const token = cookieStore.get(AUTH_COOKIE_NAME)?.value;

  if (!token) {
    redirect("/login");
  }

  const payload = verifyJwt(token);
  if (!payload) {
    redirect("/login");
  }

  return (
    <main className="min-h-screen bg-black text-white">
      <div className="mx-auto flex min-h-screen max-w-7xl">
        <DashboardNav
          fullName={payload.fullName || ""}
          role={payload.role === "admin" ? "admin" : "user"}
        />
        <section className="flex-1 border-l border-red-600/30 bg-gradient-to-b from-zinc-950 to-black">
          {children}
        </section>
      </div>
    </main>
  );
}

