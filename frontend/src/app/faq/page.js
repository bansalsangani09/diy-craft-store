"use client";

import { useEffect, useState } from "react";
import { apiRequest } from "@/services/api";

export default function FaqPage() {
  const [faqs, setFaqs] = useState([]);
  const [search, setSearch] = useState("");
  const [group, setGroup] = useState("all");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    apiRequest("/cms/faqs")
      .then((res) => setFaqs(Array.isArray(res.data) ? res.data : []))
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  const groups = ["all", ...Array.from(new Set(faqs.map((f) => f.group).filter(Boolean)))];
  const filtered = faqs.filter((f) => {
    if (group !== "all" && f.group !== group) return false;
    if (!search.trim()) return true;
    const q = search.trim().toLowerCase();
    return (
      String(f.question || "").toLowerCase().includes(q) ||
      String(f.answer || "").toLowerCase().includes(q)
    );
  });

  return (
    <main className="mx-auto max-w-4xl px-4 py-14 sm:px-6 lg:px-8">
      <header className="border-b border-sand pb-8">
        <p className="text-xs font-semibold uppercase tracking-[0.2em] text-clay">Support Center</p>
        <h1 className="mt-2 font-serif text-4xl font-semibold text-espresso">
          Frequently Asked Questions
        </h1>
        <div className="mt-6 flex flex-wrap items-center gap-3">
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search questions..."
            className="w-full max-w-sm rounded-full border border-sand bg-white px-4 py-2 text-sm text-espresso focus:border-clay focus:outline-none"
          />
          {groups.map((g) => (
            <button
              key={g}
              type="button"
              onClick={() => setGroup(g)}
              className={`rounded-full px-4 py-2 text-xs font-semibold capitalize ${
                group === g ? "bg-espresso text-linen" : "border border-sand bg-white text-charcoal"
              }`}
            >
              {g}
            </button>
          ))}
        </div>
      </header>

      {loading ? (
        <div className="mt-8 h-48 animate-pulse rounded-3xl bg-oat" />
      ) : filtered.length === 0 ? (
        <p className="mt-10 rounded-3xl border border-sand bg-white p-10 text-center text-sm text-charcoal">
          No matching questions found.
        </p>
      ) : (
        <div className="mt-8 space-y-3">
          {filtered.map((faq) => (
            <details key={faq._id} className="group rounded-2xl border border-sand bg-white p-5 shadow-sm">
              <summary className="flex cursor-pointer list-none items-center justify-between gap-4 font-semibold text-espresso">
                <span>{faq.question}</span>
                <span className="text-clay transition-transform group-open:rotate-45">+</span>
              </summary>
              <p className="mt-3 text-sm leading-relaxed text-charcoal">{faq.answer}</p>
            </details>
          ))}
        </div>
      )}
    </main>
  );
}
