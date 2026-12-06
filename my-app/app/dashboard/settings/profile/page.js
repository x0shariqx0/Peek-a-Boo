"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { toast } from "sonner";

export default function ProfileSettingsPage() {
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [savedEmail, setSavedEmail] = useState("");
  const [currentPassword, setCurrentPassword] = useState("");
  const [status, setStatus] = useState({ type: "", message: "" });
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);

  useEffect(() => {
    let isMounted = true;

    const loadProfile = async () => {
      try {
        const response = await fetch("/api/account/profile", {
          cache: "no-store",
        });
        const data = await response.json();

        if (!response.ok) {
          throw new Error(data?.error?.message || data?.message || "Failed to load profile.");
        }

        if (isMounted) {
          const user = data?.user || data?.data?.user;
          setFullName(user?.fullName || "");
          setEmail(user?.email || "");
          setSavedEmail(user?.email || "");
        }
      } catch (error) {
        if (isMounted) {
          const errorMsg = error.message || "Unable to load profile.";
          setStatus({
            type: "error",
            message: errorMsg,
          });
          toast.error(errorMsg);
        }
      } finally {
        if (isMounted) {
          setIsLoading(false);
        }
      }
    };

    loadProfile();

    return () => {
      isMounted = false;
    };
  }, []);

  // Changing the e-mail (the login name) needs the current password.
  const emailChanged =
    savedEmail !== "" && email.trim().toLowerCase() !== savedEmail.toLowerCase();

  const handleSubmit = async (event) => {
    event.preventDefault();
    setStatus({ type: "", message: "" });
    setIsSaving(true);

    try {
      const response = await fetch("/api/account/profile", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(
          emailChanged ? { fullName, email, currentPassword } : { fullName, email }
        ),
      });

      const data = await response.json();
      if (!response.ok) {
        throw new Error(data?.error?.message || data?.message || "Failed to update profile.");
      }

      const saved = data?.user || data?.data?.user;
      setSavedEmail(saved?.email || email);
      setCurrentPassword("");
      toast.success("Profile updated successfully!");
      setStatus({ type: "success", message: "Profile updated successfully." });
    } catch (error) {
      const errorMsg = error.message || "Profile update failed.";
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
          Update your profile
        </h1>
        <p className="mt-2 text-sm text-fg-2">
          Keep your account details up to date.
        </p>
      </div>

      <div className="max-w-2xl rounded-lg border border-line bg-bg-1 p-6">
        {isLoading ? (
          <p className="text-sm text-fg-2">Loading profile...</p>
        ) : (
          <form className="space-y-5" onSubmit={handleSubmit}>
            <div>
              <label htmlFor="profile-name" className="block text-sm text-fg-1 mb-1">
                Full name
              </label>
              <input
                id="profile-name"
                autoComplete="name"
                type="text"
                value={fullName}
                onChange={(event) => setFullName(event.target.value)}
                required
                className="w-full rounded-md border border-control bg-bg-0 px-3 py-2 text-sm text-fg-0 outline-none transition-colors duration-(--dur-fast) placeholder:text-fg-muted focus:border-accent focus:ring-2 focus:ring-[var(--accent-ring)]"
              />
            </div>

            <div>
              <label htmlFor="profile-email" className="block text-sm text-fg-1 mb-1">Email</label>
              <input
                id="profile-email"
                autoComplete="email"
                type="email"
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                required
                className="w-full rounded-md border border-control bg-bg-0 px-3 py-2 text-sm text-fg-0 outline-none transition-colors duration-(--dur-fast) placeholder:text-fg-muted focus:border-accent focus:ring-2 focus:ring-[var(--accent-ring)]"
              />
            </div>

            {emailChanged && (
              <div>
                <label htmlFor="profile-current-password" className="block text-sm text-fg-1 mb-1">
                  Current password
                </label>
                <input
                  id="profile-current-password"
                  autoComplete="current-password"
                  type="password"
                  value={currentPassword}
                  onChange={(event) => setCurrentPassword(event.target.value)}
                  required
                  aria-describedby="profile-current-password-hint"
                  className="w-full rounded-md border border-control bg-bg-0 px-3 py-2 text-sm text-fg-0 outline-none transition-colors duration-(--dur-fast) placeholder:text-fg-muted focus:border-accent focus:ring-2 focus:ring-[var(--accent-ring)]"
                />
                <p id="profile-current-password-hint" className="mt-1 text-xs text-fg-muted">
                  Required to change your e-mail. Other signed-in sessions will be signed out.
                </p>
              </div>
            )}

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
                {isSaving ? "Saving..." : "Save Changes"}
              </button>
              <Link
                href="/dashboard/settings"
                className="pkb-press rounded-md border border-line-strong bg-bg-2 px-5 py-2 text-sm font-medium text-fg-0 hover:bg-bg-hover"
              >
                Back to settings
              </Link>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
