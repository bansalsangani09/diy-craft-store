"use client";

import { useState } from "react";
import Link from "next/link";
import ProductCard from "@/components/ProductCard";
import { CRAFT_CATEGORIES, FEATURED_KITS } from "@/features/products/sampleKits";

const FILTER_TABS = [
  { id: "all", label: "All Kits" },
  ...CRAFT_CATEGORIES.map((cat) => ({ id: cat.id, label: cat.shortName })),
];

export default function FeaturedProductsSection({ initialKits = FEATURED_KITS }) {
  const [activeCategory, setActiveCategory] = useState("all");

  const sourceKits = initialKits.length > 0 ? initialKits : FEATURED_KITS;
  const visibleKits =
    activeCategory === "all"
      ? sourceKits
      : sourceKits.filter((kit) => kit.category === activeCategory);

  return (
    <section id="featured" className="border-t border-sand bg-oat/55">
      <div className="mx-auto max-w-7xl px-4 py-20 sm:px-6 lg:px-8">
        <div className="flex flex-col justify-between gap-6 lg:flex-row lg:items-end">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-clay">
              Featured Kits
            </p>
            <h2 className="mt-2 font-serif text-3xl font-semibold tracking-tight text-espresso sm:text-4xl">
              Bestselling projects for your weekend
            </h2>
            <p className="mt-3 max-w-2xl text-base text-charcoal">
              Filter by craft medium to find your next relaxing ritual, complete with pre-measured
              supplies and step-by-step instructions.
            </p>
          </div>

          <div
            role="tablist"
            aria-label="Filter featured kits by craft category"
            className="flex flex-wrap gap-2"
          >
            {FILTER_TABS.map((tab) => {
              const isSelected = activeCategory === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  aria-selected={isSelected}
                  onClick={() => setActiveCategory(tab.id)}
                  className={`rounded-full px-4 py-2 text-xs font-semibold transition-all sm:text-sm ${
                    isSelected
                      ? "bg-espresso text-linen shadow-sm"
                      : "border border-sand bg-white text-charcoal hover:border-espresso/30 hover:text-espresso"
                  }`}
                >
                  {tab.label}
                </button>
              );
            })}
          </div>
        </div>

        <div className="mt-10 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {visibleKits.map((kit) => (
            <ProductCard key={kit.slug} kit={kit} />
          ))}
        </div>

        <div className="mt-12 flex flex-col items-center justify-between gap-4 rounded-3xl border border-sand bg-white px-6 py-6 sm:flex-row sm:px-8">
          <div>
            <h3 className="font-serif text-xl font-semibold text-espresso">
              Not sure where to start?
            </h3>
            <p className="mt-1 text-sm text-charcoal">
              Explore all small-batch kits sorted by skill level, craft time, and medium.
            </p>
          </div>
          <Link
            href="/shop"
            className="inline-flex shrink-0 items-center gap-2 rounded-full bg-clay px-6 py-3 text-sm font-semibold text-white transition-colors hover:bg-clay-dark"
          >
            <span>Browse Full Storefront</span>
            <span aria-hidden="true">&rarr;</span>
          </Link>
        </div>
      </div>
    </section>
  );
}
