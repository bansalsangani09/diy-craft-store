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

  async function handleSubmit(event) {
    event.preventDefault();
    setError("");
    setSubmitting(true);
    try {
      const data = await register({ name, email, password });
      router.replace(getDefaultRouteForRole(data.user.role));
    } catch (err) {
      setError(err.message || "Unable to create account.");
    } finally {
      setSubmitting(false);
    }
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
