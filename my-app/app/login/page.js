"use client";

import { useState } from "react";
import Link from "next/link";
import { PkbMark } from "@/ui/pkb-mark";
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
    <main className="pkb-canvas flex min-h-screen items-center justify-center bg-bg-0 px-4 py-10 text-fg-0">
      <div className="w-full max-w-md border border-line rounded-lg p-8 bg-bg-1">
        <div className="mb-8">
          <h1 className="pkb-mark flex items-center gap-2.5 text-2xl font-semibold">
            <PkbMark className="h-7 w-7 text-fg-0" />
            <span className="text-fg-0">Login</span>
          </h1>
          <p className="text-sm text-fg-2 mt-1">Authorized access only</p>
        </div>

        <form className="space-y-5" onSubmit={handleAuthenticate}>
          <div>
            <label htmlFor="login-email" className="block text-sm text-fg-1 mb-1">Email</label>
            <input
              id="login-email"
              autoComplete="email"
              type="email"
              placeholder="user@domain.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
              className="w-full rounded-md border border-control bg-bg-0 px-3 py-2 text-sm text-fg-0 outline-none transition-colors duration-(--dur-fast) placeholder:text-fg-muted focus:border-accent focus:ring-2 focus:ring-[var(--accent-ring)]"
            />
          </div>

          <div>
            <label htmlFor="login-password" className="block text-sm text-fg-1 mb-1">Password</label>
            <input
              id="login-password"
              autoComplete="current-password"
              type="password"
              placeholder="••••••••"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
              className="w-full rounded-md border border-control bg-bg-0 px-3 py-2 text-sm text-fg-0 outline-none transition-colors duration-(--dur-fast) placeholder:text-fg-muted focus:border-accent focus:ring-2 focus:ring-[var(--accent-ring)]"
            />
          </div>

          {error ? (
            <div role="alert" className="pkb-reveal rounded-md border border-err/40 bg-err/10 p-2.5 text-xs text-err">
              {error}
            </div>
          ) : null}

          <button
            type="submit"
            disabled={isSubmitting}
            className="pkb-press pkb-blade w-full cursor-pointer rounded-md bg-accent py-2 font-medium text-white hover:bg-accent-press disabled:opacity-50"
          >
            {isSubmitting ? "Authenticating..." : "Sign In"}
          </button>
        </form>

        <p className="text-xs text-fg-2 mt-6 text-center">
          Need an account?{" "}
          <Link href="/register" className="text-accent-text hover:underline">
            Register here
          </Link>
        </p>
      </div>
    </main>
  );
}
