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
    <div className="rounded-lg border border-line bg-bg-1 p-6 transition-colors">
      <div className="flex items-start justify-between">
        <div>
          <h2 className="text-base font-semibold text-fg-0">
            Active Sessions & Device Security
          </h2>
          <p className="mt-2 text-sm text-fg-2">
            Manage your logged-in devices. If you notice suspicious activity or
            lost a device, invalidate all active refresh tokens immediately.
          </p>
        </div>
      </div>

      <div className="mt-5 flex items-center gap-3">
        <button
          onClick={handleRevokeAll}
          disabled={loading}
          className="pkb-press rounded-md border border-line-strong bg-bg-2 px-4 py-2 text-sm font-medium text-fg-0 hover:bg-bg-hover disabled:opacity-60"
        >
          {loading ? "Revoking Sessions..." : "Sign Out From All Other Devices"}
        </button>
      </div>
    </div>
  );
}

