import Link from "next/link";

const CRAFT_PILLARS = [
  { label: "All materials included", detail: "Zero extra trips to the craft store" },
  { label: "Step-by-step video", detail: "Guided by working studio artists" },
  { label: "Plastic-free boxes", detail: "Compostable & gift-ready packaging" },
];

export default function HeroSection({banner, announcement, store}) {
  return (
    <section className="relative overflow-hidden border-b border-sand bg-gradient-to-b from-linen via-linen to-oat/60">
      <div className="mx-auto grid max-w-7xl items-center gap-12 px-4 py-14 sm:px-6 sm:py-20 lg:grid-cols-12 lg:gap-10 lg:px-8 lg:py-24">
        <div className="lg:col-span-7">
          <div className="inline-flex items-center gap-2 rounded-full border border-sand bg-white px-3.5 py-1.5 text-xs font-medium uppercase tracking-[0.18em] text-clay shadow-sm">
            <span className="h-1.5 w-1.5 rounded-full bg-clay" aria-hidden="true" />
            {announcement?.isActive ? announcement.text : store?.displayName || "Small-Batch Adult Craft Kits"}
          </div>

          <h1 className="mt-6 max-w-2xl font-serif text-4xl font-semibold leading-[1.08] tracking-tight text-espresso sm:text-5xl lg:text-6xl">
            {banner?.heading || "Make something tactile with your own two hands."}
          </h1>

          <p className="mt-6 max-w-xl text-base leading-relaxed text-charcoal sm:text-lg">
            {banner?.subheading || "Unwind with studio-grade materials and step-by-step guidance."}
          </p>

          <div className="mt-8 flex flex-wrap items-center gap-4">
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
              href="/#categories"
              className="inline-flex items-center rounded-full border border-sand bg-white px-7 py-3.5 text-sm font-semibold text-espresso transition-colors hover:border-espresso/30 hover:bg-oat"
            >
              Explore 5 Categories
            </Link>
          </div>

          <dl className="mt-10 grid grid-cols-1 gap-4 border-t border-sand pt-8 sm:grid-cols-3">
            {CRAFT_PILLARS.map((pillar) => (
              <div key={pillar.label}>
                <dt className="text-sm font-semibold text-espresso">{pillar.label}</dt>
                <dd className="mt-1 text-xs leading-relaxed text-charcoal">{pillar.detail}</dd>
              </div>
            ))}
          </dl>
        </div>

        <div className="relative lg:col-span-5">
          <div className="relative aspect-[4/5] overflow-hidden rounded-[2rem] border border-sand bg-oat shadow-elevated">
            <picture>
              {banner?.imageMobile?.url && <source media="(max-width: 640px)" srcSet={banner.imageMobile.url}/>}
              <img src={banner?.imageDesktop?.url || "/images/hero-studio.jpg"} alt={banner?.imageDesktop?.alt || "Craft studio"} className="h-full w-full object-cover"/>
            </picture>
            <div className="absolute inset-0 bg-gradient-to-t from-espresso/30 via-transparent to-transparent" />
          </div>

          <div className="mt-4 rounded-2xl border border-sand bg-white/95 p-4 shadow-card backdrop-blur-md sm:absolute sm:-bottom-5 sm:-left-6 sm:mt-0 sm:max-w-xs">
            <div className="flex items-center justify-between gap-4">
              <div>
                <p className="text-xs font-medium uppercase tracking-[0.15em] text-clay">
                  Inside the kit
                </p>
                <p className="mt-1 font-serif text-lg font-semibold text-espresso">
                  Materials & instructions
                </p>
                <p className="text-xs text-charcoal">Check each kit for the complete list</p>
              </div>
              <div className="flex -space-x-1.5" aria-hidden="true">
                <span className="h-6 w-6 rounded-full border-2 border-white bg-clay" />
                <span className="h-6 w-6 rounded-full border-2 border-white bg-sage" />
                <span className="h-6 w-6 rounded-full border-2 border-white bg-sand" />
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
