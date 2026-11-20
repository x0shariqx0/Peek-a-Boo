"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { toast } from "sonner";

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleAuthenticate = async (e) => {
    e.preventDefault();
    setError("");
    setIsSubmitting(true);

    try {
      const response = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
      });

      const data = await response.json();
      if (!response.ok) {
        const errorMsg = data?.error?.message || data?.message || "Login failed.";
        setError(errorMsg);
        toast.error(errorMsg);
        return;
      }

      toast.success("Welcome back! Redirecting...");
      router.replace("/dashboard");
    } catch {
      setError("Network error. Please try again.");
      toast.error("Network error. Please try again.");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <main className="min-h-screen bg-black text-white flex items-center justify-center">
      <div className="w-full max-w-md border border-red-600 rounded-lg p-8 bg-gradient-to-b from-black to-zinc-900 shadow-2xl">
        <div className="mb-8">
          <h1 className="text-2xl font-bold tracking-wide">
            <span className="text-red-600">Login</span>
          </h1>
          <p className="text-sm text-gray-400 mt-1">Authorized access only</p>
        </div>

        <form className="space-y-5" onSubmit={handleAuthenticate}>
          <div>
            <label className="block text-sm text-gray-300 mb-1">Email</label>
            <input
              type="email"
              placeholder="user@domain.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
              className="w-full bg-black border border-gray-700 focus:border-red-600 outline-none px-3 py-2 rounded text-sm transition-colors"
            />
          </div>

          <div>
            <label className="block text-sm text-gray-300 mb-1">Password</label>
            <input
              type="password"
              placeholder="••••••••"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
              className="w-full bg-black border border-gray-700 focus:border-red-600 outline-none px-3 py-2 rounded text-sm transition-colors"
            />
          </div>

          {error ? (
            <div className="rounded border border-red-800 bg-red-950/40 p-2.5 text-xs text-red-300">
              {error}
            </div>
          ) : null}

          <button
            type="submit"
            disabled={isSubmitting}
            className="w-full bg-red-600 hover:bg-red-700 disabled:opacity-50 text-white font-medium py-2 rounded transition-colors cursor-pointer"
          >
            {isSubmitting ? "Authenticating..." : "Sign In"}
          </button>
        </form>

        <p className="text-xs text-gray-400 mt-6 text-center">
          Need an account?{" "}
          <Link href="/register" className="text-red-400 hover:underline">
            Register here
          </Link>
        </p>
      </div>
    </main>
  );
}
