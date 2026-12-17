"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { formatRoleLabel, getDefaultRouteForRole, useAuth } from "@/context/AuthContext";
import { useCart } from "@/context/CartContext";

const NAV_LINKS = [
  { label: "Shop All", href: "/shop" },
  { label: "Categories", href: "/#categories" },
  { label: "Best Sellers", href: "/#collections" },
  { label: "New Arrivals", href: "/shop?sort=newest" },
];

export default function Navbar() {
  const router = useRouter();
  useEffect(() => {
    function fallbackImage(event) {
      const img = event.target;
      if (!(img instanceof HTMLImageElement) || img.dataset.fallback) return;
      img.dataset.fallback = "true";
      img.closest("picture")?.querySelectorAll("source").forEach(source => source.removeAttribute("srcset"));
      img.src = "/images/hero-studio.jpg";
    }
    document.addEventListener("error", fallbackImage, true);
    document.querySelectorAll("img").forEach(img => {
      if (img.complete && !img.naturalWidth) fallbackImage({target:img});
    });
    return () => document.removeEventListener("error", fallbackImage, true);
  }, []);
  const { user, loading, logout } = useAuth();
  const { itemCount } = useCart();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");

  function handleSearchSubmit(event) {
    event.preventDefault();
    const trimmed = searchQuery.trim();
    setMobileOpen(false);
    router.push(trimmed ? `/shop?search=${encodeURIComponent(trimmed)}` : "/shop");
  }

  async function handleLogout() {
    await logout();
    setMobileOpen(false);
    router.push("/");
  }

  const dashboardHref = user ? getDefaultRouteForRole(user.role) : "/login";

  return (
    <header className="relative lg:sticky lg:top-0 z-50 border-b border-sand/80 bg-linen/95 backdrop-blur-md">
      <div className="bg-espresso px-4 py-2 text-center text-xs tracking-wide text-linen/90">
        DIY craft kits delivered across India - Secure test checkout
      </div>

      <nav
        aria-label="Primary navigation"
        className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-4 py-3.5 sm:px-6 lg:px-8"
      >
        <Link
          href="/"
          className="group flex shrink-0 items-center gap-2.5 text-espresso focus:outline-none"
        >
          <span className="flex h-9 w-9 items-center justify-center rounded-full bg-clay text-linen transition-transform duration-200 group-hover:scale-105">
            <svg
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.75"
              className="h-4 w-4"
              aria-hidden="true"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                d="M12 3c2.5 3 4 5.5 4 8a4 4 0 1 1-8 0c0-2.5 1.5-5 4-8Z"
              />
              <path strokeLinecap="round" d="M7 20h10" />
            </svg>
          </span>
          <span className="flex flex-col leading-none">
            <span className="font-serif text-xl font-semibold tracking-tight">
              Craft &amp; Create
            </span>
            <span className="text-[10px] font-medium uppercase tracking-[0.2em] text-charcoal">
              Adult Craft Studio
            </span>
          </span>
        </Link>

        <div className="hidden items-center gap-6 lg:flex">
          {NAV_LINKS.map((item) => (
            <Link
              key={item.label}
              href={item.href}
              className="text-sm font-medium text-charcoal transition-colors hover:text-espresso"
            >
              {item.label}
            </Link>
          ))}
        </div>

        <form
          onSubmit={handleSearchSubmit}
          role="search"
          className="hidden max-w-xs flex-1 items-center rounded-full border border-sand bg-white px-3.5 py-1.5 shadow-sm focus-within:border-clay md:flex"
        >
          <svg
            viewBox="0 0 20 20"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.75"
            className="mr-2 h-4 w-4 shrink-0 text-charcoal"
            aria-hidden="true"
          >
            <circle cx="9" cy="9" r="6" />
            <path strokeLinecap="round" d="m13.5 13.5 3.5 3.5" />
          </svg>
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search pottery, tufting, soy..."
            aria-label="Search craft kits"
            className="w-full bg-transparent text-sm text-espresso placeholder:text-charcoal/70 focus:outline-none"
          />
        </form>

        <div className="hidden items-center gap-2 md:flex">
          {!loading && user ? (
            <>
              <Link
                href={dashboardHref}
                className="inline-flex items-center gap-2 rounded-full border border-sand bg-oat/70 px-3.5 py-1.5 text-xs font-medium text-espresso transition-colors hover:bg-oat"
              >
                <span className="font-semibold">{user.name.split(" ")[0]}</span>
                <span className="rounded-full bg-clay-soft px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-clay-dark">
                  {formatRoleLabel(user.role)}
                </span>
              </Link>
              <button
                type="button"
                onClick={handleLogout}
                className="rounded-full px-3 py-2 text-xs font-semibold text-charcoal transition-colors hover:bg-oat hover:text-espresso"
              >
                Sign out
              </button>
            </>
          ) : (
            <>
              <Link
                href="/login"
                className="rounded-full px-3.5 py-2 text-sm font-medium text-charcoal transition-colors hover:bg-oat hover:text-espresso"
              >
                Sign in
              </Link>
              <Link
                href="/register"
                className="rounded-full bg-espresso px-3.5 py-2 text-xs font-semibold text-linen transition-colors hover:bg-clay"
              >
                Join
              </Link>
            </>
          )}

          <Link
            href="/cart"
            className="inline-flex items-center gap-2 rounded-full border border-sand bg-white px-4 py-2 text-sm font-medium text-espresso shadow-sm transition-colors hover:border-espresso/30 hover:bg-oat"
          >
            <svg
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.75"
              className="h-4 w-4"
              aria-hidden="true"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                d="M6 7h12l-1 13H7L6 7Zm3 0V6a3 3 0 1 1 6 0v1"
              />
            </svg>
            <span>Cart</span>
            {itemCount > 0 && (
              <span className="inline-flex h-5 min-w-[20px] items-center justify-center rounded-full bg-clay px-1.5 text-[11px] font-semibold text-white">
                {itemCount}
              </span>
            )}
          </Link>
        </div>

        <button
          type="button"
          onClick={() => setMobileOpen((prev) => !prev)}
          aria-expanded={mobileOpen}
          aria-label="Toggle navigation menu"
          className="inline-flex items-center justify-center rounded-full border border-sand bg-white p-2.5 text-espresso transition-colors hover:bg-oat md:hidden"
        >
          {mobileOpen ? (
            <svg
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.8"
              className="h-5 w-5"
              aria-hidden="true"
            >
              <path strokeLinecap="round" d="M6 6l12 12M18 6 6 18" />
            </svg>
          ) : (
            <svg
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.8"
              className="h-5 w-5"
              aria-hidden="true"
            >
              <path strokeLinecap="round" d="M4 7h16M4 12h16M4 17h16" />
            </svg>
          )}
        </button>
      </nav>

      {mobileOpen && (
        <div className="border-t border-sand bg-linen px-4 pb-6 pt-4 md:hidden">
          <form
            onSubmit={handleSearchSubmit}
            role="search"
            className="mb-4 flex items-center rounded-full border border-sand bg-white px-4 py-2.5"
          >
            <svg
              viewBox="0 0 20 20"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.75"
              className="mr-2.5 h-4 w-4 shrink-0 text-charcoal"
              aria-hidden="true"
            >
              <circle cx="9" cy="9" r="6" />
              <path strokeLinecap="round" d="m13.5 13.5 3.5 3.5" />
            </svg>
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search kits..."
              aria-label="Search craft kits"
              className="w-full bg-transparent text-sm text-espresso placeholder:text-charcoal/70 focus:outline-none"
            />
          </form>

          <div className="flex flex-col space-y-1">
            {NAV_LINKS.map((item) => (
              <Link
                key={item.label}
                href={item.href}
                onClick={() => setMobileOpen(false)}
                className="rounded-xl px-3 py-2.5 text-base font-medium text-espresso transition-colors hover:bg-oat"
              >
                {item.label}
              </Link>
            ))}
          </div>
          <div className="mt-4 grid grid-cols-2 gap-3 border-t border-sand pt-4">
            {user ? (
              <>
                <Link
                  href={dashboardHref}
                  onClick={() => setMobileOpen(false)}
                  className="rounded-full border border-sand bg-white py-2.5 text-center text-sm font-medium text-espresso"
                >
                  {user.name.split(" ")[0]} ({formatRoleLabel(user.role)})
                </Link>
                <button
                  type="button"
                  onClick={handleLogout}
                  className="rounded-full bg-espresso py-2.5 text-center text-sm font-medium text-linen"
                >
                  Sign out
                </button>
              </>
            ) : (
              <>
                <Link
                  href="/login"
                  onClick={() => setMobileOpen(false)}
                  className="rounded-full border border-sand bg-white py-2.5 text-center text-sm font-medium text-espresso"
                >
                  Sign in
                </Link>
                <Link
                  href="/register"
                  onClick={() => setMobileOpen(false)}
                  className="rounded-full bg-espresso py-2.5 text-center text-sm font-medium text-linen"
                >
                  Create Account
                </Link>
              </>
            )}
          </div>
        </div>
      )}
    </header>
  );
}
