"use client";

import { useState } from "react";
import { toast } from "sonner";

export function SessionSecurityCard() {
  const [loading, setLoading] = useState(false);

  const handleRevokeAll = async () => {
    const confirmed = window.confirm(
      "Are you sure you want to sign out from all other devices and browser sessions?"
    );
    if (!confirmed) return;

    setLoading(true);
    try {
      const res = await fetch("/api/auth/revoke-sessions", {
        method: "POST",
      });
      const data = await res.json();

      if (res.ok) {
        toast.success(
          data.data?.message || "All active sessions have been revoked."
        );
      } else {
        toast.error(data.error?.message || "Failed to revoke sessions.");
      }
    } catch {
      toast.error("Network error while revoking sessions.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="rounded-lg border border-red-600/60 bg-gradient-to-b from-zinc-100 to-white dark:from-black dark:to-zinc-900 p-6 shadow-md transition-colors">
      <div className="flex items-start justify-between">
        <div>
          <h3 className="text-lg font-semibold text-zinc-900 dark:text-zinc-100">
            Active Sessions & Device Security
          </h3>
          <p className="mt-2 text-sm text-zinc-600 dark:text-zinc-400">
            Manage your logged-in devices. If you notice suspicious activity or
            lost a device, invalidate all active refresh tokens immediately.
          </p>
        </div>
      </div>

      <div className="mt-5 flex items-center gap-3">
        <button
          onClick={handleRevokeAll}
          disabled={loading}
          className="rounded border border-red-600 px-4 py-2 text-sm font-medium text-red-600 dark:text-red-400 hover:bg-red-600/10 disabled:opacity-60 transition"
        >
          {loading ? "Revoking Sessions..." : "Sign Out From All Other Devices"}
        </button>
      </div>
    </div>
  );
}

