"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import ProtectedRoute from "@/components/auth/ProtectedRoute";
import { formatRoleLabel, useAuth } from "@/context/AuthContext";

function AccountContent() {
  const router = useRouter();
  const { user, logout, resendVerification } = useAuth();
  const [resendState, setResendState] = useState({ message: "", previewToken: "" });
  const [resending, setResending] = useState(false);

  async function handleResend() {
    setResending(true);
    try {
      const res = await resendVerification();
      setResendState({
        message: res.message || "Verification email sent.",
        previewToken: res.data?.verificationPreviewToken || "",
      });
    } catch (err) {
      setResendState({ message: err.message || "Unable to send email.", previewToken: "" });
    } finally {
      setResending(false);
    }
  }

  async function handleLogout() {
    await logout();
    router.push("/");
  }

  return (
    <main className="mx-auto max-w-4xl px-4 py-12 sm:px-6 lg:px-8">
      <div className="flex flex-col justify-between gap-4 border-b border-sand pb-8 sm:flex-row sm:items-end">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-clay">
            Maker Profile
          </p>
          <h1 className="mt-2 font-serif text-3xl font-semibold text-espresso sm:text-4xl">
            Welcome, {user.name}
          </h1>
          <p className="mt-1 text-sm text-charcoal">{user.email}</p>
        </div>

        <div className="flex items-center gap-3">
          {(user.role === "admin" || user.role === "super_admin") && (
            <Link
              href="/admin"
              className="rounded-full border border-sand bg-white px-5 py-2.5 text-xs font-semibold text-espresso hover:bg-oat"
            >
              Open Admin Dashboard
            </Link>
          )}
          <button
            type="button"
            onClick={handleLogout}
            className="rounded-full bg-espresso px-5 py-2.5 text-xs font-semibold text-linen hover:bg-clay"
          >
            Sign out
          </button>
        </div>
      </div>

      <div className="mt-8 grid grid-cols-1 gap-6 md:grid-cols-2">
        <div className="rounded-3xl border border-sand bg-white p-6 shadow-card">
          <h2 className="font-serif text-lg font-semibold text-espresso">Account Details</h2>
          <dl className="mt-4 space-y-3 text-sm">
            <div className="flex justify-between">
              <dt className="text-charcoal">Role</dt>
              <dd className="rounded-full bg-oat px-3 py-0.5 text-xs font-semibold text-espresso">
                {formatRoleLabel(user.role)}
              </dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-charcoal">Email Status</dt>
              <dd
                className={`rounded-full px-3 py-0.5 text-xs font-semibold ${
                  user.isEmailVerified
                    ? "bg-sage-soft text-sage-dark"
                    : "bg-clay-soft text-clay-dark"
                }`}
              >
                {user.isEmailVerified ? "Verified" : "Pending Verification"}
              </dd>
            </div>
          </dl>

          {!user.isEmailVerified && (
            <div className="mt-5 border-t border-sand pt-4">
              <button
                type="button"
                disabled={resending}
                onClick={handleResend}
                className="rounded-full border border-sand bg-linen px-4 py-2 text-xs font-semibold text-espresso hover:bg-oat disabled:opacity-50"
              >
                {resending ? "Sending..." : "Resend Verification Email"}
              </button>
              {resendState.message && (
                <p className="mt-2.5 text-xs text-charcoal">{resendState.message}</p>
              )}
              {resendState.previewToken && (
                <Link
                  href={`/verify-email?token=${encodeURIComponent(resendState.previewToken)}`}
                  className="mt-1.5 inline-block text-xs font-semibold text-clay underline underline-offset-4"
                >
                  Verify Email Now &rarr;
                </Link>
              )}
            </div>
          )}
        </div>

        <div className="rounded-3xl border border-sand bg-white p-6 shadow-card">
          <h2 className="font-serif text-lg font-semibold text-espresso">Studio Shortcuts</h2>
          <p className="mt-2 text-sm text-charcoal">
            Explore our latest DIY pottery, rug tufting, macramé, soy candle, and paint-by-numbers
            kits.
          </p>
          <div className="mt-5 flex flex-wrap gap-3">
            <Link
              href="/shop"
              className="rounded-full bg-clay px-5 py-2.5 text-xs font-semibold text-white hover:bg-clay-dark"
            >
              Browse All Kits
            </Link>
            <Link
              href="/cart"
              className="rounded-full border border-sand px-5 py-2.5 text-xs font-semibold text-espresso hover:bg-oat"
            >
              View Cart
            </Link>
          </div>
        </div>
      </div>
    </main>
  );
}

export default function AccountPage() {
  return (
    <ProtectedRoute>
      <AccountContent />
    </ProtectedRoute>
  );
}
