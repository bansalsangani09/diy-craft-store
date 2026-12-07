"use client";

import { useState } from "react";
import Link from "next/link";
import { useAuth } from "@/context/AuthContext";

export default function ForgotPasswordPage() {
  const { forgotPassword } = useAuth();
  const [email, setEmail] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [result, setResult] = useState(null);

  async function handleSubmit(event) {
    event.preventDefault();
    setError("");
    setSubmitting(true);
    try {
      const res = await forgotPassword(email);
      setResult(res);
    } catch (err) {
      setError(err.message || "Could not process request.");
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
          Forgot password
        </h1>
        <p className="mt-2 text-sm text-charcoal">
          Enter your email address and we will send a link to reset your password.
        </p>

        {error && (
          <div
            role="alert"
            className="mt-5 rounded-2xl border border-clay/30 bg-clay-soft px-4 py-3 text-xs font-medium text-clay-dark"
          >
            {error}
          </div>
        )}

        {result ? (
          <div className="mt-6 space-y-4">
            <div className="rounded-2xl border border-sage/30 bg-sage-soft px-4 py-3 text-xs leading-relaxed text-sage-dark">
              {result.message}
            </div>
            {result.data?.resetPreviewToken && (
              <div className="rounded-2xl border border-sand bg-oat/60 p-4 text-xs text-charcoal">
                <p className="font-semibold text-espresso">Development Reset Preview</p>
                <Link
                  href={`/reset-password?token=${encodeURIComponent(result.data.resetPreviewToken)}`}
                  className="mt-1.5 inline-block font-semibold text-clay underline underline-offset-4"
                >
                  Open Reset Password Page &rarr;
                </Link>
              </div>
            )}
            <Link
              href="/login"
              className="inline-block text-xs font-semibold text-clay underline underline-offset-4"
            >
              Back to Sign in
            </Link>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="mt-6 space-y-4">
            <div>
              <label htmlFor="forgot-email" className="block text-xs font-semibold text-espresso">
                Email address
              </label>
              <input
                id="forgot-email"
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                className="mt-1.5 w-full rounded-2xl border border-sand bg-linen/60 px-4 py-2.5 text-sm text-espresso focus:border-clay focus:bg-white focus:outline-none"
              />
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="w-full rounded-full bg-espresso py-3 text-sm font-semibold text-linen transition-colors hover:bg-clay disabled:opacity-50"
            >
              {submitting ? "Sending link..." : "Send Reset Link"}
            </button>
          </form>
        )}
      </div>
    </main>
  );
}
