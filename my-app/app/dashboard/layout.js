import { cookies, headers } from "next/headers";
import { redirect } from "next/navigation";
import { REFRESH_COOKIE_NAME } from "@/lib/auth/index";
import { getSessionUser } from "@/lib/session/index";
import DashboardNav from "./_components/dashboard-nav";
import SessionKeeper from "./_components/session-keeper";

export const metadata = {
  title: { absolute: "Dashboard · PEEK-A-BOO" },
};

/** Same-site paths only; proxy.js passes the requested path in x-pkb-path. */
function currentPath(value) {
  return typeof value === "string" && value.startsWith("/dashboard") && !value.startsWith("//")
    ? value
    : "/dashboard";
}

export default async function DashboardLayout({ children }) {
  const user = await getSessionUser();

  if (!user) {
    // S2: access tokens last 15 minutes. With a refresh token, rotate it and
    // come back once; pkb_refreshed stops a loop if that did not help.
    const cookieStore = await cookies();
    if (cookieStore.get(REFRESH_COOKIE_NAME)?.value && !cookieStore.get("pkb_refreshed")) {
      const path = currentPath((await headers()).get("x-pkb-path"));
      redirect(`/api/auth/refresh?next=${encodeURIComponent(path)}`);
    }
    redirect("/login");
  }

  return (
    <div className="min-h-screen bg-bg-0 text-fg-0">
      <a
        href="#main"
        className="sr-only z-50 rounded-sm bg-bg-2 px-3 py-2 text-dense text-fg-0 focus:not-sr-only focus:fixed focus:left-3 focus:top-3"
      >
        Skip to content
      </a>
      <SessionKeeper />
      <div className="mx-auto flex min-h-screen max-w-[1920px] flex-col lg:flex-row">
        <DashboardNav
          fullName={user.fullName || ""}
          role={user.role}
        />
        <main id="main" tabIndex={-1} className="pkb-canvas min-w-0 flex-1 bg-bg-0 outline-none">
          {children}
        </main>
      </div>
    </div>
  );
}
