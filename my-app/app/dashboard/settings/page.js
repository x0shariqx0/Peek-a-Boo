import Link from "next/link";
import { SessionSecurityCard } from "./_components/session-security-card";

export default function SettingsPage() {
  return (
    <div className="px-8 py-10">
      <div className="mb-8">
        <h2 className="text-3xl font-bold tracking-wide">Settings</h2>
        <p className="mt-2 text-sm text-zinc-500 dark:text-zinc-400">
          Manage your account, workspace, security, and session preferences.
        </p>
      </div>

      <div className="grid gap-6 md:grid-cols-2">
        <div className="rounded-lg border border-red-600/60 bg-gradient-to-b from-zinc-100 to-white dark:from-black dark:to-zinc-900 p-6 shadow-md transition-colors">
          <h3 className="text-lg font-semibold text-zinc-900 dark:text-zinc-100">
            Profile Settings
          </h3>
          <p className="mt-2 text-sm text-zinc-600 dark:text-zinc-400">
            Update display name, organization info, and contact email.
          </p>
          <Link
            href="/dashboard/settings/profile"
            className="mt-5 inline-flex rounded border border-red-600 px-4 py-2 text-sm font-medium text-red-600 dark:text-red-400 hover:bg-red-600/10 transition"
          >
            Edit Profile
          </Link>
        </div>

        <div className="rounded-lg border border-red-600/60 bg-gradient-to-b from-zinc-100 to-white dark:from-black dark:to-zinc-900 p-6 shadow-md transition-colors">
          <h3 className="text-lg font-semibold text-zinc-900 dark:text-zinc-100">
            Password & Credentials
          </h3>
          <p className="mt-2 text-sm text-zinc-600 dark:text-zinc-400">
            Rotate your master account password with PBKDF2 verification.
          </p>
          <Link
            href="/dashboard/settings/password"
            className="mt-5 inline-flex rounded border border-red-600 px-4 py-2 text-sm font-medium text-red-600 dark:text-red-400 hover:bg-red-600/10 transition"
          >
            Change Password
          </Link>
        </div>
      </div>

      <div className="mt-6">
        <SessionSecurityCard />
      </div>
    </div>
  );
}
