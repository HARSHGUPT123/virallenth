"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Eye, EyeOff, Loader2 } from "lucide-react";
import { apiRequest } from "@/lib/api";

export default function AuthForm({
  mode,
}: {
  mode: "signup" | "login";
}) {
  const router = useRouter();
  const isSignup = mode === "signup";

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setLoading(true);

    try {
      const data = await apiRequest(`/auth/${mode}`, {
        method: "POST",
        body: JSON.stringify(
          isSignup
            ? { name, email, password }
            : { email, password }
        ),
      });

      sessionStorage.setItem("virallenth_token", data.token);

      router.replace("/dashboard");
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Something went wrong"
      );
    } finally {
      setLoading(false);
    }
  }

  const inputClass =
    "w-full rounded-xl border border-slate-700 bg-slate-950 px-4 py-3 text-white outline-none focus:border-indigo-500";

  return (
    <main className="flex min-h-screen items-center justify-center bg-slate-950 px-4 text-white">
      <div className="w-full max-w-md">

        <Link
          href="/"
          className="mb-8 block text-center text-3xl font-bold"
        >
          Viral<span className="text-indigo-400">lenth</span>
        </Link>

        <div className="rounded-2xl border border-slate-800 bg-slate-900 p-8">

          <h1 className="text-2xl font-bold">
            {isSignup ? "Create your account" : "Welcome back"}
          </h1>

          <p className="mt-2 text-sm text-slate-400">
            {isSignup
              ? "Start your personal AI document workspace."
              : "Sign in to access your documents."}
          </p>

          {error && (
            <div
              role="alert"
              className="mt-5 rounded-lg border border-red-800 bg-red-950/50 p-3 text-sm text-red-400"
            >
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="mt-6 space-y-5">

            {isSignup && (
              <div>
                <label htmlFor="name" className="mb-2 block text-sm">
                  Full name
                </label>

                <input
                  id="name"
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Enter your name"
                  minLength={2}
                  maxLength={100}
                  required
                  className={inputClass}
                />
              </div>
            )}

            <div>
              <label htmlFor="email" className="mb-2 block text-sm">
                Email address
              </label>

              <input
                id="email"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                autoComplete="email"
                required
                className={inputClass}
              />
            </div>

            <div>
              <label htmlFor="password" className="mb-2 block text-sm">
                Password
              </label>

              <div className="relative">
                <input
                  id="password"
                  type={showPassword ? "text" : "password"}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Enter your password"
                  minLength={isSignup ? 8 : 1}
                  autoComplete={
                    isSignup ? "new-password" : "current-password"
                  }
                  required
                  className={`${inputClass} pr-12`}
                />

                <button
                  type="button"
                  aria-label={
                    showPassword ? "Hide password" : "Show password"
                  }
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-4 top-3.5 text-slate-400"
                >
                  {showPassword ? <EyeOff size={20} /> : <Eye size={20} />}
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-indigo-600 py-3 font-semibold transition hover:bg-indigo-500 disabled:opacity-50"
            >
              {loading && <Loader2 className="animate-spin" size={20} />}

              {loading
                ? "Please wait..."
                : isSignup
                  ? "Create account"
                  : "Sign in"}
            </button>

          </form>

          <p className="mt-6 text-center text-sm text-slate-400">
            {isSignup
              ? "Already have an account?"
              : "Don't have an account?"}{" "}

            <Link
              href={isSignup ? "/login" : "/signup"}
              className="font-medium text-indigo-400 hover:underline"
            >
              {isSignup ? "Sign in" : "Sign up"}
            </Link>
          </p>

        </div>
      </div>
    </main>
  );
}