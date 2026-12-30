"use client";

import { useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import ProductCard from "@/components/ProductCard";
import { fetchCategories, fetchProducts } from "@/features/products/catalogApi";

const SORT_OPTIONS = [
  { id: "featured", label: "Featured" },
  { id: "best-sellers", label: "Best Sellers" },
  { id: "newest", label: "Newest Arrivals" },
  { id: "price-asc", label: "Price: Low to High" },
  { id: "price-desc", label: "Price: High to Low" },
  { id: "rating", label: "Top Rated" },
];

const SKILL_OPTIONS = [
  { id: "all", label: "All Skill Levels" },
  { id: "beginner", label: "Beginner" },
  { id: "intermediate", label: "Intermediate" },
  { id: "advanced", label: "Advanced" },
];

const BUDGET_OPTIONS = [
  { id: "all", label: "Any Budget", minPrice: "", maxPrice: "" },
  { id: "under-999", label: "Under ₹999", minPrice: "", maxPrice: "99900" },
  { id: "1000-1999", label: "₹1,000 – ₹1,999", minPrice: "100000", maxPrice: "199900" },
  { id: "2000-3499", label: "₹2,000 – ₹3,499", minPrice: "200000", maxPrice: "349900" },
];

const PAGE_LIMIT = 8;

export default function ShopCatalog() {
  const router = useRouter();
  const searchParams = useSearchParams();

  const urlCategory = searchParams.get("category") || "all";
  const urlSearch = searchParams.get("search") || "";
  const urlSort = searchParams.get("sort") || "featured";
  const urlSkill = searchParams.get("skill") || searchParams.get("skillLevel") || "all";
  const urlMinPrice = searchParams.get("minPrice") || "";
  const urlMaxPrice = searchParams.get("maxPrice") || "";
  const urlType = searchParams.get("type") || "all";
  const urlPage = Math.max(1, Number.parseInt(searchParams.get("page") || "1", 10) || 1);

  const [searchInput, setSearchInput] = useState(urlSearch);
  const [categories, setCategories] = useState([]);
  const [kits, setKits] = useState([]);
  const [pagination, setPagination] = useState({
    page: 1,
    limit: PAGE_LIMIT,
    total: 0,
    totalPages: 1,
  });
  const [offline, setOffline] = useState(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setSearchInput(urlSearch);
  }, [urlSearch]);

  useEffect(() => {
    let active = true;
    fetchCategories().then((cats) => {
      if (active && cats.length > 0) setCategories(cats);
    });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    let active = true;
    setLoading(true);
    fetchProducts({
      category: urlCategory,
      search: urlSearch,
      skillLevel: urlSkill,
      minPrice: urlMinPrice,
      maxPrice: urlMaxPrice,
      type: urlType,
      sort: urlSort,
      page: urlPage,
      limit: PAGE_LIMIT,
    }).then((result) => {
      if (!active) return;
      setOffline(result.source === "offline");
      setKits(result.products);
      setPagination(result.pagination);
      setLoading(false);
    });
    return () => {
      active = false;
    };
  }, [urlCategory, urlSearch, urlSkill, urlMinPrice, urlMaxPrice, urlType, urlSort, urlPage]);

  if (offline && !loading) return <main className="p-16 text-center" role="alert">Catalog temporarily unavailable. <button className="underline" onClick={()=>location.reload()}>Try again</button></main>;

  function updateQuery(updates) {
    const params = new URLSearchParams(searchParams.toString());
    if (!("page" in updates)) {
      params.delete("page");
    }
    Object.entries(updates).forEach(([key, value]) => {
      if (!value || value === "all" || (key === "sort" && value === "featured") || (key === "page" && Number(value) <= 1)) {
        params.delete(key);
      } else {
        params.set(key, String(value));
      }
    });
    const qs = params.toString();
    router.replace(qs ? `/shop?${qs}` : "/shop", { scroll: false });
  }

  function handleSearchChange(event) {
    const next = event.target.value;
    setSearchInput(next);
    updateQuery({ search: next.trim() });
  }

  function resetAllFilters() {
    setSearchInput("");
    router.replace("/shop", { scroll: false });
  }

  const activeCategoryObj = categories.find((c) => (c.id || c.slug) === urlCategory);

  const hasActiveFilters =
    urlCategory !== "all" ||
    urlSearch.trim() !== "" ||
    urlSort !== "featured" ||
    urlSkill !== "all" ||
    urlMinPrice !== "" ||
    urlMaxPrice !== "" ||
    urlType !== "all";

  return (
    <main className="mx-auto max-w-7xl px-4 py-12 sm:px-6 sm:py-16 lg:px-8">
      <div className="border-b border-sand pb-10">
        <p className="text-xs font-semibold uppercase tracking-[0.2em] text-clay">
          {activeCategoryObj ? activeCategoryObj.tagline : "Small-Batch Craft Storefront"}
        </p>
        <div className="mt-2 flex flex-col justify-between gap-4 md:flex-row md:items-end">
          <div>
            <h1 className="font-serif text-4xl font-semibold tracking-tight text-espresso sm:text-5xl">
              {activeCategoryObj ? activeCategoryObj.name : "All DIY Craft Kits"}
            </h1>
            <p className="mt-3 max-w-2xl text-base text-charcoal">
              {activeCategoryObj
                ? activeCategoryObj.description
                : "Browse pottery, rug tufting, macramé, candle-making, and paint-by-numbers kits designed for screen-free creative evenings."}
            </p>
          </div>
          <p className="text-sm font-medium text-charcoal">
            Showing <span className="font-semibold text-espresso">{kits.length}</span> of{" "}
            <span className="font-semibold text-espresso">{pagination.total}</span>{" "}
            {pagination.total === 1 ? "kit" : "kits"}
          </p>
        </div>
      </div>

      <section aria-label="Catalog filters and search" className="mt-8 space-y-5">
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => updateQuery({ category: "all" })}
            className={`rounded-full px-4 py-2 text-xs font-semibold transition-all sm:text-sm ${
              urlCategory === "all"
                ? "bg-espresso text-linen shadow-sm"
                : "border border-sand bg-white text-charcoal hover:border-espresso/30 hover:text-espresso"
            }`}
          >
            All Categories
          </button>
          {categories.map((category) => {
            const catId = category.id || category.slug;
            const selected = urlCategory === catId;
            return (
              <button
                key={catId}
                type="button"
                onClick={() => updateQuery({ category: catId })}
                className={`rounded-full px-4 py-2 text-xs font-semibold transition-all sm:text-sm ${
                  selected
                    ? "bg-espresso text-linen shadow-sm"
                    : "border border-sand bg-white text-charcoal hover:border-espresso/30 hover:text-espresso"
                }`}
              >
                {category.shortName}
              </button>
            );
          })}
        </div>

        <div className="grid grid-cols-1 gap-3 rounded-3xl border border-sand bg-white p-4 shadow-card sm:grid-cols-12">
          <div className="relative sm:col-span-6">
            <label htmlFor="shop-search" className="sr-only">
              Search kits
            </label>
            <svg
              viewBox="0 0 20 20"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.75"
              className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-charcoal"
              aria-hidden="true"
            >
              <circle cx="9" cy="9" r="6" />
              <path strokeLinecap="round" d="m13.5 13.5 3.5 3.5" />
            </svg>
            <input
              id="shop-search"
              type="search"
              value={searchInput}
              onChange={handleSearchChange}
              placeholder="Search by kit name, clay, soy, wool..."
              className="w-full rounded-full border border-sand bg-linen/60 py-2.5 pl-10 pr-4 text-sm text-espresso placeholder:text-charcoal/70 focus:border-clay focus:bg-white focus:outline-none"
            />
          </div>

          <div className="sm:col-span-3">
            <label htmlFor="skill-filter" className="sr-only">
              Filter by skill level
            </label>
            <select
              id="skill-filter"
              value={urlSkill}
              onChange={(e) => updateQuery({ skill: e.target.value })}
              className="w-full rounded-full border border-sand bg-linen/60 px-4 py-2.5 text-sm font-medium text-espresso focus:border-clay focus:bg-white focus:outline-none"
            >
              {SKILL_OPTIONS.map((option) => (
                <option key={option.id} value={option.id}>
                  {option.label}
                </option>
              ))}
            </select>
          </div>

          <div className="sm:col-span-3">
            <label htmlFor="sort-order" className="sr-only">
              Sort products
            </label>
            <select
              id="sort-order"
              value={urlSort}
              onChange={(e) => updateQuery({ sort: e.target.value })}
              className="w-full rounded-full border border-sand bg-linen/60 px-4 py-2.5 text-sm font-medium text-espresso focus:border-clay focus:bg-white focus:outline-none"
            >
              {SORT_OPTIONS.map((option) => (
                <option key={option.id} value={option.id}>
                  Sort: {option.label}
                </option>
              ))}
            </select>
          </div>
        </div>

          <div className="flex flex-wrap gap-2">
            {BUDGET_OPTIONS.map((opt) => {
              const selected = urlMinPrice === opt.minPrice && urlMaxPrice === opt.maxPrice && urlType !== "bundle";
              return (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => updateQuery({ minPrice: opt.minPrice, maxPrice: opt.maxPrice, type: "all" })}
                  className={`rounded-full px-3.5 py-1.5 text-xs font-medium transition-all ${
                    selected
                      ? "bg-clay text-white shadow-sm"
                      : "border border-sand bg-white text-charcoal hover:border-clay hover:text-espresso"
                  }`}
                >
                  {opt.label}
                </button>
              );
            })}
            <button
              type="button"
              onClick={() => updateQuery({ type: urlType === "bundle" ? "all" : "bundle" })}
              className={`rounded-full px-3.5 py-1.5 text-xs font-medium transition-all ${
                urlType === "bundle"
                  ? "bg-sage-dark text-white shadow-sm"
                  : "border border-sand bg-white text-charcoal hover:border-sage-dark hover:text-espresso"
              }`}
            >
              Gift Bundles
            </button>
          </div>

        {hasActiveFilters && (
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-charcoal">
            <span>
              Filters active
              {urlSearch ? ` · Search: "${urlSearch}"` : ""}
              {urlSkill !== "all" ? ` · Skill: ${urlSkill}` : ""}
            </span>
            <button
              type="button"
              onClick={resetAllFilters}
              className="font-semibold text-clay underline underline-offset-4 hover:text-clay-dark"
            >
              Reset all filters
            </button>
          </div>
        )}
      </section>

      {loading ? (
        <div className="mt-8 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {[0, 1, 2, 3].map((item) => (
            <div key={item} className="h-96 animate-pulse rounded-3xl bg-oat" />
          ))}
        </div>
      ) : kits.length > 0 ? (
        <>
          <div className="mt-8 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {kits.map((kit) => (
              <ProductCard key={kit.slug} kit={kit} />
            ))}
          </div>

          {pagination.totalPages > 1 && (
            <nav
              aria-label="Catalog pagination"
              className="mt-12 flex items-center justify-center gap-2"
            >
              <button
                type="button"
                disabled={pagination.page <= 1}
                onClick={() => updateQuery({ page: pagination.page - 1 })}
                className="rounded-full border border-sand bg-white px-4 py-2 text-xs font-semibold text-espresso transition-colors hover:bg-oat disabled:cursor-not-allowed disabled:opacity-45"
              >
                Previous
              </button>
              {Array.from({ length: pagination.totalPages }, (_, i) => i + 1).map((pageNum) => (
                <button
                  key={pageNum}
                  type="button"
                  onClick={() => updateQuery({ page: pageNum })}
                  aria-current={pagination.page === pageNum ? "page" : undefined}
                  className={`h-9 w-9 rounded-full text-xs font-semibold transition-colors ${
                    pagination.page === pageNum
                      ? "bg-espresso text-linen"
                      : "border border-sand bg-white text-charcoal hover:bg-oat"
                  }`}
                >
                  {pageNum}
                </button>
              ))}
              <button
                type="button"
                disabled={pagination.page >= pagination.totalPages}
                onClick={() => updateQuery({ page: pagination.page + 1 })}
                className="rounded-full border border-sand bg-white px-4 py-2 text-xs font-semibold text-espresso transition-colors hover:bg-oat disabled:cursor-not-allowed disabled:opacity-45"
              >
                Next
              </button>
            </nav>
          )}
        </>
      ) : (
        <div className="mt-12 rounded-3xl border border-sand bg-white px-6 py-16 text-center shadow-card">
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-clay">No matches</p>
          <h2 className="mt-2 font-serif text-2xl font-semibold text-espresso">
            No craft kits matched your current filters
          </h2>
          <p className="mx-auto mt-2 max-w-md text-sm text-charcoal">
            Try clearing your search term or switching back to all categories and skill levels.
          </p>
          <button
            type="button"
            onClick={resetAllFilters}
            className="mt-6 rounded-full bg-espresso px-6 py-3 text-sm font-semibold text-linen transition-colors hover:bg-clay"
          >
            View All Kits
          </button>
        </div>
      )}
    </main>
  );
}
