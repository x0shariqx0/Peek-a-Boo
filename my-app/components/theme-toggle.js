"use client";

import { useTheme } from "./theme-provider";

export function ThemeToggle() {
  const { theme, setTheme, mounted } = useTheme();

  if (!mounted) {
    return (
      <div className="flex h-7 w-24 items-center justify-center rounded-md border border-line bg-bg-0 text-xs text-fg-muted">
        Theme...
      </div>
    );
  }

  return (
    <div className="grid grid-cols-3 rounded-md border border-line bg-bg-0 p-0.5 text-xs">
      <button
        type="button"
        onClick={() => setTheme("light")}
        aria-pressed={theme === "light"}
        title="Light theme"
        className={`flex items-center justify-center gap-1 rounded px-2 py-1 transition-colors duration-(--dur-fast) ${
          theme === "light"
            ? "bg-bg-hover text-fg-0 font-semibold"
            : "text-fg-muted hover:text-fg-0"
        }`}
      >
        <svg
          xmlns="http://www.w3.org/2000/svg"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
          className="h-3.5 w-3.5"
        >
          <circle cx="12" cy="12" r="4" />
          <path d="M12 2v2" />
          <path d="M12 20v2" />
          <path d="m4.93 4.93 1.41 1.41" />
          <path d="m17.66 17.66 1.41 1.41" />
          <path d="M2 12h2" />
          <path d="M20 12h2" />
          <path d="m6.34 17.66-1.41 1.41" />
          <path d="m19.07 4.93-1.41 1.41" />
        </svg>
        <span className="hidden sm:inline">Light</span>
      </button>

      <button
        type="button"
        onClick={() => setTheme("dark")}
        aria-pressed={theme === "dark"}
        title="Dark theme"
        className={`flex items-center justify-center gap-1 rounded px-2 py-1 transition-colors duration-(--dur-fast) ${
          theme === "dark"
            ? "bg-bg-hover text-fg-0 font-semibold"
            : "text-fg-muted hover:text-fg-0"
        }`}
      >
        <svg
          xmlns="http://www.w3.org/2000/svg"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
          className="h-3.5 w-3.5"
        >
          <path d="M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9Z" />
        </svg>
        <span className="hidden sm:inline">Dark</span>
      </button>

      <button
        type="button"
        onClick={() => setTheme("system")}
        aria-pressed={theme === "system"}
        title="Follow system theme"
        className={`flex items-center justify-center gap-1 rounded px-2 py-1 transition-colors duration-(--dur-fast) ${
          theme === "system"
            ? "bg-bg-hover text-fg-0 font-semibold"
            : "text-fg-muted hover:text-fg-0"
        }`}
      >
        <svg
          xmlns="http://www.w3.org/2000/svg"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
          className="h-3.5 w-3.5"
        >
          <rect width="20" height="14" x="2" y="3" rx="2" />
          <line x1="8" x2="16" y1="21" y2="21" />
          <line x1="12" x2="12" y1="17" y2="21" />
        </svg>
        <span className="hidden sm:inline">Auto</span>
      </button>
    </div>
  );
}

