"use client";

import { useState } from "react";
import Link from "next/link";
import SaveKit from "./SaveKit";
import { useCart } from "@/context/CartContext";
import { formatINR, getAvailableStock, getDiscountPercent } from "@/lib/money";

const SKILL_BADGES = {
  beginner: "bg-sage-soft text-sage-dark",
  intermediate: "bg-clay-soft text-clay-dark",
  advanced: "bg-oat text-espresso",
};

export default function ProductCard({ kit }) {
  const { addItem } = useCart();
  const [adding, setAdding] = useState(false);
  const [feedback, setFeedback] = useState({ type: "", text: "" });

  const skillStyle = SKILL_BADGES[kit.skillLevel] || SKILL_BADGES.beginner;
  const activeVariants = Array.isArray(kit.variants)
    ? kit.variants.filter((v) => v.isActive !== false)
    : [];
  const firstVariant = activeVariants[0] || null;
  const hasMultipleVariants = activeVariants.length > 1;
  const activePrice =
    Number(kit.activePrice ?? kit.price) + Number(firstVariant?.priceDelta || 0);
  const compareAtPrice = kit.compareAtPrice ? Number(kit.compareAtPrice) : 0;
  const discountPct = getDiscountPercent(activePrice, compareAtPrice);
  const available = getAvailableStock(kit, hasMultipleVariants ? null : firstVariant);
  const isOutOfStock = available <= 0;
  const isLowStock = !isOutOfStock && available <= (kit.lowStockThreshold || 5);

  async function handleQuickAdd() {
    if (isOutOfStock || adding) return;
    setAdding(true);
    setFeedback({ type: "", text: "" });
    try {
      await addItem(kit, 1, firstVariant);
      setFeedback({ type: "success", text: "Added to cart" });
      setTimeout(() => setFeedback({ type: "", text: "" }), 2400);
    } catch (err) {
      setFeedback({ type: "error", text: err.message || "Could not add" });
    } finally {
      setAdding(false);
    }
  }

  return (
    <article className="group flex flex-col overflow-hidden rounded-3xl border border-sand bg-white shadow-card transition-all duration-300 hover:-translate-y-1 hover:shadow-elevated">
      <Link
        href={`/products/${kit.slug}`}
        className="relative block aspect-[4/3] overflow-hidden bg-oat"
      >
        <img
          src={kit.images?.[0] || "/images/hero-studio.jpg"}
          alt={kit.name}
          className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
        />
        <div className="absolute left-3.5 right-3.5 top-3.5 flex items-start justify-between gap-2">
          <div className="flex flex-wrap gap-1.5">
            {kit.badge && (
              <span className="rounded-full bg-espresso/90 px-3 py-1 text-[11px] font-medium tracking-wide text-linen backdrop-blur-sm">
                {kit.badge}
              </span>
            )}
            {discountPct > 0 && (
              <span className="rounded-full bg-clay px-2.5 py-1 text-[11px] font-semibold text-white shadow-sm">
                {discountPct}% OFF
              </span>
            )}
          </div>
          {isOutOfStock ? (
            <span className="rounded-full bg-espresso/90 px-2.5 py-1 text-[11px] font-medium text-linen">
              Out of Stock
            </span>
          ) : isLowStock ? (
            <span className="rounded-full bg-clay-soft/95 px-2.5 py-1 text-[11px] font-semibold text-clay-dark">
              Only {available} left
            </span>
          ) : null}
        </div>
        <span
          className={`absolute bottom-3.5 left-3.5 rounded-full px-2.5 py-1 text-[11px] font-medium capitalize ${skillStyle}`}
        >
          {kit.skillLevel || "beginner"}
        </span>
      </Link>

      <div className="flex flex-1 flex-col justify-between p-5">
        <div>
          <div className="flex items-center justify-between gap-2 text-xs text-charcoal">
            <span className="font-medium uppercase tracking-[0.14em] text-clay">
              {kit.categoryLabel || kit.category}
            </span>
            {kit.estimatedDuration && <span>{kit.estimatedDuration}</span>}
          </div>

          <Link href={`/products/${kit.slug}`} className="mt-2 block">
            <h3 className="font-serif text-lg font-semibold leading-snug text-espresso transition-colors group-hover:text-clay">
              {kit.name}
            </h3>
          </Link>

          <p className="mt-2 line-clamp-2 text-sm leading-relaxed text-charcoal">
            {kit.description}
          </p>
        </div>

        <div className="mt-5">
          <div className="flex flex-wrap items-center gap-1.5 text-xs text-charcoal">
            {kit.reviewCount > 0 ? (
              <>
                <span className="text-clay" aria-hidden="true">
                  ★
                </span>
                <span className="font-semibold text-espresso">
                  {Number(kit.rating || 0).toFixed(1)}
                </span>
                <span>({kit.reviewCount})</span>
                {kit.kitContents?.length > 0 && <span className="text-sand">•</span>}
              </>
            ) : null}
            {kit.kitContents?.length > 0 && (
              <span>{kit.kitContents.length} supplies inside</span>
            )}
            {!isOutOfStock && !isLowStock && (
              <>
                {(kit.reviewCount > 0 || kit.kitContents?.length > 0) && (
                  <span className="text-sand">•</span>
                )}
                <span className="font-medium text-sage-dark">In Stock</span>
              </>
            )}
          </div>

          <div className="mt-4 flex items-end justify-between gap-2 border-t border-sand/70 pt-4">
            <div className="min-w-0">
              <div className="flex flex-wrap items-baseline gap-1.5">
                <span className="font-serif text-xl font-semibold text-espresso">
                  {formatINR(activePrice)}
                </span>
                {compareAtPrice > activePrice && (
                  <span className="text-xs text-charcoal line-through">
                    {formatINR(compareAtPrice)}
                  </span>
                )}
              </div>
              <span className="block text-[11px] text-charcoal">
                {hasMultipleVariants ? "Multiple options" : "Complete kit"}
              </span>
            </div>

            {hasMultipleVariants ? (
              <Link
                href={`/products/${kit.slug}`}
                className="shrink-0 rounded-full bg-oat px-4 py-2 text-xs font-semibold text-espresso transition-colors hover:bg-espresso hover:text-linen"
              >
                Choose
              </Link>
            ) : (
              <button
                type="button"
                disabled={isOutOfStock || adding}
                onClick={handleQuickAdd}
                className="shrink-0 rounded-full bg-espresso px-4 py-2 text-xs font-semibold text-linen transition-colors hover:bg-clay disabled:cursor-not-allowed disabled:bg-sand disabled:text-charcoal"
              >
                {isOutOfStock
                  ? "Sold Out"
                  : adding
                    ? "Adding..."
                    : feedback.type === "success"
                      ? "Added ✓"
                      : "Quick Add"}
              </button>
            )}
          </div>

          {feedback.type === "error" && (
            <p className="mt-2 text-xs text-clay-dark" role="alert">
              {feedback.text}
            </p>
          )}
        </div>
      </div>

      <div className="flex items-center justify-between border-t border-sand/50 px-4 py-1.5">
        <SaveKit kit={kit} />
        <Link
          href={`/products/${kit.slug}`}
          className="text-xs font-medium text-charcoal transition-colors hover:text-espresso"
        >
          Details →
        </Link>
      </div>
    </article>
  );
}
