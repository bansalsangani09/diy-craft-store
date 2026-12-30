import Link from "next/link";
import ProductCard from "@/components/ProductCard";
import { fetchProducts } from "@/features/products/catalogApi";

export default async function BestSellersAndNewArrivalsSection() {
  const [{ products: bestSellers }, { products: newArrivals }] = await Promise.all([
    fetchProducts({ bestSeller: "true", limit: 4 }),
    fetchProducts({ newArrival: "true", limit: 4 }),
  ]);

  return (
    <section id="collections" className="mx-auto max-w-7xl space-y-20 px-4 py-20 sm:px-6 lg:px-8">
      <div>
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-clay">
              Customer Favorites
            </p>
            <h2 className="mt-2 font-serif text-3xl font-semibold tracking-tight text-espresso sm:text-4xl">
              Best Sellers
            </h2>
            <p className="mt-2 max-w-xl text-sm text-charcoal sm:text-base">
              Our most popular DIY kits across pottery, tufting, macramé, candle-making, and painting.
            </p>
          </div>

          <Link
            href="/shop?sort=best-sellers"
            className="inline-flex items-center gap-2 self-start rounded-full border border-sand bg-white px-5 py-2.5 text-sm font-medium text-espresso transition-colors hover:bg-oat sm:self-auto"
          >
            <span>Shop Best Sellers</span>
            <span aria-hidden="true">&rarr;</span>
          </Link>
        </div>

        <div className="mt-8 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {bestSellers.map((kit) => (
            <ProductCard key={kit.slug} kit={kit} />
          ))}
        </div>
      </div>

      <div className="border-t border-sand pt-16">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-sage">
              Fresh From The Studio
            </p>
            <h2 className="mt-2 font-serif text-3xl font-semibold tracking-tight text-espresso sm:text-4xl">
              New Arrivals
            </h2>
            <p className="mt-2 max-w-xl text-sm text-charcoal sm:text-base">
              Seasonal clay palettes, botanical fragrances, and newly released linen canvases.
            </p>
          </div>

          <Link
            href="/shop?sort=newest"
            className="inline-flex items-center gap-2 self-start rounded-full border border-sand bg-white px-5 py-2.5 text-sm font-medium text-espresso transition-colors hover:bg-oat sm:self-auto"
          >
            <span>View New Arrivals</span>
            <span aria-hidden="true">&rarr;</span>
          </Link>
        </div>

        <div className="mt-8 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {newArrivals.map((kit) => (
            <ProductCard key={kit.slug} kit={kit} />
          ))}
        </div>
      </div>
    </section>
  );
}
