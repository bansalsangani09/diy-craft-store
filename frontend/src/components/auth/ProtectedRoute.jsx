"use client";

import { useEffect } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { getDefaultRouteForRole, useAuth } from "@/context/AuthContext";

export default function ProtectedRoute({ children, allowedRoles = null }) {
  const { user, loading } = useAuth();
  const router = useRouter();
  const pathname = usePathname();

  const isUnauthorizedRole =
    Boolean(user && Array.isArray(allowedRoles) && !allowedRoles.includes(user.role));

  useEffect(() => {
    if (!loading && !user) {
      router.replace(`/login?redirect=${encodeURIComponent(pathname || "/account")}`);
    }
  }, [loading, user, pathname, router]);

  if (loading || !user) {
    return (
      <main className="mx-auto max-w-4xl px-4 py-20 sm:px-6 lg:px-8">
        <div className="rounded-3xl border border-sand bg-white p-10 text-center shadow-card">
          <div className="mx-auto h-8 w-8 animate-spin rounded-full border-2 border-sand border-t-clay" />
          <p className="mt-4 text-sm text-charcoal">Checking studio session...</p>
        </div>
      </main>
    );
  }

  if (isUnauthorizedRole) {
    return (
      <main className="mx-auto max-w-2xl px-4 py-20 sm:px-6 lg:px-8">
        <div className="rounded-3xl border border-sand bg-white p-10 text-center shadow-card">
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-clay">
            Access Restricted
          </p>
          <h1 className="mt-2 font-serif text-3xl font-semibold text-espresso">
            You do not have permission to view this page
          </h1>
          <p className="mt-3 text-sm text-charcoal">
            Signed in as <span className="font-medium text-espresso">{user.email}</span> (
            {user.role}).
          </p>
          <div className="mt-6 flex justify-center gap-3">
            <Link
              href={getDefaultRouteForRole(user.role)}
              className="rounded-full bg-espresso px-6 py-2.5 text-sm font-semibold text-linen hover:bg-clay"
            >
              Go to My Dashboard
            </Link>
            <Link
              href="/"
              className="rounded-full border border-sand px-6 py-2.5 text-sm font-semibold text-espresso hover:bg-oat"
            >
              Back to Storefront
            </Link>
          </div>
        </div>
      </main>
    );
  }

  return children;
}
