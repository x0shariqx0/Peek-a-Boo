"use client";

import { useState } from "react";
import Link from "next/link";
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
    <main className="min-h-screen bg-black text-white flex items-center justify-center">
      <div className="w-full max-w-md border border-red-600 rounded-lg p-8 bg-gradient-to-b from-black to-zinc-900 shadow-2xl">
        <div className="mb-8">
          <h1 className="text-2xl font-bold tracking-wide">
            <span className="text-red-600">Register</span>
          </h1>
          <p className="text-sm text-gray-400 mt-1">Create your account</p>
        </div>

        <form className="space-y-5" onSubmit={handleRegister}>
          <div>
            <label className="block text-sm text-gray-300 mb-1">
              Full Name
            </label>
            <input
              type="text"
              placeholder="John Doe"
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              required
              className="w-full bg-black border border-gray-700 focus:border-red-600 outline-none px-3 py-2 rounded text-sm transition-colors"
            />
          </div>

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
            <label className="block text-sm text-gray-300 mb-1">
              Password
            </label>
            <input
              type="password"
              placeholder="••••••••"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              minLength={8}
              required
              className="w-full bg-black border border-gray-700 focus:border-red-600 outline-none px-3 py-2 rounded text-sm transition-colors"
            />
          </div>

          <div>
            <label className="block text-sm text-gray-300 mb-1">
              Confirm Password
            </label>
            <input
              type="password"
              placeholder="••••••••"
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              minLength={8}
              required
              className="w-full bg-black border border-gray-700 focus:border-red-600 outline-none px-3 py-2 rounded text-sm transition-colors"
            />
          </div>

          {error && (
            <div className="rounded border border-red-800 bg-red-950/40 p-2.5 text-xs text-red-300">
              {error}
            </div>
          )}

          <button
            type="submit"
            disabled={isSubmitting}
            className="w-full bg-red-600 hover:bg-red-700 disabled:opacity-60 py-2 rounded font-medium transition-colors cursor-pointer"
          >
            {isSubmitting ? "Creating..." : "Create Account"}
          </button>
        </form>

        <p className="mt-4 text-sm text-gray-400 text-center">
          Already registered?{" "}
          <Link className="text-red-500 hover:underline" href="/login">
            Login
          </Link>
        </p>

        <div className="mt-6 text-xs text-gray-500 text-center">
          Final Year Project | Secure Binary Framework
        </div>
      </div>
    </main>
  );
}
