"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useState } from "react";

function buildNavItems(role) {
  const baseItems = [
    { href: "/dashboard", label: "Dashboard" },
    { href: "/dashboard/new-analysis", label: "New Analysis" },
    { href: "/dashboard/jobs", label: "My Jobs" },
    { href: "/dashboard/artifacts", label: "Artifacts" },
    { href: "/dashboard/reports", label: "Reports" },
    { href: "/dashboard/settings", label: "Settings" },
    { href: "/dashboard/help", label: "Help" },
  ];

  if (role === "admin") {
    baseItems.splice(6, 0, { href: "/dashboard/admin", label: "Admin Panel" });
    baseItems.splice(7, 0, { href: "/dashboard/system", label: "System Health" });
  }

  return baseItems;
}

export default function DashboardNav({ fullName, role = "user" }) {
  const pathname = usePathname();
  const router = useRouter();
  const [isLoggingOut, setIsLoggingOut] = useState(false);
  const navItems = buildNavItems(role);

  const handleLogout = async () => {
    setIsLoggingOut(true);
    try {
      await fetch("/api/auth/logout", { method: "POST" });
    } finally {
      router.replace("/login");
    }
  };

  return (
    <aside className="w-72 border-r border-red-600/30 bg-gradient-to-b from-zinc-900 to-black">
      <div className="sticky top-0 flex h-screen flex-col p-6">
        <div>
          <h1 className="text-2xl font-bold tracking-wide">
            <span className="text-red-600">PEEK</span>-A-BOO
          </h1>
          <p className="mt-1 text-xs text-gray-400">Secure Binary Framework</p>
        </div>

        <nav className="mt-10 space-y-2">
          {navItems.map((item) => {
            const isActive =
              pathname === item.href ||
              (item.href !== "/dashboard" && pathname.startsWith(`${item.href}/`));
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`block rounded border px-3 py-2 text-sm transition ${
                  isActive
                    ? "border-red-600 bg-red-600/10 text-red-300"
                    : "border-zinc-800 text-gray-300 hover:border-red-600/60 hover:bg-red-600/5"
                }`}
              >
                {item.label}
              </Link>
            );
          })}
        </nav>

        <div className="mt-auto space-y-3">
          {fullName && (
            <p className="text-xs text-gray-400">
              Signed in as <span className="text-gray-200">{fullName}</span>
            </p>
          )}
          <button
            onClick={handleLogout}
            disabled={isLoggingOut}
            className="w-full rounded border border-red-600 px-3 py-2 text-sm hover:bg-red-600/10 disabled:opacity-60"
          >
            {isLoggingOut ? "Logging out..." : "Logout"}
          </button>
        </div>
      </div>
    </aside>
  );
}

