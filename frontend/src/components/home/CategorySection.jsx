import Link from "next/link";
import CategoryCard from "@/components/CategoryCard";
import { fetchCategories } from "@/features/products/catalogApi";

export default async function CategorySection() {
  const categories = await fetchCategories();

  return (
    <section id="categories" className="mx-auto max-w-7xl px-4 py-20 sm:px-6 lg:px-8">
      <div className="flex flex-col justify-between gap-6 md:flex-row md:items-end">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-clay">
            Curated Craft Disciplines
          </p>
          <h2 className="mt-2 font-serif text-3xl font-semibold tracking-tight text-espresso sm:text-4xl">
            Five tactile crafts, ready to unbox
          </h2>
          <p className="mt-3 max-w-2xl text-base text-charcoal">
            Every discipline pairs heirloom-quality raw materials with clear, unhurried guidance—so
            your first attempt looks intentional.
          </p>
        </div>

        <Link
          href="/shop"
          className="inline-flex shrink-0 items-center gap-2 self-start rounded-full border border-sand bg-white px-5 py-2.5 text-sm font-medium text-espresso transition-colors hover:bg-oat md:self-auto"
        >
          <span>View full catalog</span>
          <span aria-hidden="true">&rarr;</span>
        </Link>
      </div>

      <div className="mt-10 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-6">
        {categories.map((category, index) => (
          <CategoryCard
            key={category.id || category.slug}
            category={category}
            className={
              index < 2
                ? "lg:col-span-3"
                : index === 4
                  ? "sm:col-span-2 lg:col-span-2"
                  : "lg:col-span-2"
            }
          />
        ))}
      </div>
    </section>
  );
}
