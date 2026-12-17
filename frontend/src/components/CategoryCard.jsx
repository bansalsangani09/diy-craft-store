import Link from "next/link";

export default function CategoryCard({ category, className = "" }) {
  return (
    <Link
      href={`/shop?category=${category.id}`}
      className={`group relative flex flex-col overflow-hidden rounded-3xl border border-sand bg-white shadow-card transition-all duration-300 hover:-translate-y-1 hover:shadow-elevated ${className}`}
    >
      <div className="relative aspect-[16/10] w-full overflow-hidden bg-oat">
        <img
          src={category.image}
          alt={category.name}
          className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-espresso/35 via-transparent to-transparent" />
        <span
          className={`absolute left-4 top-4 rounded-full px-3 py-1 text-xs font-medium backdrop-blur-sm ${category.accent}`}
        >
          {category.kitCount} kits
        </span>
      </div>

      <div className="flex flex-1 flex-col justify-between p-6">
        <div>
          <p className="text-xs font-medium uppercase tracking-[0.14em] text-charcoal">
            {category.tagline}
          </p>
          <h3 className="mt-1.5 font-serif text-2xl font-semibold text-espresso">
            {category.name}
          </h3>
          <p className="mt-2 text-sm leading-relaxed text-charcoal">{category.description}</p>
        </div>

        <div className="mt-5 flex items-center justify-between border-t border-sand/70 pt-4 text-sm">
          <span className="font-medium text-espresso">From {new Intl.NumberFormat("en-IN",{style:"currency",currency:"INR"}).format(category.startingPrice/100)}</span>
          <span className="inline-flex items-center gap-1.5 font-medium text-clay transition-transform duration-200 group-hover:translate-x-1">
            Explore
            <svg
              viewBox="0 0 20 20"
              fill="currentColor"
              className="h-4 w-4"
              aria-hidden="true"
            >
              <path
                fillRule="evenodd"
                d="M3 10a.75.75 0 0 1 .75-.75h10.638L10.23 5.29a.75.75 0 1 1 1.04-1.08l5.5 5.25a.75.75 0 0 1 0 1.08l-5.5 5.25a.75.75 0 1 1-1.04-1.08l4.158-3.96H3.75A.75.75 0 0 1 3 10Z"
                clipRule="evenodd"
              />
            </svg>
          </span>
        </div>
      </div>
    </Link>
  );
}
