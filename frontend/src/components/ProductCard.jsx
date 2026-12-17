import Link from "next/link";
import SaveKit from "./SaveKit";

const SKILL_BADGES = {
  beginner: "bg-sage-soft text-sage-dark",
  intermediate: "bg-clay-soft text-clay-dark",
  advanced: "bg-oat text-espresso",
};

export default function ProductCard({ kit }) {
  const skillStyle = SKILL_BADGES[kit.skillLevel] || SKILL_BADGES.beginner;

  return (
    <article className="group flex flex-col overflow-hidden rounded-3xl border border-sand bg-white shadow-card transition-all duration-300 hover:-translate-y-1 hover:shadow-elevated">
      <Link href={`/products/${kit.slug}`} className="relative block aspect-[4/3] overflow-hidden bg-oat">
        <img
          src={kit.images[0]}
          alt={kit.name}
          className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
        />
        {kit.badge && (
          <span className="absolute left-3.5 top-3.5 rounded-full bg-espresso/90 px-3 py-1 text-[11px] font-medium tracking-wide text-linen backdrop-blur-sm">
            {kit.badge}
          </span>
        )}
        <span
          className={`absolute bottom-3.5 left-3.5 rounded-full px-2.5 py-1 text-[11px] font-medium capitalize ${skillStyle}`}
        >
          {kit.skillLevel}
        </span>
      </Link>

      <div className="flex flex-1 flex-col justify-between p-5">
        <div>
          <div className="flex items-center justify-between gap-2 text-xs text-charcoal">
            <span className="font-medium uppercase tracking-[0.14em] text-clay">
              {kit.categoryLabel}
            </span>
            <span>{kit.estimatedDuration}</span>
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
          <div className="flex items-center gap-1.5 text-xs text-charcoal">
            <span className="text-clay" aria-hidden="true">
              ★
            </span>
            <span className="font-semibold text-espresso">{kit.rating.toFixed(1)}</span>
            <span>({kit.reviewCount} reviews)</span>
            <span className="text-sand">•</span>
            <span>{kit.kitContents.length} supplies inside</span>
          </div>

          <div className="mt-4 flex items-center justify-between border-t border-sand/70 pt-4">
            <div>
              <span className="font-serif text-xl font-semibold text-espresso">₹{(((kit.activePrice ?? kit.price) + (kit.variants?.find(v=>v.isActive!==false)?.priceDelta || 0))/100).toFixed(2)}</span>
              <span className="ml-1 text-xs text-charcoal">complete kit</span>
            </div>
            <Link
              href={`/products/${kit.slug}`}
              className="rounded-full bg-oat px-4 py-2 text-xs font-semibold text-espresso transition-colors hover:bg-espresso hover:text-linen"
            >
              View Kit
            </Link>
          </div>
        </div>
      </div>
      <SaveKit kit={kit}/>
    </article>
  );
}
