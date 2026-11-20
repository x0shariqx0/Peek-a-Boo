"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { toast } from "sonner";

export default function ProfileSettingsPage() {
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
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

  const handleSubmit = async (event) => {
    event.preventDefault();
    setStatus({ type: "", message: "" });
    setIsSaving(true);

    try {
      const response = await fetch("/api/account/profile", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ fullName, email }),
      });

      const data = await response.json();
      if (!response.ok) {
        throw new Error(data?.error?.message || data?.message || "Failed to update profile.");
      }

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
    <div className="px-8 py-10">
      <div className="mb-8">
        <p className="text-xs uppercase tracking-[0.3em] text-red-500">
          Profile Settings
        </p>
        <h2 className="mt-2 text-3xl font-bold tracking-wide">
          Update your profile
        </h2>
        <p className="mt-2 text-sm text-gray-400">
          Keep your account details up to date.
        </p>
      </div>

      <div className="max-w-2xl rounded-lg border border-red-600 bg-gradient-to-b from-black to-zinc-900 p-6 shadow-xl">
        {isLoading ? (
          <p className="text-sm text-gray-400">Loading profile...</p>
        ) : (
          <form className="space-y-5" onSubmit={handleSubmit}>
            <div>
              <label className="block text-sm text-gray-300 mb-1">
                Full name
              </label>
              <input
                type="text"
                value={fullName}
                onChange={(event) => setFullName(event.target.value)}
                required
                className="w-full bg-black border border-gray-700 focus:border-red-600 outline-none px-3 py-2 rounded text-sm transition-colors"
              />
            </div>

            <div>
              <label className="block text-sm text-gray-300 mb-1">Email</label>
              <input
                type="email"
                value={email}
                onChange={(event) => setEmail(event.target.value)}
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
                {isSaving ? "Saving..." : "Save Changes"}
              </button>
              <Link
                href="/dashboard/settings"
                className="rounded border border-red-600 px-5 py-2 text-sm hover:bg-red-600/10 transition-colors"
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
