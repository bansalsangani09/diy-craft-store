import { fetchTestimonials } from "@/features/products/catalogApi";

export const metadata = {
  title: "Testimonials & Reviews | Hunarloom",
  description: "Read approved feedback and maker stories from Hunarloom customers.",
};

export default async function TestimonialsPage() {
  const testimonials = await fetchTestimonials(false);

  return (
    <main className="mx-auto max-w-6xl px-4 py-14 sm:px-6 lg:px-8">
      <header className="border-b border-sand pb-8">
        <p className="text-xs font-semibold uppercase tracking-[0.2em] text-clay">
          Testimonials & Stories
        </p>
        <h1 className="mt-2 font-serif text-4xl font-semibold text-espresso">
          Community Feedback
        </h1>
        <p className="mt-2 max-w-2xl text-sm text-charcoal sm:text-base">
          Approved testimonials and authorized maker stories moderated by the Hunarloom team.
        </p>
      </header>

      {testimonials.length === 0 ? (
        <div className="mt-12 rounded-3xl border border-sand bg-white px-6 py-16 text-center shadow-card">
          <h2 className="font-serif text-2xl font-semibold text-espresso">
            No approved testimonials yet
          </h2>
          <p className="mt-2 text-sm text-charcoal">
            Only verified, admin-approved feedback is published here.
          </p>
        </div>
      ) : (
        <div className="mt-10 grid gap-6 md:grid-cols-2 lg:grid-cols-3">
          {testimonials.map((item) => (
            <article key={item._id} className="flex flex-col rounded-3xl border border-sand bg-white p-6 shadow-card">
              <div className="text-sm text-clay" aria-label={`${item.rating} out of 5 stars`}>
                {"★".repeat(item.rating || 5)}
                {"☆".repeat(Math.max(0, 5 - (item.rating || 5)))}
              </div>
              <blockquote className="mt-3 text-sm leading-relaxed text-espresso">
                “{item.quote}”
              </blockquote>
              {item.story && <p className="mt-3 text-xs leading-relaxed text-charcoal">{item.story}</p>}
              <div className="mt-auto flex items-center gap-3 pt-5">
                {item.isAuthorized && item.avatarUrl && (
                  <img
                    src={item.avatarUrl}
                    alt={item.customerName}
                    className="h-10 w-10 rounded-full object-cover"
                  />
                )}
                <div>
                  <p className="text-sm font-semibold text-espresso">{item.customerName}</p>
                  {item.roleOrCity && <p className="text-xs text-charcoal">{item.roleOrCity}</p>}
                </div>
              </div>
            </article>
          ))}
        </div>
      )}
    </main>
  );
}
