"use client";

import { useState } from "react";
import Link from "next/link";
import ProductCard from "@/components/ProductCard";
import { useCart } from "@/context/CartContext";

const SKILL_DESCRIPTIONS = {
  beginner: "Beginner friendly — no prior experience needed",
  intermediate: "Intermediate — great for a relaxed weekend project",
  advanced: "Advanced — detailed multi-session craft",
};

import SaveKit from "@/components/SaveKit";
export default function ProductDetailView({ kit, relatedKits = [], reviews = [] }) {
  const { addItem } = useCart();
  const [selectedImageIndex, setSelectedImageIndex] = useState(0);
  const [selectedVariantIdx, setSelectedVariantIdx] = useState(0);
  const [quantity, setQuantity] = useState(1);
  const [adding, setAdding] = useState(false);
  const [cartFeedback, setCartFeedback] = useState({ type: "", message: "" });

  const variants = Array.isArray(kit.variants) ? kit.variants.filter(v=>v.isActive !== false) : [];
  const activeVariant = variants[selectedVariantIdx] || null;
  const effectivePrice = Math.max(0, Number(kit.activePrice ?? kit.price) + Number(activeVariant?.priceDelta || 0));

  async function handleAddToCart() {
    setAdding(true);
    setCartFeedback({ type: "", message: "" });
    try {
      await addItem(kit, quantity, activeVariant);
      setCartFeedback({
        type: "success",
        message: `Added ${quantity} × ${kit.name} to your cart.`,
      });
    } catch (err) {
      setCartFeedback({
        type: "error",
        message: err.message || "Could not add item to cart.",
      });
    } finally {
      setAdding(false);
    }
  }

  const images = kit.images && kit.images.length > 0 ? kit.images : ["/images/hero-studio.jpg"];
  const activeImage = images[selectedImageIndex] || images[0];
  const available = Math.max(0, Math.min(kit.stock - (kit.reserved || 0), activeVariant ? activeVariant.stock - (activeVariant.reserved || 0) : kit.variants?.length ? 0 : Infinity));
  const maxQty = Math.max(1, Math.min(10,available));

  return (
    <main className="mx-auto max-w-7xl px-4 py-10 sm:px-6 sm:py-14 lg:px-8">
      <nav aria-label="Breadcrumb" className="flex flex-wrap items-center gap-2 text-xs text-charcoal">
        <Link href="/" className="hover:text-espresso">
          Home
        </Link>
        <span aria-hidden="true">/</span>
        <Link href="/shop" className="hover:text-espresso">
          Shop
        </Link>
        <span aria-hidden="true">/</span>
        <Link href={`/shop?category=${kit.category}`} className="hover:text-espresso">
          {kit.categoryLabel || kit.category}
        </Link>
        <span aria-hidden="true">/</span>
        <span className="font-medium text-espresso">{kit.name}</span>
      </nav>

      <section className="mt-8 grid grid-cols-1 gap-10 lg:grid-cols-12 lg:gap-12">
        <div className="lg:col-span-6">
          <div className="relative aspect-[4/3] overflow-hidden rounded-[2rem] border border-sand bg-oat shadow-card">
            <img
              src={activeImage}
              alt={kit.name}
              className="h-full w-full object-cover"
            />
            {kit.badge && (
              <span className="absolute left-5 top-5 rounded-full bg-espresso/90 px-3.5 py-1.5 text-xs font-medium text-linen backdrop-blur-sm">
                {kit.badge}
              </span>
            )}
          </div>

          {images.length > 1 && (
            <div className="mt-4 flex gap-3">
              {images.map((src, idx) => (
                <button
                  key={`${src}-${idx}`}
                  type="button"
                  onClick={() => setSelectedImageIndex(idx)}
                  className={`h-20 w-24 overflow-hidden rounded-2xl border transition-all ${
                    selectedImageIndex === idx
                      ? "border-clay ring-2 ring-clay/30"
                      : "border-sand opacity-75 hover:opacity-100"
                  }`}
                >
                  <img src={src} alt={`${kit.name} preview ${idx + 1}`} className="h-full w-full object-cover" />
                </button>
              ))}
            </div>
          )}
        </div>

        <div className="lg:col-span-6">
          <div className="flex flex-wrap items-center gap-2.5 text-xs">
            <Link
              href={`/shop?category=${kit.category}`}
              className="rounded-full bg-clay-soft px-3 py-1 font-semibold uppercase tracking-[0.14em] text-clay-dark"
            >
              {kit.categoryLabel || kit.category}
            </Link>
            <span className="rounded-full bg-sage-soft px-3 py-1 font-medium capitalize text-sage-dark">
              {kit.skillLevel}
            </span>
            {kit.estimatedDuration && (
              <span className="rounded-full border border-sand bg-white px-3 py-1 font-medium text-charcoal">
                Est. {kit.estimatedDuration}
              </span>
            )}
          </div>

          <h1 className="mt-4 font-serif text-3xl font-semibold tracking-tight text-espresso sm:text-4xl">
            {kit.name}
          </h1>
          <SaveKit kit={kit}/>

          <div className="mt-3 flex flex-wrap items-center gap-3 text-sm">
            <div className="flex items-center gap-1.5">
              <span className="text-clay" aria-hidden="true">
                ★
              </span>
              <span className="font-semibold text-espresso">{Number(kit.rating || 0).toFixed(1)}</span>
              <span className="text-charcoal">({kit.reviewCount || 0} maker reviews)</span>
            </div>
            <span className="text-sand">•</span>
            <span className={available > 0 ? "font-medium text-sage-dark" : "font-medium text-clay-dark"}>
              {available > 0 ? `In stock (${available} ready to ship)` : "Currently sold out"}
            </span>
          </div>

          <div className="mt-6 flex items-baseline gap-3 border-y border-sand py-5">
            <span className="font-serif text-3xl font-semibold text-espresso">₹{(effectivePrice/100).toFixed(2)}</span>
            <span className="text-sm text-charcoal">
              Complete studio kit · Tracked delivery across India
            </span>
          </div>

          {variants.length > 0 && (
            <div className="mt-5">
              <p className="text-xs font-semibold uppercase tracking-[0.14em] text-espresso">
                Select {variants[0].name || "Option"}
              </p>
              <div className="mt-2.5 flex flex-wrap gap-2">
                {variants.map((variant, idx) => (
                  <button
                    key={`${variant.name}-${variant.value}-${idx}`}
                    type="button"
                    onClick={() => {setSelectedVariantIdx(idx); setQuantity(1)}}
                    className={`rounded-full px-4 py-2 text-xs font-semibold transition-all ${
                      selectedVariantIdx === idx
                        ? "bg-espresso text-linen"
                        : "border border-sand bg-white text-espresso hover:bg-oat"
                    }`}
                  >
                    {variant.value}
                    {variant.priceDelta ? ` (+₹${(variant.priceDelta/100).toFixed(2)})` : ""}
                  </button>
                ))}
              </div>
            </div>
          )}

          <p className="mt-6 text-base leading-relaxed text-charcoal">
            {kit.longDescription || kit.description}
          </p>

          <p className="mt-3 text-xs font-medium text-charcoal">
            {SKILL_DESCRIPTIONS[kit.skillLevel] || SKILL_DESCRIPTIONS.beginner}
          </p>

          <div className="mt-7 flex flex-col gap-3 sm:flex-row sm:items-center">
            <div className="inline-flex items-center justify-between rounded-full border border-sand bg-white px-3 py-2 sm:w-36">
              <button
                type="button"
                aria-label="Decrease quantity"
                onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                className="flex h-7 w-7 items-center justify-center rounded-full text-base font-medium text-espresso hover:bg-oat"
              >
                &minus;
              </button>
              <span className="text-sm font-semibold text-espresso">{quantity}</span>
              <button
                type="button"
                aria-label="Increase quantity"
                onClick={() => setQuantity((q) => Math.min(maxQty, q + 1))}
                className="flex h-7 w-7 items-center justify-center rounded-full text-base font-medium text-espresso hover:bg-oat"
              >
                +
              </button>
            </div>

            <button
              type="button"
              disabled={!available || quantity > maxQty || adding}
              onClick={handleAddToCart}
              className="flex-1 rounded-full bg-espresso px-7 py-3.5 text-sm font-semibold text-linen shadow-sm transition-colors hover:bg-clay disabled:cursor-not-allowed disabled:opacity-50"
            >
              {adding
                ? "Adding..."
                : `Add ${quantity} to Cart · ₹${(effectivePrice * quantity/100).toFixed(2)}`}
            </button>
          </div>

          {cartFeedback.message && (
            <div
              role="status"
              className={`mt-4 flex flex-wrap items-center justify-between gap-2 rounded-2xl border px-4 py-3 text-xs leading-relaxed ${
                cartFeedback.type === "error"
                  ? "border-clay/30 bg-clay-soft text-clay-dark"
                  : "border-sage/30 bg-sage-soft text-sage-dark"
              }`}
            >
              <span>{cartFeedback.message}</span>
              {cartFeedback.type === "success" && (
                <Link href="/cart" className="font-semibold underline underline-offset-4">
                  View Cart &rarr;
                </Link>
              )}
            </div>
          )}

          {kit.kitContents && kit.kitContents.length > 0 && (
            <div className="mt-8 rounded-3xl border border-sand bg-white p-6 shadow-card">
              <h2 className="font-serif text-lg font-semibold text-espresso">
                What&apos;s inside your box
              </h2>
              <ul className="mt-4 grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                {kit.kitContents.map((item) => (
                  <li key={item} className="flex items-start gap-2.5 text-sm text-charcoal">
                    <svg
                      viewBox="0 0 20 20"
                      fill="currentColor"
                      className="mt-0.5 h-4 w-4 shrink-0 text-sage"
                      aria-hidden="true"
                    >
                      <path
                        fillRule="evenodd"
                        d="M16.704 5.29a1 1 0 0 1 .006 1.414l-7.25 7.3a1 1 0 0 1-1.42 0L3.29 9.254a1 1 0 0 1 1.42-1.408l4.04 4.067 6.54-6.617a1 1 0 0 1 1.414-.006Z"
                        clipRule="evenodd"
                      />
                    </svg>
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}

          <div className="mt-6 grid grid-cols-1 gap-3 text-xs text-charcoal sm:grid-cols-3">
            <div className="rounded-2xl border border-sand bg-oat/50 p-3.5">
              <p className="font-semibold text-espresso">Video Workshop</p>
              <p className="mt-1">QR access card inside every box</p>
            </div>
            <div className="rounded-2xl border border-sand bg-oat/50 p-3.5">
              <p className="font-semibold text-espresso">Plastic-Free</p>
              <p className="mt-1">Compostable inserts &amp; gift wrap ready</p>
            </div>
            <div className="rounded-2xl border border-sand bg-oat/50 p-3.5">
              <p className="font-semibold text-espresso">Studio Guarantee</p>
              <p className="mt-1">30-day complimentary returns</p>
            </div>
          </div>
        </div>
      </section>

      <section className="mt-16 border-t border-sand pt-12">
        <h2 className="font-serif text-2xl font-semibold text-espresso">Maker Reviews</h2>
        {reviews.length > 0 ? (
          <div className="mt-6 grid grid-cols-1 gap-4 md:grid-cols-2">
            {reviews.map((review) => (
              <article
                key={review._id}
                className="rounded-3xl border border-sand bg-white p-5 shadow-card"
              >
                <div className="flex items-center justify-between text-xs text-charcoal">
                  <span className="font-semibold text-espresso">{review.authorName}</span>
                  <span className="text-clay">{"★".repeat(review.rating)}</span>
                </div>
                {review.title && (
                  <h3 className="mt-2 font-serif text-base font-semibold text-espresso">
                    {review.title}
                  </h3>
                )}
                <p className="mt-1.5 text-sm leading-relaxed text-charcoal">{review.comment}</p>
              </article>
            ))}
          </div>
        ) : (
          <p className="mt-3 text-sm text-charcoal">
            Rated {Number(kit.rating || 0).toFixed(1)}/5 across {kit.reviewCount || 0} makers. Sign
            in after checkout to leave a verified studio review.
          </p>
        )}
      </section>

      {relatedKits.length > 0 && (
        <section className="mt-16 border-t border-sand pt-16">
          <div className="flex items-end justify-between gap-4">
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.2em] text-clay">
                Keep Exploring
              </p>
              <h2 className="mt-2 font-serif text-2xl font-semibold text-espresso sm:text-3xl">
                More kits you might enjoy
              </h2>
            </div>
            <Link
              href="/shop"
              className="text-sm font-semibold text-clay underline underline-offset-4 hover:text-clay-dark"
            >
              View all kits
            </Link>
          </div>

          <div className="mt-8 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {relatedKits.map((item) => (
              <ProductCard key={item.slug} kit={item} />
            ))}
          </div>
        </section>
      )}
    </main>
  );
}
