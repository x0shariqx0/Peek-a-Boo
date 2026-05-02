import Link from "next/link";

export default function SettingsPage() {
  return (
    <div className="px-8 py-10">
      <div className="mb-8">
        <h2 className="text-3xl font-bold tracking-wide">Settings</h2>
        <p className="mt-2 text-sm text-gray-400">
          Manage your account and workspace preferences.
        </p>
      </div>

      <div className="grid gap-5 md:grid-cols-2">
        <div className="rounded-lg border border-red-600 bg-gradient-to-b from-black to-zinc-900 p-6">
          <h3 className="text-lg font-semibold">Profile</h3>
          <p className="mt-2 text-sm text-gray-400">
            Update display name and contact information.
          </p>
          <Link
            href="/dashboard/settings/profile"
            className="mt-4 inline-flex rounded border border-red-600 px-4 py-2 text-sm hover:bg-red-600/10"
          >
            Edit Profile
          </Link>
        </div>

        <div className="rounded-lg border border-red-600 bg-gradient-to-b from-black to-zinc-900 p-6">
          <h3 className="text-lg font-semibold">Security</h3>
          <p className="mt-2 text-sm text-gray-400">
            Rotate password and review active sessions.
          </p>
          <Link
            href="/dashboard/settings/password"
            className="mt-4 inline-flex rounded border border-red-600 px-4 py-2 text-sm hover:bg-red-600/10"
          >
            Change Password
          </Link>
        </div>
      </div>
    </div>
  );
}

