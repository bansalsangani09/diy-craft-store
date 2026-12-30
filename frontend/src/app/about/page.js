import Link from "next/link";
import { fetchCmsGroup } from "@/features/products/catalogApi";

export const metadata = {
  title: "About Us | Hunarloom",
  description: "Learn about Hunarloom's story, mission, vision, values, and journey.",
};

export default async function AboutPage() {
  const about = (await fetchCmsGroup("about")) || {};
  const hasAnyStructured =
    about.story ||
    about.mission ||
    about.vision ||
    (about.values?.length > 0) ||
    (about.team?.length > 0) ||
    (about.milestones?.length > 0) ||
    (about.achievements?.length > 0) ||
    (about.futureObjectives?.length > 0);

  return (
    <main className="mx-auto max-w-6xl space-y-14 px-4 py-14 sm:px-6 lg:px-8">
      <header className="max-w-3xl border-b border-sand pb-10">
        <p className="text-xs font-semibold uppercase tracking-[0.2em] text-clay">About Hunarloom</p>
        <h1 className="mt-2 font-serif text-4xl font-semibold tracking-tight text-espresso sm:text-5xl">
          Crafted for unhurried, hands-on creativity.
        </h1>
        <p className="mt-4 whitespace-pre-line text-base leading-relaxed text-charcoal">
          {about.story ||
            "Hunarloom curates adult DIY craft and hobby kits across pottery, rug tufting, macramé, candle-making, and paint-by-numbers. Detailed company background, team profiles, and milestones can be published directly from the Admin Content Management panel."}
        </p>
      </header>

      {(about.mission || about.vision) && (
        <section className="grid gap-6 md:grid-cols-2">
          {about.mission && (
            <div className="rounded-3xl border border-sand bg-white p-7 shadow-card">
              <p className="text-xs font-semibold uppercase tracking-[0.18em] text-clay">Our Mission</p>
              <p className="mt-3 whitespace-pre-line text-sm leading-relaxed text-charcoal">{about.mission}</p>
            </div>
          )}
          {about.vision && (
            <div className="rounded-3xl border border-sand bg-white p-7 shadow-card">
              <p className="text-xs font-semibold uppercase tracking-[0.18em] text-sage-dark">Our Vision</p>
              <p className="mt-3 whitespace-pre-line text-sm leading-relaxed text-charcoal">{about.vision}</p>
            </div>
          )}
        </section>
      )}

      {about.values?.length > 0 && (
        <section>
          <h2 className="font-serif text-2xl font-semibold text-espresso sm:text-3xl">Our Values</h2>
          <div className="mt-6 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {about.values.map((val, i) => (
              <div key={i} className="rounded-3xl border border-sand bg-white p-6 shadow-card">
                <h3 className="font-serif text-lg font-semibold text-espresso">{val.title || val}</h3>
                {val.description && <p className="mt-2 text-sm text-charcoal">{val.description}</p>}
              </div>
            ))}
          </div>
        </section>
      )}

      {about.team?.length > 0 && (
        <section>
          <h2 className="font-serif text-2xl font-semibold text-espresso sm:text-3xl">Our Team</h2>
          <div className="mt-6 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {about.team.map((member, i) => (
              <article key={i} className="rounded-3xl border border-sand bg-white p-6 shadow-card">
                {member.photoUrl && (
                  <img
                    src={member.photoUrl}
                    alt={member.name}
                    className="mb-4 h-48 w-full rounded-2xl object-cover"
                  />
                )}
                <h3 className="font-serif text-lg font-semibold text-espresso">{member.name}</h3>
                {member.role && <p className="text-xs font-semibold uppercase tracking-wider text-clay">{member.role}</p>}
                {member.bio && <p className="mt-2 text-sm text-charcoal">{member.bio}</p>}
              </article>
            ))}
          </div>
        </section>
      )}

      {about.milestones?.length > 0 && (
        <section>
          <h2 className="font-serif text-2xl font-semibold text-espresso sm:text-3xl">Journey & Milestones</h2>
          <ol className="mt-6 space-y-4 border-l-2 border-sand pl-6">
            {about.milestones.map((m, i) => (
              <li key={i} className="rounded-2xl border border-sand bg-white p-5 shadow-sm">
                <span className="text-xs font-semibold uppercase tracking-wider text-clay">{m.year}</span>
                <h3 className="mt-1 font-serif text-lg font-semibold text-espresso">{m.title}</h3>
                {m.description && <p className="mt-1 text-sm text-charcoal">{m.description}</p>}
              </li>
            ))}
          </ol>
        </section>
      )}

      {(about.achievements?.length > 0 || about.futureObjectives?.length > 0) && (
        <section className="grid gap-6 md:grid-cols-2">
          {about.achievements?.length > 0 && (
            <div className="rounded-3xl border border-sand bg-white p-7 shadow-card">
              <h2 className="font-serif text-xl font-semibold text-espresso">Achievements</h2>
              <ul className="mt-4 list-disc space-y-2 pl-5 text-sm text-charcoal">
                {about.achievements.map((a, i) => (
                  <li key={i}>{typeof a === "string" ? a : a.title}</li>
                ))}
              </ul>
            </div>
          )}
          {about.futureObjectives?.length > 0 && (
            <div className="rounded-3xl border border-sand bg-white p-7 shadow-card">
              <h2 className="font-serif text-xl font-semibold text-espresso">Looking Ahead</h2>
              <ul className="mt-4 list-disc space-y-2 pl-5 text-sm text-charcoal">
                {about.futureObjectives.map((o, i) => (
                  <li key={i}>{typeof o === "string" ? o : o.title}</li>
                ))}
              </ul>
            </div>
          )}
        </section>
      )}

      {!hasAnyStructured && (
        <div className="rounded-3xl border border-dashed border-sand bg-oat/40 p-8 text-center">
          <p className="text-sm text-charcoal">
            Detailed team profiles, milestones, and company values have not been published yet.
          </p>
        </div>
      )}

      <div className="flex flex-wrap gap-3">
        <Link href="/shop" className="rounded-full bg-espresso px-6 py-3 text-sm font-semibold text-linen hover:bg-clay">
          Explore Craft Kits
        </Link>
        <Link href="/contact" className="rounded-full border border-sand bg-white px-6 py-3 text-sm font-semibold text-espresso hover:bg-oat">
          Contact Us
        </Link>
      </div>
    </main>
  );
}
