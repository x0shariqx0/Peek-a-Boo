"use client";

import { useState } from "react";
import Link from "next/link";
import { PkbMark } from "@/ui/pkb-mark";
import { useRouter } from "next/navigation";
import { toast } from "sonner";

export default function RegisterPage() {
  const router = useRouter();
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [error, setError] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleRegister = async (e) => {
    e.preventDefault();
    setError("");

    if (password !== confirmPassword) {
      const msg = "Passwords do not match.";
      setError(msg);
      toast.error(msg);
      return;
    }

    setIsSubmitting(true);

    try {
      const response = await fetch("/api/auth/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ fullName, email, password, confirmPassword }),
      });

      const data = await response.json();
      if (!response.ok) {
        const errorMsg = data?.error?.message || data?.message || "Registration failed.";
        setError(errorMsg);
        toast.error(errorMsg);
        return;
      }

      toast.success("Account created successfully! Redirecting...");
      router.replace("/dashboard");
    } catch {
      const networkMsg = "Network error. Please try again.";
      setError(networkMsg);
      toast.error(networkMsg);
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
            <span className="text-fg-0">Register</span>
          </h1>
          <p className="text-sm text-fg-2 mt-1">Create your account</p>
        </div>

        <form className="space-y-5" onSubmit={handleRegister}>
          <div>
            <label htmlFor="register-name" className="block text-sm text-fg-1 mb-1">
              Full Name
            </label>
            <input
              id="register-name"
              autoComplete="name"
              type="text"
              placeholder="John Doe"
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              required
              className="w-full rounded-md border border-control bg-bg-0 px-3 py-2 text-sm text-fg-0 outline-none transition-colors duration-(--dur-fast) placeholder:text-fg-muted focus:border-accent focus:ring-2 focus:ring-[var(--accent-ring)]"
            />
          </div>

          <div>
            <label htmlFor="register-email" className="block text-sm text-fg-1 mb-1">Email</label>
            <input
              id="register-email"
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
            <label htmlFor="register-password" className="block text-sm text-fg-1 mb-1">
              Password
            </label>
            <input
              id="register-password"
              autoComplete="new-password"
              type="password"
              placeholder="••••••••"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              minLength={8}
              required
              className="w-full rounded-md border border-control bg-bg-0 px-3 py-2 text-sm text-fg-0 outline-none transition-colors duration-(--dur-fast) placeholder:text-fg-muted focus:border-accent focus:ring-2 focus:ring-[var(--accent-ring)]"
            />
          </div>

          <div>
            <label htmlFor="register-confirm" className="block text-sm text-fg-1 mb-1">
              Confirm Password
            </label>
            <input
              id="register-confirm"
              autoComplete="new-password"
              type="password"
              placeholder="••••••••"
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              minLength={8}
              required
              className="w-full rounded-md border border-control bg-bg-0 px-3 py-2 text-sm text-fg-0 outline-none transition-colors duration-(--dur-fast) placeholder:text-fg-muted focus:border-accent focus:ring-2 focus:ring-[var(--accent-ring)]"
            />
          </div>

          {error && (
            <div role="alert" className="pkb-reveal rounded-md border border-err/40 bg-err/10 p-2.5 text-xs text-err">
              {error}
            </div>
          )}

          <button
            type="submit"
            disabled={isSubmitting}
            className="pkb-press pkb-blade w-full cursor-pointer rounded-md bg-accent py-2 font-medium text-white hover:bg-accent-press disabled:opacity-60"
          >
            {isSubmitting ? "Creating..." : "Create Account"}
          </button>
        </form>

        <p className="mt-4 text-sm text-fg-2 text-center">
          Already registered?{" "}
          <Link className="text-accent-text hover:underline" href="/login">
            Login
          </Link>
        </p>

        <div className="mt-6 text-xs text-fg-muted text-center">
          Final Year Project | Static Binary Lifting Tool
        </div>
      </div>
    </main>
  );
}
