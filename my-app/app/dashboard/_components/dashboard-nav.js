"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useRef, useState } from "react";
import { ThemeToggle } from "@/components/theme-toggle";
import { PkbMark } from "@/ui/pkb-mark";

/** One stroke icon set for the nav: 16px grid, 1.5 stroke, round joins. */
const ICONS = {
  dashboard: <><rect x="2.5" y="2.5" width="4.5" height="4.5" rx="1" /><rect x="9" y="2.5" width="4.5" height="4.5" rx="1" /><rect x="2.5" y="9" width="4.5" height="4.5" rx="1" /><rect x="9" y="9" width="4.5" height="4.5" rx="1" /></>,
  analyze: <><circle cx="8" cy="8" r="5.5" /><path d="M8 5.5v5M5.5 8h5" /></>,
  jobs: <><path d="M5.5 4h8M5.5 8h8M5.5 12h8" /><path d="M2.5 4h.01M2.5 8h.01M2.5 12h.01" /></>,
  artifacts: <><path d="M8 2 13.5 5v6L8 14 2.5 11V5z" /><path d="M2.5 5 8 8l5.5-3M8 8v6" /></>,
  reports: <><path d="M4 2h5.5L12.5 5v8.5a.5.5 0 0 1-.5.5H4a.5.5 0 0 1-.5-.5V2.5A.5.5 0 0 1 4 2z" /><path d="M9.5 2v3h3M5.5 8.5h5M5.5 11h3.5" /></>,
  admin: <><path d="M8 1.75 13 3.75v4c0 3-2.25 5.25-5 6.5-2.75-1.25-5-3.5-5-6.5v-4z" /><path d="m6 8 1.5 1.5L10.5 6.5" /></>,
  health: <path d="M1.75 8.5h2.75l1.75-4 3 7.5 1.75-3.5h3.25" />,
  settings: <><path d="M2.5 4.5h6M11.5 4.5h2M2.5 11.5h2M7.5 11.5h6" /><circle cx="10" cy="4.5" r="1.5" /><circle cx="6" cy="11.5" r="1.5" /></>,
  help: <><circle cx="8" cy="8" r="5.75" /><path d="M6.4 6.4a1.7 1.7 0 0 1 3.25.6c0 1.1-1.65 1.4-1.65 2.4" /><path d="M8 11.5h.01" /></>,
};

function NavIcon({ name, className }) {
  return (
    <svg viewBox="0 0 16 16" aria-hidden="true" className={className} fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
      {ICONS[name]}
    </svg>
  );
}

/** Navigation in groups: the analysis workflow first, admin tools apart, account last. */
function buildNavGroups(role) {
  const groups = [
    {
      label: "Analysis",
      items: [
        { href: "/dashboard", label: "Dashboard", icon: "dashboard" },
        { href: "/dashboard/new-analysis", label: "New Analysis", icon: "analyze" },
        { href: "/dashboard/jobs", label: "My Jobs", icon: "jobs" },
        { href: "/dashboard/artifacts", label: "Artifacts", icon: "artifacts" },
        { href: "/dashboard/reports", label: "Reports", icon: "reports" },
      ],
    },
  ];
  if (role === "admin") {
    groups.push({
      label: "Admin",
      items: [
        { href: "/dashboard/admin", label: "Admin Panel", icon: "admin" },
        { href: "/dashboard/system", label: "System Health", icon: "health" },
      ],
    });
  }
  groups.push({
    label: "Account",
    items: [
      { href: "/dashboard/settings", label: "Settings", icon: "settings" },
      { href: "/dashboard/help", label: "Help", icon: "help" },
    ],
  });
  return groups;
}

export default function DashboardNav({ fullName, role = "user" }) {
  const pathname = usePathname();
  const router = useRouter();
  const [isLoggingOut, setIsLoggingOut] = useState(false);
  const groups = buildNavGroups(role);
  // Below lg the nav is a top bar with a menu; the menu closes when the route changes.
  const [openOn, setOpenOn] = useState(null);
  const menuOpen = openOn === pathname;
  const menuButton = useRef(null);
  // Escape closes the open menu and puts focus back on its button (APG disclosure).
  const closeOnEscape = (e) => {
    if (e.key === "Escape" && menuOpen) {
      setOpenOn(null);
      menuButton.current?.focus();
    }
  };

  const handleLogout = async () => {
    setIsLoggingOut(true);
    try {
      await fetch("/api/auth/logout", { method: "POST" });
    } finally {
      router.replace("/login");
    }
  };

  const brand = (
    <span className="pkb-mark flex items-center gap-2 text-[1.1875rem] font-bold tracking-[0.04em]">
      <PkbMark className="h-6 w-6 shrink-0 text-fg-0" />
      <span>
        <span className="text-accent-text">PEEK</span>-A-BOO
      </span>
    </span>
  );

  const initials = (fullName || "?")
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0].toUpperCase())
    .join("");

  const links = (
    <nav className="space-y-6" aria-label="Main">
      {groups.map((g) => (
        <div key={g.label} role="group" aria-labelledby={`nav-group-${g.label}`}>
          <div id={`nav-group-${g.label}`} className="mb-1.5 px-3 text-label font-medium text-fg-faint">
            {g.label}
          </div>
          <ul className="space-y-1">
            {g.items.map((item) => {
              const isActive = pathname === item.href || (item.href !== "/dashboard" && pathname.startsWith(`${item.href}/`));
              return (
                <li key={item.href}>
                  <Link
                    href={item.href}
                    aria-current={isActive ? "page" : undefined}
                    className={`group flex items-center gap-3 rounded-md px-3 py-[0.4375rem] text-body leading-6 transition-colors duration-(--dur-fast) ${
                      isActive
                        ? "bg-bg-2 font-semibold text-fg-0"
                        : "font-medium text-fg-2 hover:bg-bg-hover hover:text-fg-0"
                    }`}
                  >
                    <NavIcon
                      name={item.icon}
                      className={`h-4 w-4 shrink-0 transition-colors duration-(--dur-fast) ${
                        isActive ? "text-accent-text" : "text-fg-muted group-hover:text-fg-1"
                      }`}
                    />
                    {item.label}
                  </Link>
                </li>
              );
            })}
          </ul>
        </div>
      ))}
    </nav>
  );

  const account = (
    <div className="space-y-3 border-t border-line pt-4">
      <div role="group" aria-label="Theme">
        <ThemeToggle />
      </div>
      <div className="flex items-center gap-2.5 pl-1">
        <span
          aria-hidden="true"
          className="flex h-9 w-9 shrink-0 items-center justify-center rounded-md border border-line-strong bg-bg-2 text-dense font-semibold tracking-[0.02em] text-fg-0"
        >
          {initials}
        </span>
        <div className="min-w-0 flex-1 leading-tight">
          <p className="truncate text-[0.875rem] font-semibold text-fg-0" title={fullName || undefined}>
            {fullName || "Signed in"}
          </p>
          <p className="text-label text-fg-muted">{role === "admin" ? "Administrator" : "Analyst"}</p>
        </div>
        <button
          type="button"
          onClick={handleLogout}
          disabled={isLoggingOut}
          aria-label={isLoggingOut ? "Logging out" : "Log out"}
          title="Log out"
          className="pkb-press flex h-8 w-8 shrink-0 items-center justify-center rounded-md text-fg-muted transition-colors duration-(--dur-fast) hover:bg-bg-hover hover:text-err disabled:opacity-60"
        >
          <svg viewBox="0 0 16 16" aria-hidden="true" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
            <path d="M6 2.5H3.5a1 1 0 0 0-1 1v9a1 1 0 0 0 1 1H6" />
            <path d="M10.5 11l3-3-3-3" />
            <path d="M13.5 8H6.5" />
          </svg>
        </button>
      </div>
    </div>
  );

  return (
    <>
      {/* Below lg: a top bar; the menu opens under it and pushes content down. */}
      <header onKeyDown={closeOnEscape} className="sticky top-0 z-30 border-b border-line bg-bg-1 text-fg-0 lg:hidden">
        <div className="flex h-12 items-center justify-between px-4">
          {brand}
          <button
            ref={menuButton}
            type="button"
            aria-expanded={menuOpen}
            aria-controls="dashboard-menu"
            onClick={() => setOpenOn(menuOpen ? null : pathname)}
            className="pkb-press flex h-9 items-center gap-2 rounded-md border border-line-strong bg-bg-2 px-3 text-dense text-fg-1 hover:text-fg-0"
          >
            <svg viewBox="0 0 16 16" aria-hidden="true" className="h-3.5 w-3.5">
              {menuOpen ? (
                <path d="M3.5 3.5l9 9m0-9l-9 9" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
              ) : (
                <path d="M2.5 4.5h11M2.5 8h11M2.5 11.5h11" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
              )}
            </svg>
            Menu
          </button>
        </div>
        {menuOpen && (
          <div id="dashboard-menu" className="pkb-disclosure max-h-[calc(100vh-3rem)] space-y-4 overflow-y-auto border-t border-line px-4 py-4">
            {links}
            {account}
          </div>
        )}
      </header>

      {/* lg and up: the sidebar. */}
      <aside className="hidden w-[17rem] shrink-0 border-r border-line bg-bg-1 text-fg-0 lg:block">
        <div className="sticky top-0 flex h-screen flex-col px-3 py-6">
          <div className="px-3">
            {brand}
            <p className="mt-1 pl-[1.75rem] text-dense text-fg-muted">Static binary lifting</p>
          </div>
          <div className="mt-8 min-h-0 flex-1 overflow-y-auto">{links}</div>
          <div className="mt-4">{account}</div>
        </div>
      </aside>
    </>
  );
}
