"use client";

import { useState } from "react";
import Link from "next/link";
import { CRAFT_CATEGORIES } from "@/features/products/sampleKits";

export default function Footer() {
  const [email, setEmail] = useState("");
  const [subscribed, setSubscribed] = useState(false);

  function handleSubmit(event) {
    event.preventDefault();
    if (!email.trim()) return;
    setSubscribed(true);
    setEmail("");
  }

  return (
    <footer className="border-t border-sand bg-espresso text-linen">
      <div className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
        <div className="grid gap-12 lg:grid-cols-12">
          <div className="lg:col-span-4">
            <Link href="/" className="inline-block font-serif text-2xl font-semibold tracking-tight">
              Craft &amp; Create
            </Link>
            <p className="mt-4 max-w-sm text-sm leading-relaxed text-linen/75">
              Modern DIY craft kits thoughtfully designed for unhurried, screen-free evenings.
              Every box arrives with small-batch natural materials, reusable tools, and calm
              video guidance.
            </p>
            <div className="mt-6 flex flex-wrap gap-2 text-xs text-linen/70">
              <span className="rounded-full border border-linen/20 px-3 py-1">
                Plastic-Free Packaging
              </span>
              <span className="rounded-full border border-linen/20 px-3 py-1">
                Guided Video Workshops
              </span>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-8 sm:grid-cols-2 lg:col-span-4">
            <div>
              <h3 className="text-xs font-semibold uppercase tracking-[0.18em] text-linen/60">
                Craft Kits
              </h3>
              <ul className="mt-4 space-y-2.5 text-sm">
                {CRAFT_CATEGORIES.map((category) => (
                  <li key={category.id}>
                    <Link
                      href={`/shop?category=${category.id}`}
                      className="text-linen/80 transition-colors hover:text-white"
                    >
                      {category.name}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>

            <div>
              <h3 className="text-xs font-semibold uppercase tracking-[0.18em] text-linen/60">
                Studio
              </h3>
              <ul className="mt-4 space-y-2.5 text-sm">
                <li>
                  <Link href="/shop" className="text-linen/80 transition-colors hover:text-white">
                    Shop All Kits
                  </Link>
                </li>
                <li>
                  <Link href="/#categories" className="text-linen/80 transition-colors hover:text-white">
                    Browse Categories
                  </Link>
                </li>
                <li>
                  <Link href="/#featured" className="text-linen/80 transition-colors hover:text-white">
                    Featured Releases
                  </Link>
                </li>
                <li>
                  <Link href="/login" className="text-linen/80 transition-colors hover:text-white">
                    Maker Account
                  </Link>
                </li>
                <li>
                  <Link href="/cart" className="text-linen/80 transition-colors hover:text-white">
                    Shopping Cart
                  </Link>
                </li>
              </ul>
            </div>
          </div>

          <div className="lg:col-span-4">
            <h3 className="text-xs font-semibold uppercase tracking-[0.18em] text-linen/60">
              Seasonal Studio Notes
            </h3>
            <p className="mt-4 text-sm leading-relaxed text-linen/75">
              Receive early access to limited-edition pottery glazes, new tufting palettes, and
              10% off your first kit.
            </p>
            <form onSubmit={handleSubmit} className="mt-5 flex flex-col gap-2.5 sm:flex-row">
              <label htmlFor="newsletter-email" className="sr-only">
                Email address
              </label>
              <input
                id="newsletter-email"
                type="email"
                required
                value={email}
                onChange={(e) => {
                  setEmail(e.target.value);
                  if (subscribed) setSubscribed(false);
                }}
                placeholder="you@example.com"
                className="w-full rounded-full border border-linen/20 bg-white/10 px-4 py-2.5 text-sm text-linen placeholder:text-linen/50 focus:border-clay focus:outline-none"
              />
              <button
                type="submit"
                className="shrink-0 rounded-full bg-clay px-5 py-2.5 text-sm font-medium text-white transition-colors hover:bg-clay-dark"
              >
                Subscribe
              </button>
            </form>
            {subscribed && (
              <p className="mt-2.5 text-xs text-sage-soft">
                Welcome to the studio. Watch your inbox for our next small-batch release.
              </p>
            )}
          </div>
        </div>

        <div className="mt-14 flex flex-col items-start justify-between gap-4 border-t border-linen/15 pt-8 text-xs text-linen/60 sm:flex-row sm:items-center">
          <p>&copy; {new Date().getFullYear()} Craft &amp; Create Studio. All rights reserved.</p>
          <p>Hand-packed in Portland · Free US shipping on orders $75+</p>
        </div>
      </div>
    </footer>
  );
}
