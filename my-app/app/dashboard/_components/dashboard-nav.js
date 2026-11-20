"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useState } from "react";
import { ThemeToggle } from "@/components/theme-toggle";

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
    <aside className="w-72 border-r border-red-600/30 bg-gradient-to-b from-zinc-100 to-white text-zinc-900 dark:from-zinc-900 dark:to-black dark:text-white transition-colors">
      <div className="sticky top-0 flex h-screen flex-col p-6">
        <div>
          <h1 className="text-2xl font-bold tracking-wide">
            <span className="text-red-600">PEEK</span>-A-BOO
          </h1>
          <p className="mt-1 text-xs text-zinc-500 dark:text-zinc-400">
            Secure Binary Framework
          </p>
        </div>

        <nav className="mt-8 space-y-2">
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
                    ? "border-red-600 bg-red-600/10 text-red-600 dark:text-red-300 font-medium"
                    : "border-zinc-300 dark:border-zinc-800 text-zinc-600 dark:text-zinc-300 hover:border-red-600/60 hover:bg-red-600/5"
                }`}
              >
                {item.label}
              </Link>
            );
          })}
        </nav>

        <div className="mt-auto space-y-4 pt-4 border-t border-zinc-200 dark:border-zinc-800">
          <div className="flex items-center justify-between">
            <span className="text-xs text-zinc-500 dark:text-zinc-400">Theme</span>
            <ThemeToggle />
          </div>

          {fullName && (
            <p className="text-xs text-zinc-500 dark:text-zinc-400">
              Signed in as <span className="text-zinc-800 dark:text-zinc-200 font-medium">{fullName}</span>
            </p>
          )}

          <button
            onClick={handleLogout}
            disabled={isLoggingOut}
            className="w-full rounded border border-red-600 px-3 py-2 text-sm text-red-600 dark:text-red-400 hover:bg-red-600/10 disabled:opacity-60 transition"
          >
            {isLoggingOut ? "Logging out..." : "Logout"}
          </button>
        </div>
      </div>
    </aside>
  );
}
