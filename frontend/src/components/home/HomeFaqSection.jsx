import Link from "next/link";

const STORE_BENEFITS = [
  {
    title: "Complete starter kits",
    detail: "Materials and step-by-step instructions are listed transparently on every kit page.",
  },
  {
    title: "Verified online payments",
    detail: "Checkout uses Razorpay order verification before any order is marked confirmed.",
  },
  {
    title: "Pan-India shipping",
    detail: "Calculated shipping rates and estimated delivery timelines shown before you pay.",
  },
  {
    title: "Direct support",
    detail: "Questions about kits or orders? Reach our team anytime via the Contact page.",
  },
];

export default function HomeFaqSection({ faqs = [] }) {
  return (
    <section className="mx-auto max-w-7xl px-4 py-20 sm:px-6 lg:px-8">
      <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
        {STORE_BENEFITS.map((item) => (
          <div key={item.title} className="rounded-3xl border border-sand bg-white p-6 shadow-card">
            <h3 className="font-serif text-lg font-semibold text-espresso">{item.title}</h3>
            <p className="mt-2 text-sm leading-relaxed text-charcoal">{item.detail}</p>
          </div>
        ))}
      </div>

      {faqs.length > 0 && (
        <div className="mt-16 grid grid-cols-1 gap-10 lg:grid-cols-12">
          <div className="lg:col-span-4">
            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-clay">
              Helpful Answers
            </p>
            <h2 className="mt-2 font-serif text-3xl font-semibold tracking-tight text-espresso">
              Frequently asked questions
            </h2>
            <p className="mt-3 text-sm leading-relaxed text-charcoal">
              Clear answers about shipping, kit contents, difficulty levels, and returns.
            </p>
            <Link
              href="/faq"
              className="mt-5 inline-flex items-center gap-2 rounded-full border border-sand bg-white px-5 py-2.5 text-sm font-semibold text-espresso transition-colors hover:bg-oat"
            >
              View all FAQs →
            </Link>
          </div>

          <div className="space-y-3 lg:col-span-8">
            {faqs.slice(0, 5).map((faq) => (
              <details
                key={faq._id || faq.question}
                className="group rounded-2xl border border-sand bg-white p-5 shadow-sm"
              >
                <summary className="flex cursor-pointer list-none items-center justify-between gap-4 font-semibold text-espresso">
                  <span>{faq.question}</span>
                  <span className="text-clay transition-transform group-open:rotate-45">+</span>
                </summary>
                <p className="mt-3 text-sm leading-relaxed text-charcoal">{faq.answer}</p>
              </details>
            ))}
          </div>
        </div>
      )}
    </section>
  );
}
