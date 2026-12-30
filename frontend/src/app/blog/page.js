"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { apiRequest } from "@/services/api";

export default function BlogPage() {
  const [data, setData] = useState({ items: [], categories: [], pagination: { page: 1, totalPages: 1 } });
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("all");
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    setLoading(true);
    const qs = new URLSearchParams({ page: String(page), limit: "9" });
    if (search.trim()) qs.set("search", search.trim());
    if (category !== "all") qs.set("category", category);
    apiRequest(`/cms/blogs?${qs.toString()}`)
      .then((res) => {
        if (active) setData(res.data || { items: [], categories: [], pagination: { page: 1, totalPages: 1 } });
      })
      .catch(() => {})
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [search, category, page]);

  return (
    <main className="mx-auto max-w-6xl px-4 py-14 sm:px-6 lg:px-8">
      <header className="border-b border-sand pb-8">
        <p className="text-xs font-semibold uppercase tracking-[0.2em] text-clay">Blog & Insights</p>
        <h1 className="mt-2 font-serif text-4xl font-semibold text-espresso">Craft Stories & Guides</h1>
        <p className="mt-2 max-w-2xl text-sm text-charcoal sm:text-base">
          Tips, studio announcements, and beginner guides published by the Hunarloom team.
        </p>

        <div className="mt-6 flex flex-wrap items-center gap-3">
          <input
            type="search"
            value={search}
            onChange={(e) => {
              setPage(1);
              setSearch(e.target.value);
            }}
            placeholder="Search articles..."
            className="w-full max-w-xs rounded-full border border-sand bg-white px-4 py-2 text-sm text-espresso focus:border-clay focus:outline-none"
          />
          <button
            type="button"
            onClick={() => {
              setPage(1);
              setCategory("all");
            }}
            className={`rounded-full px-4 py-2 text-xs font-semibold ${
              category === "all" ? "bg-espresso text-linen" : "border border-sand bg-white text-charcoal"
            }`}
          >
            All
          </button>
          {(data.categories || []).map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => {
                setPage(1);
                setCategory(cat);
              }}
              className={`rounded-full px-4 py-2 text-xs font-semibold ${
                category === cat ? "bg-espresso text-linen" : "border border-sand bg-white text-charcoal"
              }`}
            >
              {cat}
            </button>
          ))}
        </div>
      </header>

      {loading ? (
        <div className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {[1, 2, 3].map((n) => (
            <div key={n} className="h-72 animate-pulse rounded-3xl bg-oat" />
          ))}
        </div>
      ) : data.items.length === 0 ? (
        <div className="mt-12 rounded-3xl border border-sand bg-white px-6 py-16 text-center shadow-card">
          <h2 className="font-serif text-2xl font-semibold text-espresso">No articles published yet</h2>
          <p className="mt-2 text-sm text-charcoal">
            Check back soon for new DIY guides, announcements, and creative inspiration.
          </p>
        </div>
      ) : (
        <>
          <div className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {data.items.map((post) => (
              <article
                key={post._id}
                className="flex flex-col overflow-hidden rounded-3xl border border-sand bg-white shadow-card transition-all hover:-translate-y-1 hover:shadow-elevated"
              >
                <Link href={`/blog/${post.slug}`} className="block aspect-[16/10] overflow-hidden bg-oat">
                  <img
                    src={post.featuredImage?.url || "/images/hero-studio.jpg"}
                    alt={post.featuredImage?.alt || post.title}
                    className="h-full w-full object-cover"
                  />
                </Link>
                <div className="flex flex-1 flex-col p-5">
                  <div className="flex items-center justify-between text-xs text-charcoal">
                    <span className="font-semibold uppercase tracking-wider text-clay">{post.category}</span>
                    {post.publishedAt && (
                      <span>{new Date(post.publishedAt).toLocaleDateString("en-IN")}</span>
                    )}
                  </div>
                  <Link href={`/blog/${post.slug}`}>
                    <h2 className="mt-2 font-serif text-xl font-semibold text-espresso hover:text-clay">
                      {post.title}
                    </h2>
                  </Link>
                  {post.excerpt && <p className="mt-2 line-clamp-3 text-sm text-charcoal">{post.excerpt}</p>}
                  <div className="mt-auto pt-4 text-xs font-semibold text-espresso">
                    By {post.authorName || "Hunarloom Editorial"}
                  </div>
                </div>
              </article>
            ))}
          </div>

          {data.pagination.totalPages > 1 && (
            <div className="mt-10 flex items-center justify-center gap-3">
              <button
                type="button"
                disabled={page <= 1}
                onClick={() => setPage((p) => p - 1)}
                className="rounded-full border border-sand bg-white px-4 py-2 text-xs font-semibold disabled:opacity-40"
              >
                Previous
              </button>
              <span className="text-xs text-charcoal">
                Page {page} of {data.pagination.totalPages}
              </span>
              <button
                type="button"
                disabled={page >= data.pagination.totalPages}
                onClick={() => setPage((p) => p + 1)}
                className="rounded-full border border-sand bg-white px-4 py-2 text-xs font-semibold disabled:opacity-40"
              >
                Next
              </button>
            </div>
          )}
        </>
      )}
    </main>
  );
}
