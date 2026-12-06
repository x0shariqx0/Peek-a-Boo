import Link from "next/link";
import { SessionSecurityCard } from "./_components/session-security-card";

export default function SettingsPage() {
  return (
    <div className="px-6 py-6 lg:px-8">
      <div className="mb-8">
        <h1 className="text-2xl font-semibold">Settings</h1>
        <p className="mt-2 text-sm text-fg-2">
          Manage your account, workspace, security, and session preferences.
        </p>
      </div>

      <div className="grid gap-6 md:grid-cols-2">
        <div className="rounded-lg border border-line bg-bg-1 p-6 transition-colors">
          <h2 className="text-base font-semibold text-fg-0">
            Profile Settings
          </h2>
          <p className="mt-2 text-sm text-fg-2">
            Update display name, organization info, and contact email.
          </p>
          <Link
            href="/dashboard/settings/profile"
            className="mt-5 pkb-press inline-flex rounded-md border border-line-strong bg-bg-2 px-4 py-2 text-sm font-medium text-fg-0 hover:bg-bg-hover"
          >
            Edit Profile
          </Link>
        </div>

        <div className="rounded-lg border border-line bg-bg-1 p-6 transition-colors">
          <h2 className="text-base font-semibold text-fg-0">
            Password & Credentials
          </h2>
          <p className="mt-2 text-sm text-fg-2">
            Rotate your master account password with PBKDF2 verification.
          </p>
          <Link
            href="/dashboard/settings/password"
            className="mt-5 pkb-press inline-flex rounded-md border border-line-strong bg-bg-2 px-4 py-2 text-sm font-medium text-fg-0 hover:bg-bg-hover"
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
