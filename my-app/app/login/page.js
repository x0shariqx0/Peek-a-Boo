"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";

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
        setError(data?.message || "Login failed.");
        return;
      }

      router.replace("/dashboard");
    } catch {
      setError("Network error. Please try again.");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <main className="min-h-screen bg-black text-white flex items-center justify-center">
      <div className="w-full max-w-md border border-red-600 rounded-lg p-8 bg-gradient-to-b from-black to-zinc-900">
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
              className="w-full bg-black border border-gray-700 focus:border-red-600 outline-none px-3 py-2 rounded"
            />
          </div>

          <div>
            <label className="block text-sm text-gray-300 mb-1">
              Password
            </label>
            <input
              type="password"
              placeholder="********"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
              className="w-full bg-black border border-gray-700 focus:border-red-600 outline-none px-3 py-2 rounded"
            />
          </div>

          {error && <p className="text-sm text-red-400">{error}</p>}

          <button
            type="submit"
            disabled={isSubmitting}
            className="w-full bg-red-600 hover:bg-red-700 disabled:opacity-60 py-2 rounded font-medium"
          >
            {isSubmitting ? "Authenticating..." : "Authenticate"}
          </button>
        </form>

        <p className="mt-4 text-sm text-gray-400 text-center">
          Need an account?{" "}
          <Link className="text-red-500 hover:underline" href="/register">
            Register
          </Link>
        </p>

        <div className="mt-6 text-xs text-gray-500 text-center">
          Final Year Project | Secure Binary Framework
        </div>
      </div>
    </main>
  );
}

