"use client";

import { useState } from "react";
import Link from "next/link";
import { toast } from "sonner";

export default function PasswordSettingsPage() {
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [status, setStatus] = useState({ type: "", message: "" });
  const [isSaving, setIsSaving] = useState(false);

  const handleSubmit = async (event) => {
    event.preventDefault();
    setStatus({ type: "", message: "" });
    setIsSaving(true);

    try {
      const response = await fetch("/api/account/password", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          currentPassword,
          newPassword,
          confirmPassword,
        }),
      });

      const data = await response.json();
      if (!response.ok) {
        throw new Error(data?.error?.message || data?.message || "Failed to update password.");
      }

      toast.success("Password updated successfully!");
      setStatus({ type: "success", message: "Password updated successfully." });
      setCurrentPassword("");
      setNewPassword("");
      setConfirmPassword("");
    } catch (error) {
      const errorMsg = error.message || "Password update failed.";
      toast.error(errorMsg);
      setStatus({
        type: "error",
        message: errorMsg,
      });
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div className="px-6 py-6 lg:px-8">
      <div className="mb-6">
        <h1 className="text-2xl font-semibold">
          Change your password
        </h1>
        <p className="mt-2 text-sm text-fg-2">
          Choose a strong password with at least 8 characters.
        </p>
      </div>

      <div className="max-w-2xl rounded-lg border border-line bg-bg-1 p-6">
        <form className="space-y-5" onSubmit={handleSubmit}>
          <div>
            <label htmlFor="password-current" className="block text-sm text-fg-1 mb-1">
              Current password
            </label>
            <input
              id="password-current"
              autoComplete="current-password"
              type="password"
              value={currentPassword}
              onChange={(event) => setCurrentPassword(event.target.value)}
              required
              className="w-full rounded-md border border-control bg-bg-0 px-3 py-2 text-sm text-fg-0 outline-none transition-colors duration-(--dur-fast) placeholder:text-fg-muted focus:border-accent focus:ring-2 focus:ring-[var(--accent-ring)]"
            />
          </div>

          <div>
            <label htmlFor="password-new" className="block text-sm text-fg-1 mb-1">
              New password
            </label>
            <input
              id="password-new"
              autoComplete="new-password"
              type="password"
              value={newPassword}
              onChange={(event) => setNewPassword(event.target.value)}
              required
              className="w-full rounded-md border border-control bg-bg-0 px-3 py-2 text-sm text-fg-0 outline-none transition-colors duration-(--dur-fast) placeholder:text-fg-muted focus:border-accent focus:ring-2 focus:ring-[var(--accent-ring)]"
            />
          </div>

          <div>
            <label htmlFor="password-confirm" className="block text-sm text-fg-1 mb-1">
              Confirm new password
            </label>
            <input
              id="password-confirm"
              autoComplete="new-password"
              type="password"
              value={confirmPassword}
              onChange={(event) => setConfirmPassword(event.target.value)}
              required
              className="w-full rounded-md border border-control bg-bg-0 px-3 py-2 text-sm text-fg-0 outline-none transition-colors duration-(--dur-fast) placeholder:text-fg-muted focus:border-accent focus:ring-2 focus:ring-[var(--accent-ring)]"
            />
          </div>

          {status.message && (
            <p
              className={`text-sm ${
                status.type === "success"
                  ? "text-ok"
                  : "text-err"
              }`}
            >
              {status.message}
            </p>
          )}

          <div className="flex flex-wrap gap-3">
            <button
              type="submit"
              disabled={isSaving}
              className="pkb-press pkb-blade cursor-pointer rounded-md bg-accent px-5 py-2 text-sm font-medium text-white hover:bg-accent-press disabled:opacity-60"
            >
              {isSaving ? "Saving..." : "Update Password"}
            </button>
            <Link
              href="/dashboard/settings"
              className="pkb-press rounded-md border border-line-strong bg-bg-2 px-5 py-2 text-sm font-medium text-fg-0 hover:bg-bg-hover"
            >
              Back to settings
            </Link>
          </div>
        </form>
      </div>
    </div>
  );
}
