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
    <div className="px-8 py-10">
      <div className="mb-8">
        <p className="text-xs uppercase tracking-[0.3em] text-red-500">
          Security Settings
        </p>
        <h2 className="mt-2 text-3xl font-bold tracking-wide">
          Change your password
        </h2>
        <p className="mt-2 text-sm text-gray-400">
          Choose a strong password with at least 8 characters.
        </p>
      </div>

      <div className="max-w-2xl rounded-lg border border-red-600 bg-gradient-to-b from-black to-zinc-900 p-6 shadow-xl">
        <form className="space-y-5" onSubmit={handleSubmit}>
          <div>
            <label className="block text-sm text-gray-300 mb-1">
              Current password
            </label>
            <input
              type="password"
              value={currentPassword}
              onChange={(event) => setCurrentPassword(event.target.value)}
              required
              className="w-full bg-black border border-gray-700 focus:border-red-600 outline-none px-3 py-2 rounded text-sm transition-colors"
            />
          </div>

          <div>
            <label className="block text-sm text-gray-300 mb-1">
              New password
            </label>
            <input
              type="password"
              value={newPassword}
              onChange={(event) => setNewPassword(event.target.value)}
              required
              className="w-full bg-black border border-gray-700 focus:border-red-600 outline-none px-3 py-2 rounded text-sm transition-colors"
            />
          </div>

          <div>
            <label className="block text-sm text-gray-300 mb-1">
              Confirm new password
            </label>
            <input
              type="password"
              value={confirmPassword}
              onChange={(event) => setConfirmPassword(event.target.value)}
              required
              className="w-full bg-black border border-gray-700 focus:border-red-600 outline-none px-3 py-2 rounded text-sm transition-colors"
            />
          </div>

          {status.message && (
            <p
              className={`text-sm ${
                status.type === "success"
                  ? "text-green-400"
                  : "text-red-400"
              }`}
            >
              {status.message}
            </p>
          )}

          <div className="flex flex-wrap gap-3">
            <button
              type="submit"
              disabled={isSaving}
              className="rounded bg-red-600 px-5 py-2 text-sm font-medium hover:bg-red-700 disabled:opacity-60 transition-colors cursor-pointer"
            >
              {isSaving ? "Saving..." : "Update Password"}
            </button>
            <Link
              href="/dashboard/settings"
              className="rounded border border-red-600 px-5 py-2 text-sm hover:bg-red-600/10 transition-colors"
            >
              Back to settings
            </Link>
          </div>
        </form>
      </div>
    </div>
  );
}
