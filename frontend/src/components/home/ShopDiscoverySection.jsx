import Link from "next/link";

const HOBBY_LINKS = [
  { label: "Pottery", href: "/shop?category=pottery" },
  { label: "Tufting", href: "/shop?category=tufting" },
  { label: "Macramé", href: "/shop?category=macrame" },
  { label: "Candle-Making", href: "/shop?category=candle-making" },
  { label: "Paint-by-Numbers", href: "/shop?category=paint-by-numbers" },
];

const DIFFICULTY_LINKS = [
  { label: "Beginner Friendly", sub: "No experience needed", href: "/shop?skill=beginner" },
  { label: "Intermediate", sub: "Relaxed weekend build", href: "/shop?skill=intermediate" },
  { label: "Advanced", sub: "Detailed studio project", href: "/shop?skill=advanced" },
];

const BUDGET_LINKS = [
  { label: "Under ₹999", href: "/shop?maxPrice=99900" },
  { label: "₹1,000 – ₹1,999", href: "/shop?minPrice=100000&maxPrice=199900" },
  { label: "₹2,000 – ₹3,499", href: "/shop?minPrice=200000&maxPrice=349900" },
  { label: "Gift Bundles", href: "/shop?type=bundle" },
];

export default function ShopDiscoverySection() {
  return (
    <section className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <div className="rounded-3xl border border-sand bg-white p-6 shadow-card">
          <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-clay">
            Shop by Hobby
          </p>
          <h3 className="mt-1.5 font-serif text-xl font-semibold text-espresso">
            Pick your medium
          </h3>
          <div className="mt-4 flex flex-wrap gap-2">
            {HOBBY_LINKS.map((item) => (
              <Link
                key={item.label}
                href={item.href}
                className="rounded-full border border-sand bg-linen px-3.5 py-2 text-xs font-medium text-espresso transition-colors hover:border-clay hover:bg-clay-soft hover:text-clay-dark"
              >
                {item.label}
              </Link>
            ))}
          </div>
        </div>

        <div className="rounded-3xl border border-sand bg-white p-6 shadow-card">
          <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-sage-dark">
            Shop by Difficulty
          </p>
          <h3 className="mt-1.5 font-serif text-xl font-semibold text-espresso">
            Match your comfort level
          </h3>
          <div className="mt-4 space-y-2">
            {DIFFICULTY_LINKS.map((item) => (
              <Link
                key={item.label}
                href={item.href}
                className="flex items-center justify-between rounded-2xl border border-sand/80 bg-linen px-4 py-2.5 text-sm transition-colors hover:border-espresso/30 hover:bg-oat"
              >
                <span className="font-semibold text-espresso">{item.label}</span>
                <span className="text-xs text-charcoal">{item.sub}</span>
              </Link>
            ))}
          </div>
        </div>

        <div className="rounded-3xl border border-sand bg-white p-6 shadow-card">
          <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-clay">
            Shop by Budget
          </p>
          <h3 className="mt-1.5 font-serif text-xl font-semibold text-espresso">
            Gifts & starter boxes
          </h3>
          <div className="mt-4 grid grid-cols-2 gap-2.5">
            {BUDGET_LINKS.map((item) => (
              <Link
                key={item.label}
                href={item.href}
                className="flex items-center justify-center rounded-2xl border border-sand bg-linen px-3 py-3 text-center text-xs font-semibold text-espresso transition-colors hover:border-clay hover:bg-espresso hover:text-linen"
              >
                {item.label}
              </Link>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
