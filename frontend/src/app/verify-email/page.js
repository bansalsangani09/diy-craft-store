"use client";

import { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useAuth } from "@/context/AuthContext";

function VerifyEmailContent() {
  const searchParams = useSearchParams();
  const { verifyEmail } = useAuth();
  const token = searchParams.get("token") || "";

  const [status, setStatus] = useState(token ? "verifying" : "idle");
  const [message, setMessage] = useState("");
  const [manualToken, setManualToken] = useState("");

  useEffect(() => {
    if (!token) return;
    let active = true;
    verifyEmail(token)
      .then((res) => {
        if (!active) return;
        setStatus("success");
        setMessage(res.message || "Email verified successfully.");
      })
      .catch((err) => {
        if (!active) return;
        setStatus("error");
        setMessage(err.message || "Verification link is invalid or expired.");
      });
    return () => {
      active = false;
    };
  }, [token]); // eslint-disable-line react-hooks/exhaustive-deps

  async function handleManualVerify(event) {
    event.preventDefault();
    if (!manualToken.trim()) return;
    setStatus("verifying");
    try {
      const res = await verifyEmail(manualToken.trim());
      setStatus("success");
      setMessage(res.message || "Email verified successfully.");
    } catch (err) {
      setStatus("error");
      setMessage(err.message || "Verification token is invalid or expired.");
    }
  }

  return (
    <main className="mx-auto max-w-md px-4 py-16 sm:px-6">
      <div className="rounded-3xl border border-sand bg-white p-8 shadow-card sm:p-10">
        <p className="text-xs font-semibold uppercase tracking-[0.2em] text-clay">
          Email Verification
        </p>
        <h1 className="mt-2 font-serif text-3xl font-semibold text-espresso">
          Confirm your email
        </h1>

        {status === "verifying" && (
          <p className="mt-4 text-sm text-charcoal">Verifying your email address...</p>
        )}

        {status === "success" && (
          <div className="mt-5 space-y-4">
            <div className="rounded-2xl border border-sage/30 bg-sage-soft px-4 py-3 text-sm text-sage-dark">
              {message}
            </div>
            <Link
              href="/account"
              className="inline-block rounded-full bg-espresso px-6 py-2.5 text-sm font-semibold text-linen hover:bg-clay"
            >
              Go to Account
            </Link>
          </div>
        )}

        {status === "error" && (
          <div className="mt-5 rounded-2xl border border-clay/30 bg-clay-soft px-4 py-3 text-xs font-medium text-clay-dark">
            {message}
          </div>
        )}

        {(status === "idle" || status === "error") && (
          <form onSubmit={handleManualVerify} className="mt-6 space-y-4">
            <div>
              <label htmlFor="verify-token" className="block text-xs font-semibold text-espresso">
                Verification token
              </label>
              <input
                id="verify-token"
                type="text"
                required
                value={manualToken}
                onChange={(e) => setManualToken(e.target.value)}
                placeholder="Paste your verification token"
                className="mt-1.5 w-full rounded-2xl border border-sand bg-linen/60 px-4 py-2.5 text-sm text-espresso focus:border-clay focus:bg-white focus:outline-none"
              />
            </div>
            <button
              type="submit"
              className="w-full rounded-full bg-espresso py-3 text-sm font-semibold text-linen hover:bg-clay"
            >
              Verify Email
            </button>
          </form>
        )}
      </div>
    </main>
  );
}

export default function VerifyEmailPage() {
  return (
    <Suspense
      fallback={
        <main className="mx-auto max-w-md px-4 py-16">
          <div className="h-64 animate-pulse rounded-3xl bg-oat" />
        </main>
      }
    >
      <VerifyEmailContent />
    </Suspense>
  );
}
