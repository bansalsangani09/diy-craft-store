"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { fetchCategories } from "@/features/products/catalogApi";
import { apiRequest } from "@/services/api";

export default function Footer({ navigation }) {
  const [email, setEmail] = useState("");
  const [subscribed, setSubscribed] = useState(false);

  const [categories,setCategories] = useState([]);
  const [error,setError] = useState("");
  useEffect(()=>{fetchCategories().then(setCategories)},[]);
  async function handleSubmit(event) {
    event.preventDefault();
    setError("");
    try {
      await apiRequest("/newsletter/subscribe",{method:"POST",body:JSON.stringify({email})});
      setSubscribed(true);
      setEmail("");
    } catch(e) {setError(e.message)}
  }

  return (
    <footer className="border-t border-sand bg-espresso text-linen">
      <div className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
        <div className="grid gap-12 lg:grid-cols-12">
          <div className="lg:col-span-4">
            <Link href="/" className="inline-flex items-center gap-3 font-serif text-2xl font-semibold tracking-tight">
              <img src="/icon-192.png" width="36" height="36" alt="" /> Hunarloom
            </Link>
            <div id="install-app" />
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
                {categories.map((category) => (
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
                {navigation ? navigation.footerLinks.map(({ label, href }) => (
                  <li key={href + label}><Link href={href}>{label}</Link></li>
                )) : <>
                <li>
                  <Link href="/about" className="text-linen/80 transition-colors hover:text-white">
                    About Us
                  </Link>
                </li>
                <li>
                  <Link href="/blog" className="text-linen/80 transition-colors hover:text-white">
                    Blog & Insights
                  </Link>
                </li>
                <li>
                  <Link href="/careers" className="text-linen/80 transition-colors hover:text-white">
                    Careers
                  </Link>
                </li>
                <li>
                  <Link href="/partners" className="text-linen/80 transition-colors hover:text-white">
                    Clients & Partners
                  </Link>
                </li>
                <li>
                  <Link href="/testimonials" className="text-linen/80 transition-colors hover:text-white">
                    Testimonials
                  </Link>
                </li>
                <li>
                  <Link href="/faq" className="text-linen/80 transition-colors hover:text-white">
                    FAQs
                  </Link>
                </li>
                <li>
                  <Link href="/contact" className="text-linen/80 transition-colors hover:text-white">
                    Contact Support
                  </Link>
                </li>
                <li>
                  <Link href="/shipping" className="text-linen/80 transition-colors hover:text-white">
                    Shipping Policy
                  </Link>
                </li>
                <li>
                  <Link href="/returns" className="text-linen/80 transition-colors hover:text-white">
                    Returns & Refunds
                  </Link>
                </li>
                <li>
                  <Link href="/cancellation" className="text-linen/80 transition-colors hover:text-white">
                    Cancellation Policy
                  </Link>
                </li>
                <li>
                  <Link href="/privacy" className="text-linen/80 transition-colors hover:text-white">
                    Privacy Policy
                  </Link>
                </li>
                <li>
                  <Link href="/terms" className="text-linen/80 transition-colors hover:text-white">
                    Terms of Service
                  </Link>
                </li>
                </>}
                {navigation?.socialLinks.map(({ label, href }) => (
                  <li key={href + label}><Link href={href}>{label}</Link></li>
                ))}
              </ul>
            </div>
          </div>

          <div className="lg:col-span-4">
            <h3 className="text-xs font-semibold uppercase tracking-[0.18em] text-linen/60">
              Seasonal Studio Notes
            </h3>
            <p className="mt-4 text-sm leading-relaxed text-linen/75">
              Join the list for seasonal releases and craft inspiration.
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
            {error && <p role="alert">{error}</p>}
            {subscribed && (
              <p className="mt-2.5 text-xs text-sage-soft">
                Your subscription has been saved.
              </p>
            )}
          </div>
        </div>

        <div className="mt-14 flex flex-col items-start justify-between gap-4 border-t border-linen/15 pt-8 text-xs text-linen/60 sm:flex-row sm:items-center">
          <p>&copy; {new Date().getFullYear()} Hunarloom Studio. All rights reserved.</p>
          <p>Hand-packed for makers across India</p>
        </div>
      </div>
      <nav aria-label="Store information" className="flex flex-wrap justify-center gap-5 p-5 text-sm">
        {["About","Contact","FAQ","Shipping","Returns","Privacy","Terms"].map(label=><Link key={label} href={"/"+label.toLowerCase()}>{label}</Link>)}
      </nav>
    </footer>
  );
}
