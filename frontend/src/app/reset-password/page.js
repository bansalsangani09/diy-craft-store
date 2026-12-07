"use client";

import { Suspense, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useAuth } from "@/context/AuthContext";

function ResetPasswordForm() {
  const searchParams = useSearchParams();
  const { resetPassword } = useAuth();

  const initialToken = searchParams.get("token") || "";
  const [token, setToken] = useState(initialToken);
  const [password, setPassword] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [done, setDone] = useState(false);

  async function handleSubmit(event) {
    event.preventDefault();
    setError("");
    setSubmitting(true);
    try {
      await resetPassword({ token, password });
      setDone(true);
    } catch (err) {
      setError(err.message || "Could not reset password.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <main className="mx-auto max-w-md px-4 py-16 sm:px-6">
      <div className="rounded-3xl border border-sand bg-white p-8 shadow-card sm:p-10">
        <p className="text-xs font-semibold uppercase tracking-[0.2em] text-clay">
          Account Recovery
        </p>
        <h1 className="mt-2 font-serif text-3xl font-semibold text-espresso">
          Choose a new password
        </h1>

        {error && (
          <div
            role="alert"
            className="mt-5 rounded-2xl border border-clay/30 bg-clay-soft px-4 py-3 text-xs font-medium text-clay-dark"
          >
            {error}
          </div>
        )}

        {done ? (
          <div className="mt-6 space-y-4">
            <div className="rounded-2xl border border-sage/30 bg-sage-soft px-4 py-3 text-sm text-sage-dark">
              Your password has been updated. All previous sessions were signed out for security.
            </div>
            <Link
              href="/login"
              className="inline-block rounded-full bg-espresso px-6 py-2.5 text-sm font-semibold text-linen hover:bg-clay"
            >
              Sign in with New Password
            </Link>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="mt-6 space-y-4">
            {!initialToken && (
              <div>
                <label htmlFor="reset-token" className="block text-xs font-semibold text-espresso">
                  Reset token
                </label>
                <input
                  id="reset-token"
                  type="text"
                  required
                  value={token}
                  onChange={(e) => setToken(e.target.value)}
                  placeholder="Paste reset token"
                  className="mt-1.5 w-full rounded-2xl border border-sand bg-linen/60 px-4 py-2.5 text-sm text-espresso focus:border-clay focus:bg-white focus:outline-none"
                />
              </div>
            )}

            <div>
              <label htmlFor="reset-password" className="block text-xs font-semibold text-espresso">
                New password (min 8 characters)
              </label>
              <input
                id="reset-password"
                type="password"
                required
                minLength={8}
                autoComplete="new-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Enter a new password"
                className="mt-1.5 w-full rounded-2xl border border-sand bg-linen/60 px-4 py-2.5 text-sm text-espresso focus:border-clay focus:bg-white focus:outline-none"
              />
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="w-full rounded-full bg-espresso py-3 text-sm font-semibold text-linen transition-colors hover:bg-clay disabled:opacity-50"
            >
              {submitting ? "Updating password..." : "Reset Password"}
            </button>
          </form>
        )}
      </div>
    </main>
  );
}

export default function ResetPasswordPage() {
  return (
    <Suspense
      fallback={
        <main className="mx-auto max-w-md px-4 py-16">
          <div className="h-80 animate-pulse rounded-3xl bg-oat" />
        </main>
      }
    >
      <ResetPasswordForm />
    </Suspense>
  );
}
