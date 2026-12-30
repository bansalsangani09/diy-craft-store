import { fetchPartners } from "@/features/products/catalogApi";

export const metadata = {
  title: "Clients & Partners | Hunarloom",
  description: "Explore Hunarloom clients, collaborators, and strategic partners.",
};

const LABELS = {
  client: "Client",
  partner: "Partner",
  alliance: "Strategic Alliance",
  collaboration: "Collaboration",
};

export default async function PartnersPage() {
  const partners = await fetchPartners();

  return (
    <main className="mx-auto max-w-6xl px-4 py-14 sm:px-6 lg:px-8">
      <header className="border-b border-sand pb-8">
        <p className="text-xs font-semibold uppercase tracking-[0.2em] text-clay">
          Clients & Partners
        </p>
        <h1 className="mt-2 font-serif text-4xl font-semibold text-espresso">
          Collaborators & Alliances
        </h1>
        <p className="mt-2 max-w-2xl text-sm text-charcoal sm:text-base">
          Verified organizations, studio collaborators, and corporate gifting partners published by
          Hunarloom.
        </p>
      </header>

      {partners.length === 0 ? (
        <div className="mt-12 rounded-3xl border border-sand bg-white px-6 py-16 text-center shadow-card">
          <h2 className="font-serif text-2xl font-semibold text-espresso">
            Partner profiles coming soon
          </h2>
          <p className="mt-2 text-sm text-charcoal">
            Interested in corporate workshops or creative collaborations? Reach out through our
            Contact page.
          </p>
        </div>
      ) : (
        <div className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {partners.map((p) => (
            <article key={p._id} className="flex flex-col rounded-3xl border border-sand bg-white p-6 shadow-card">
              <div className="flex items-center justify-between gap-2">
                <span className="rounded-full bg-oat px-3 py-1 text-[11px] font-semibold uppercase tracking-wider text-clay-dark">
                  {LABELS[p.category] || p.category}
                </span>
              </div>
              {p.logoUrl && (
                <img
                  src={p.logoUrl}
                  alt={p.name}
                  className="mt-4 h-16 w-auto max-w-[180px] object-contain"
                />
              )}
              <h2 className="mt-4 font-serif text-xl font-semibold text-espresso">{p.name}</h2>
              {p.description && <p className="mt-2 text-sm text-charcoal">{p.description}</p>}
              {p.websiteUrl && (
                <a
                  href={p.websiteUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="mt-auto pt-4 text-xs font-semibold text-clay hover:text-espresso"
                >
                  Visit Website →
                </a>
              )}
            </article>
          ))}
        </div>
      )}
    </main>
  );
}
