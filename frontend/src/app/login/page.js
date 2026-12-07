"use client";

import { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { getDefaultRouteForRole, useAuth } from "@/context/AuthContext";

function LoginForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { user, loading: authLoading, login } = useAuth();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  const redirectTarget = searchParams.get("redirect");

  useEffect(() => {
    if (!authLoading && user) {
      const target =
        redirectTarget && redirectTarget.startsWith("/")
          ? redirectTarget
          : getDefaultRouteForRole(user.role);
      router.replace(target);
    }
  }, [authLoading, user, redirectTarget, router]);

  async function handleSubmit(event) {
    event.preventDefault();
    setError("");
    setSubmitting(true);
    try {
      const loggedInUser = await login({ email, password });
      const target =
        redirectTarget && redirectTarget.startsWith("/")
          ? redirectTarget
          : getDefaultRouteForRole(loggedInUser?.role);
      router.push(target);
    } catch (err) {
      setError(err.message || "Unable to sign in. Please check your credentials.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <main className="mx-auto max-w-md px-4 py-16 sm:px-6">
      <div className="rounded-3xl border border-sand bg-white p-8 shadow-card sm:p-10">
        <p className="text-xs font-semibold uppercase tracking-[0.2em] text-clay">
          Studio Access
        </p>
        <h1 className="mt-2 font-serif text-3xl font-semibold text-espresso">Sign in</h1>
        <p className="mt-2 text-sm text-charcoal">
          Welcome back. Sign in to view your saved craft kits, profile, or studio dashboard.
        </p>

        {error && (
          <div
            role="alert"
            className="mt-5 rounded-2xl border border-clay/30 bg-clay-soft px-4 py-3 text-xs font-medium text-clay-dark"
          >
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="mt-6 space-y-4">
          <div>
            <label htmlFor="login-email" className="block text-xs font-semibold text-espresso">
              Email address
            </label>
            <input
              id="login-email"
              type="email"
              required
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.com"
              className="mt-1.5 w-full rounded-2xl border border-sand bg-linen/60 px-4 py-2.5 text-sm text-espresso focus:border-clay focus:bg-white focus:outline-none"
            />
          </div>

          <div>
            <div className="flex items-center justify-between">
              <label htmlFor="login-password" className="block text-xs font-semibold text-espresso">
                Password
              </label>
              <Link
                href="/forgot-password"
                className="text-xs font-medium text-clay hover:text-clay-dark"
              >
                Forgot password?
              </Link>
            </div>
            <input
              id="login-password"
              type="password"
              required
              autoComplete="current-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Enter your password"
              className="mt-1.5 w-full rounded-2xl border border-sand bg-linen/60 px-4 py-2.5 text-sm text-espresso focus:border-clay focus:bg-white focus:outline-none"
            />
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="w-full rounded-full bg-espresso py-3 text-sm font-semibold text-linen transition-colors hover:bg-clay disabled:opacity-50"
          >
            {submitting ? "Signing in..." : "Sign in"}
          </button>
        </form>

        <p className="mt-6 text-center text-xs text-charcoal">
          New to Craft &amp; Create?{" "}
          <Link href="/register" className="font-semibold text-clay underline underline-offset-4">
            Create an account
          </Link>
        </p>
      </div>
    </main>
  );
}

export default function LoginPage() {
  return (
    <Suspense
      fallback={
        <main className="mx-auto max-w-md px-4 py-16">
          <div className="h-96 animate-pulse rounded-3xl bg-oat" />
        </main>
      }
    >
      <LoginForm />
    </Suspense>
  );
}
