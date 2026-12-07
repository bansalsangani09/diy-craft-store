"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { getDefaultRouteForRole, useAuth } from "@/context/AuthContext";

export default function RegisterPage() {
  const router = useRouter();
  const { register } = useAuth();

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [createdSession, setCreatedSession] = useState(null);

  async function handleSubmit(event) {
    event.preventDefault();
    setError("");
    setSubmitting(true);
    try {
      const data = await register({ name, email, password });
      setCreatedSession(data);
    } catch (err) {
      setError(err.message || "Unable to create account.");
    } finally {
      setSubmitting(false);
    }
  }

  if (createdSession) {
    return (
      <main className="mx-auto max-w-lg px-4 py-16 sm:px-6">
        <div className="rounded-3xl border border-sand bg-white p-8 shadow-card sm:p-10">
          <span className="inline-block rounded-full bg-sage-soft px-3 py-1 text-xs font-semibold text-sage-dark">
            Account Created
          </span>
          <h1 className="mt-3 font-serif text-3xl font-semibold text-espresso">
            Verify your email address
          </h1>
          <p className="mt-3 text-sm leading-relaxed text-charcoal">
            Welcome, <span className="font-semibold text-espresso">{createdSession.user?.name}</span>.
            We sent a verification link to{" "}
            <span className="font-semibold text-espresso">{createdSession.user?.email}</span>.
          </p>

          {createdSession.verificationPreviewToken && (
            <div className="mt-5 rounded-2xl border border-sand bg-oat/60 p-4 text-xs text-charcoal">
              <p className="font-semibold text-espresso">Development Verification Preview</p>
              <p className="mt-1">Click below to verify your email immediately:</p>
              <Link
                href={`/verify-email?token=${encodeURIComponent(createdSession.verificationPreviewToken)}`}
                className="mt-2 inline-block font-semibold text-clay underline underline-offset-4"
              >
                Verify Email Now &rarr;
              </Link>
            </div>
          )}

          <div className="mt-6 flex flex-wrap gap-3">
            <button
              type="button"
              onClick={() => router.push(getDefaultRouteForRole(createdSession.user?.role))}
              className="rounded-full bg-espresso px-6 py-2.5 text-sm font-semibold text-linen hover:bg-clay"
            >
              Continue to Account
            </button>
            <Link
              href="/shop"
              className="rounded-full border border-sand px-6 py-2.5 text-sm font-semibold text-espresso hover:bg-oat"
            >
              Browse Kits
            </Link>
          </div>
        </div>
      </main>
    );
  }

  return (
    <main className="mx-auto max-w-md px-4 py-16 sm:px-6">
      <div className="rounded-3xl border border-sand bg-white p-8 shadow-card sm:p-10">
        <p className="text-xs font-semibold uppercase tracking-[0.2em] text-clay">
          Join Craft &amp; Create
        </p>
        <h1 className="mt-2 font-serif text-3xl font-semibold text-espresso">Create account</h1>
        <p className="mt-2 text-sm text-charcoal">
          Save favorite kits, track shipments, and access guided studio workshops.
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
            <label htmlFor="reg-name" className="block text-xs font-semibold text-espresso">
              Full name
            </label>
            <input
              id="reg-name"
              type="text"
              required
              minLength={2}
              autoComplete="name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Aarav Mehta"
              className="mt-1.5 w-full rounded-2xl border border-sand bg-linen/60 px-4 py-2.5 text-sm text-espresso focus:border-clay focus:bg-white focus:outline-none"
            />
          </div>

          <div>
            <label htmlFor="reg-email" className="block text-xs font-semibold text-espresso">
              Email address
            </label>
            <input
              id="reg-email"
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
            <label htmlFor="reg-password" className="block text-xs font-semibold text-espresso">
              Password (min 8 characters)
            </label>
            <input
              id="reg-password"
              type="password"
              required
              minLength={8}
              autoComplete="new-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Create a strong password"
              className="mt-1.5 w-full rounded-2xl border border-sand bg-linen/60 px-4 py-2.5 text-sm text-espresso focus:border-clay focus:bg-white focus:outline-none"
            />
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="w-full rounded-full bg-espresso py-3 text-sm font-semibold text-linen transition-colors hover:bg-clay disabled:opacity-50"
          >
            {submitting ? "Creating account..." : "Create Account"}
          </button>
        </form>

        <p className="mt-6 text-center text-xs text-charcoal">
          Already have an account?{" "}
          <Link href="/login" className="font-semibold text-clay underline underline-offset-4">
            Sign in
          </Link>
        </p>
      </div>
    </main>
  );
}
