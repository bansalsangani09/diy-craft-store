import Link from "next/link";

const STUDIO_STEPS = [
  {
    step: "01",
    title: "Unbox studio-grade materials",
    description:
      "Every tool, clay block, wool cone, and fragrance vial arrives pre-portioned in compostable packaging.",
  },
  {
    step: "02",
    title: "Follow calm, chaptered guidance",
    description:
      "Scan your box card to stream ad-free, step-by-step video workshops filmed by working craft artists.",
  },
  {
    step: "03",
    title: "Display a piece built to last",
    description:
      "Create stoneware mugs, woven tapestries, and hand-poured candles you are genuinely proud to keep or gift.",
  },
];

export default function PromoSections() {
  return (
    <>
      <section className="mx-auto max-w-7xl px-4 pb-16 sm:px-6 lg:px-8">
        <div className="relative overflow-hidden rounded-[2rem] bg-espresso text-linen shadow-elevated">
          <div className="grid items-center gap-8 lg:grid-cols-12">
            <div className="p-8 sm:p-12 lg:col-span-7 lg:p-14">
              <span className="inline-block rounded-full bg-clay/25 px-3.5 py-1 text-xs font-semibold uppercase tracking-[0.18em] text-clay-soft">
                Limited Seasonal Offer
              </span>
              <h2 className="mt-4 font-serif text-3xl font-semibold leading-tight sm:text-4xl">
                The Slow Weekend Bundle: Save 15% on any 2+ craft kits
              </h2>
              <p className="mt-4 max-w-xl text-sm leading-relaxed text-linen/80 sm:text-base">
                Host a screen-free creative night with friends or stock up on thoughtful gifts.
                Mix pottery, soy candle-making, macramé, and paint-by-numbers with complimentary
                US shipping over $75.
              </p>
              <div className="mt-7 flex flex-wrap gap-3">
                <Link
                  href="/shop"
                  className="inline-flex items-center gap-2 rounded-full bg-clay px-6 py-3 text-sm font-semibold text-white transition-colors hover:bg-clay-dark"
                >
                  <span>Build Your Bundle</span>
                  <span aria-hidden="true">&rarr;</span>
                </Link>
                <Link
                  href="/shop?category=pottery"
                  className="inline-flex items-center rounded-full border border-linen/25 px-6 py-3 text-sm font-medium text-linen transition-colors hover:bg-white/10"
                >
                  Explore Pottery Kits
                </Link>
              </div>
            </div>

            <div className="relative h-64 w-full lg:col-span-5 lg:h-full lg:min-h-[340px]">
              <img
                src="/images/hero-studio.jpg"
                alt="Curated adult DIY craft kits bundled on a wooden studio table"
                className="h-full w-full object-cover"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-espresso/50 via-transparent to-transparent lg:bg-gradient-to-r lg:from-espresso lg:via-espresso/20 lg:to-transparent" />
            </div>
          </div>
        </div>
      </section>

      <section className="border-t border-sand bg-oat/60 py-20">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="mx-auto max-w-2xl text-center">
            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-clay">
              The Studio Ritual
            </p>
            <h2 className="mt-2 font-serif text-3xl font-semibold tracking-tight text-espresso sm:text-4xl">
              Thoughtfully designed from first knot to final glaze
            </h2>
          </div>

          <div className="mt-12 grid grid-cols-1 gap-6 md:grid-cols-3">
            {STUDIO_STEPS.map((item) => (
              <div
                key={item.step}
                className="rounded-3xl border border-sand bg-white p-7 shadow-card"
              >
                <span className="inline-flex h-10 w-10 items-center justify-center rounded-full bg-clay-soft font-serif text-sm font-semibold text-clay-dark">
                  {item.step}
                </span>
                <h3 className="mt-5 font-serif text-xl font-semibold text-espresso">
                  {item.title}
                </h3>
                <p className="mt-2.5 text-sm leading-relaxed text-charcoal">
                  {item.description}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>
    </>
  );
}
