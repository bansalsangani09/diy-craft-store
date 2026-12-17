"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import ProtectedRoute from "@/components/auth/ProtectedRoute";
import { formatRoleLabel, useAuth } from "@/context/AuthContext";

import CustomerHub from "./CustomerHub";

function AccountContent() {
  const router = useRouter();
  const { user, logout } = useAuth();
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
          </dl>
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
      <CustomerHub key={user.id || user._id}/>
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
