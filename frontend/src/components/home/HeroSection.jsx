"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { formatINR, getDiscountPercent } from "@/lib/money";

const CRAFT_PILLARS = [
  { label: "All materials included", detail: "Zero extra trips to the craft store" },
  { label: "Guided instructions", detail: "Step-by-step maker guides inside" },
  { label: "Gift-ready boxes", detail: "Neatly packed for unhurried weekends" },
];

export default function HeroSection({ banner, announcement, store, featuredKits = [] }) {
  const slides = featuredKits.slice(0, 4);
  const hasSlides = slides.length > 0;
  const [activeIndex, setActiveIndex] = useState(0);
  const [paused, setPaused] = useState(false);

  useEffect(() => {
    if (!hasSlides || slides.length < 2 || paused) return;
    const timer = setInterval(() => {
      setActiveIndex((prev) => (prev + 1) % slides.length);
    }, 5500);
    return () => clearInterval(timer);
  }, [hasSlides, slides.length, paused]);

  const activeKit = hasSlides ? slides[activeIndex % slides.length] : null;
  const firstVariant = activeKit?.variants?.find((v) => v.isActive !== false) || null;
  const activePrice = activeKit
    ? Number(activeKit.activePrice ?? activeKit.price) + Number(firstVariant?.priceDelta || 0)
    : 0;
  const compareAtPrice = activeKit?.compareAtPrice ? Number(activeKit.compareAtPrice) : 0;
  const discountPct = getDiscountPercent(activePrice, compareAtPrice);

  function goPrev() {
    setActiveIndex((prev) => (prev - 1 + slides.length) % slides.length);
  }

  function goNext() {
    setActiveIndex((prev) => (prev + 1) % slides.length);
  }

  return (
    <section
      className="relative overflow-hidden border-b border-sand bg-gradient-to-b from-linen via-linen to-oat/60"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
    >
      <div className="mx-auto grid max-w-7xl items-center gap-10 px-4 py-12 sm:px-6 sm:py-16 lg:grid-cols-12 lg:gap-10 lg:px-8 lg:py-20">
        <div className="lg:col-span-6">
          <div className="inline-flex items-center gap-2 rounded-full border border-sand bg-white px-3.5 py-1.5 text-xs font-medium uppercase tracking-[0.18em] text-clay shadow-sm">
            <span className="h-1.5 w-1.5 rounded-full bg-clay" aria-hidden="true" />
            {announcement?.isActive ? announcement.text : store?.displayName || "Hunarloom Craft Kits"}
          </div>

          <h1 className="mt-5 max-w-xl font-serif text-4xl font-semibold leading-[1.08] tracking-tight text-espresso sm:text-5xl lg:text-[3.5rem]">
            {banner?.heading || "Make something tactile with your own two hands."}
          </h1>

          <p className="mt-5 max-w-lg text-base leading-relaxed text-charcoal sm:text-lg">
            {banner?.subheading ||
              "Curated DIY hobby kits for adults—pottery, tufting, macramé, soy candles, and paint-by-numbers delivered across India."}
          </p>

          <div className="mt-7 flex flex-wrap items-center gap-3.5">
            <Link
              href={/^\/(?![\/\\])/.test(banner?.ctaLink) ? banner.ctaLink : "/shop"}
              className="inline-flex items-center gap-2 rounded-full bg-espresso px-7 py-3.5 text-sm font-semibold text-linen shadow-sm transition-all hover:bg-clay"
            >
              <span>{banner?.ctaLabel || "Shop All Kits"}</span>
              <svg viewBox="0 0 20 20" fill="currentColor" className="h-4 w-4" aria-hidden="true">
                <path
                  fillRule="evenodd"
                  d="M3 10a.75.75 0 0 1 .75-.75h10.638L10.23 5.29a.75.75 0 1 1 1.04-1.08l5.5 5.25a.75.75 0 0 1 0 1.08l-5.5 5.25a.75.75 0 1 1-1.04-1.08l4.158-3.96H3.75A.75.75 0 0 1 3 10Z"
                  clipRule="evenodd"
                />
              </svg>
            </Link>
            <Link
              href="/shop?skill=beginner"
              className="inline-flex items-center rounded-full border border-sand bg-white px-6 py-3.5 text-sm font-semibold text-espresso transition-colors hover:border-espresso/30 hover:bg-oat"
            >
              Beginner Kits
            </Link>
          </div>

          <dl className="mt-9 grid grid-cols-1 gap-4 border-t border-sand pt-7 sm:grid-cols-3">
            {CRAFT_PILLARS.map((pillar) => (
              <div key={pillar.label}>
                <dt className="text-sm font-semibold text-espresso">{pillar.label}</dt>
                <dd className="mt-1 text-xs leading-relaxed text-charcoal">{pillar.detail}</dd>
              </div>
            ))}
          </dl>
        </div>

        <div className="relative lg:col-span-6">
          <div className="relative aspect-[4/3] overflow-hidden rounded-[2rem] border border-sand bg-oat shadow-elevated sm:aspect-[5/4]">
            <picture>
              {!activeKit && banner?.imageMobile?.url && (
                <source media="(max-width: 640px)" srcSet={banner.imageMobile.url} />
              )}
              <img
                key={activeKit?.slug || "hero"}
                src={activeKit?.images?.[0] || banner?.imageDesktop?.url || "/images/hero-studio.jpg"}
                alt={activeKit?.name || banner?.imageDesktop?.alt || "Hunarloom craft studio"}
                className="h-full w-full object-cover transition-all duration-500"
              />
            </picture>
            <div className="absolute inset-0 bg-gradient-to-t from-espresso/50 via-espresso/10 to-transparent" />

            {activeKit && (
              <div className="absolute left-4 right-4 top-4 flex items-center justify-between gap-2">
                <span className="rounded-full bg-espresso/85 px-3 py-1 text-[11px] font-medium uppercase tracking-[0.14em] text-linen backdrop-blur-sm">
                  {activeKit.categoryLabel || activeKit.category}
                </span>
                {discountPct > 0 && (
                  <span className="rounded-full bg-clay px-3 py-1 text-[11px] font-semibold text-white shadow-sm">
                    {discountPct}% OFF
                  </span>
                )}
              </div>
            )}

            {slides.length > 1 && (
              <div className="absolute bottom-4 right-4 flex items-center gap-2">
                <button
                  type="button"
                  onClick={goPrev}
                  aria-label="Previous featured kit"
                  className="inline-flex h-9 w-9 items-center justify-center rounded-full bg-white/90 text-espresso shadow-sm backdrop-blur-sm transition-colors hover:bg-white"
                >
                  &#8592;
                </button>
                <button
                  type="button"
                  onClick={goNext}
                  aria-label="Next featured kit"
                  className="inline-flex h-9 w-9 items-center justify-center rounded-full bg-white/90 text-espresso shadow-sm backdrop-blur-sm transition-colors hover:bg-white"
                >
                  &#8594;
                </button>
              </div>
            )}
          </div>

          {activeKit ? (
            <div className="mt-4 rounded-2xl border border-sand bg-white p-4 shadow-card sm:mx-4 sm:-mt-10 sm:relative sm:z-10">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="min-w-0">
                  <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-clay">
                    Featured Kit {activeIndex + 1} of {slides.length}
                    {activeKit.skillLevel ? ` · ${activeKit.skillLevel}` : ""}
                  </p>
                  <Link
                    href={`/products/${activeKit.slug}`}
                    className="mt-0.5 block truncate font-serif text-lg font-semibold text-espresso hover:text-clay"
                  >
                    {activeKit.name}
                  </Link>
                  <div className="mt-1 flex items-baseline gap-2">
                    <span className="font-serif text-base font-semibold text-espresso">
                      {formatINR(activePrice)}
                    </span>
                    {compareAtPrice > activePrice && (
                      <span className="text-xs text-charcoal line-through">
                        {formatINR(compareAtPrice)}
                      </span>
                    )}
                  </div>
                </div>
                <Link
                  href={`/products/${activeKit.slug}`}
                  className="shrink-0 rounded-full bg-espresso px-5 py-2.5 text-xs font-semibold text-linen transition-colors hover:bg-clay"
                >
                  View Kit
                </Link>
              </div>

              {slides.length > 1 && (
                <div className="mt-3 flex gap-1.5 border-t border-sand/60 pt-3" role="tablist" aria-label="Select featured kit">
                  {slides.map((kit, idx) => (
                    <button
                      key={kit.slug}
                      type="button"
                      role="tab"
                      aria-selected={idx === activeIndex}
                      onClick={() => setActiveIndex(idx)}
                      className={`h-1.5 flex-1 rounded-full transition-colors ${
                        idx === activeIndex ? "bg-clay" : "bg-sand hover:bg-espresso/30"
                      }`}
                      aria-label={`Show ${kit.name}`}
                    />
                  ))}
                </div>
              )}
            </div>
          ) : (
            <div className="mt-4 rounded-2xl border border-sand bg-white/95 p-4 shadow-card backdrop-blur-md sm:absolute sm:-bottom-5 sm:-left-6 sm:mt-0 sm:max-w-xs">
              <p className="text-xs font-medium uppercase tracking-[0.15em] text-clay">
                Inside the kit
              </p>
              <p className="mt-1 font-serif text-lg font-semibold text-espresso">
                Materials & instructions
              </p>
              <p className="text-xs text-charcoal">Check each kit for the complete list</p>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
