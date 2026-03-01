"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";

export default function DashboardPage() {
  const router = useRouter();
  const [user, setUser] = useState(null);
  const [isLoggingOut, setIsLoggingOut] = useState(false);

  useEffect(() => {
    let isMounted = true;

    async function loadCurrentUser() {
      try {
        const response = await fetch("/api/auth/me", { method: "GET" });
        if (!response.ok) {
          router.replace("/login");
          return;
        }

        const data = await response.json();
        if (isMounted) {
          setUser(data.user || null);
        }
      } catch {
        router.replace("/login");
      }
    }

    loadCurrentUser();
    return () => {
      isMounted = false;
    };
  }, [router]);

  const handleLogout = async () => {
    setIsLoggingOut(true);
    try {
      await fetch("/api/auth/logout", { method: "POST" });
    } finally {
      router.replace("/login");
    }
  };

  return (
    <main className="min-h-screen bg-black text-white">
      <nav className="border-b border-red-600/30 bg-gradient-to-b from-zinc-900 to-black">
        <div className="max-w-6xl mx-auto px-6 py-4 flex justify-between items-center">
          <h1 className="text-2xl font-bold">
            <span className="text-red-600">PEEK</span>-A-BOO
          </h1>
          <button
            onClick={handleLogout}
            disabled={isLoggingOut}
            className="px-4 py-2 text-sm border border-red-600 rounded hover:bg-red-600/10 disabled:opacity-60"
          >
            {isLoggingOut ? "Logging out..." : "Logout"}
          </button>
        </div>
      </nav>

      <div className="max-w-6xl mx-auto px-6 py-10">
        <div className="mb-10">
          <h1 className="text-4xl font-bold tracking-wide">
            <span className="text-red-600">PEEK</span>-A-BOO
          </h1>
          <p className="text-gray-400 mt-2">Remove binary obfuscation on the GO!</p>
          {user?.fullName && (
            <p className="text-sm text-gray-500 mt-3">Signed in as {user.fullName}</p>
          )}
        </div>

        <div className="border border-red-600 rounded-lg p-8 bg-gradient-to-b from-black to-zinc-900">
          <h2 className="text-xl font-semibold mb-4">Upload Binary File</h2>

          <p className="text-sm text-gray-400 mb-6">
            Supported formats: x86 or x64 .exe
          </p>

          <label
            htmlFor="file-upload"
            className="flex flex-col items-center justify-center border-2 border-dashed border-red-600 rounded-md p-10 cursor-pointer hover:bg-red-600/10 transition"
          >
            <span className="text-red-500 text-lg font-medium">
              Click to upload or drag and drop
            </span>
            <span className="text-xs text-gray-500 mt-2">Max file size: 20MB</span>

            <input id="file-upload" type="file" accept=".exe" className="hidden" />
          </label>

          <div className="mt-6 flex justify-end">
            <button className="px-6 py-2 bg-red-600 hover:bg-red-700 rounded font-medium">
              Analyze Binary
            </button>
          </div>
        </div>

        <div className="mt-8 text-xs text-gray-500 text-center">PEEK-A-BOO</div>
      </div>
    </main>
  );
}
