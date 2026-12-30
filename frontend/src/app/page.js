import Link from "next/link";
import HeroSection from "@/components/home/HeroSection";
import CategorySection from "@/components/home/CategorySection";
import ShopDiscoverySection from "@/components/home/ShopDiscoverySection";
import FeaturedProductsSection from "@/components/home/FeaturedProductsSection";
import BestSellersAndNewArrivalsSection from "@/components/home/BestSellersAndNewArrivalsSection";
import PromoSections from "@/components/home/PromoSections";
import HomeFaqSection from "@/components/home/HomeFaqSection";
import { fetchProducts, fetchHome, fetchFaqs } from "@/features/products/catalogApi";

export const metadata = { alternates: { canonical: "/" } };

export default async function HomePage() {
  const [home, catalog, faqs] = await Promise.all([
    fetchHome(),
    fetchProducts({ featured: "true", limit: 12 }),
    fetchFaqs(),
  ]);
  const featuredKits = catalog.products;
  const latestBlogs = Array.isArray(home.latestBlogs) ? home.latestBlogs : [];
  const testimonials = Array.isArray(home.testimonials) ? home.testimonials : [];
  const companyIntro = home.companyIntro;

  return (
    <main>
      <HeroSection
        store={home.store}
        banner={home.banners?.[0]}
        announcement={home.announcement}
        featuredKits={featuredKits}
      />
      {catalog.source === "offline" && (
        <p role="alert" className="p-5 text-center">
          The catalog is temporarily unavailable. Please try again shortly.
        </p>
      )}
      {companyIntro?.heading && (
        <section className="mx-auto max-w-5xl px-4 pt-14 text-center sm:px-6 lg:px-8">
          <h2 className="font-serif text-3xl font-semibold text-espresso">{companyIntro.heading}</h2>
          {companyIntro.body && <p className="mx-auto mt-3 max-w-3xl text-base text-charcoal">{companyIntro.body}</p>}
          {(companyIntro.mission || companyIntro.vision) && (
            <div className="mt-6 grid gap-4 text-left sm:grid-cols-2">
              {companyIntro.mission && (
                <div className="rounded-2xl border border-sand bg-white p-5">
                  <p className="text-xs font-semibold uppercase tracking-wider text-clay">Mission</p>
                  <p className="mt-1.5 text-sm text-charcoal">{companyIntro.mission}</p>
                </div>
              )}
              {companyIntro.vision && (
                <div className="rounded-2xl border border-sand bg-white p-5">
                  <p className="text-xs font-semibold uppercase tracking-wider text-sage-dark">Vision</p>
                  <p className="mt-1.5 text-sm text-charcoal">{companyIntro.vision}</p>
                </div>
              )}
            </div>
          )}
        </section>
      )}
      <CategorySection />
      <ShopDiscoverySection />
      <FeaturedProductsSection initialKits={featuredKits} />
      <BestSellersAndNewArrivalsSection />
      <PromoSections />
      {latestBlogs.length > 0 && (
        <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.2em] text-clay">Blog & Insights</p>
              <h2 className="mt-1 font-serif text-3xl font-semibold text-espresso">Latest from our journal</h2>
            </div>
            <Link href="/blog" className="rounded-full border border-sand bg-white px-5 py-2 text-sm font-semibold text-espresso hover:bg-oat">
              View all articles →
            </Link>
          </div>
          <div className="mt-8 grid gap-6 md:grid-cols-3">
            {latestBlogs.map((post) => (
              <article key={post._id} className="overflow-hidden rounded-3xl border border-sand bg-white shadow-card">
                <Link href={`/blog/${post.slug}`} className="block aspect-[16/10] bg-oat">
                  <img src={post.featuredImage?.url || "/images/hero-studio.jpg"} alt={post.featuredImage?.alt || post.title} className="h-full w-full object-cover" />
                </Link>
                <div className="p-5">
                  <p className="text-xs font-semibold uppercase tracking-wider text-clay">{post.category}</p>
                  <Link href={`/blog/${post.slug}`}><h3 className="mt-1 font-serif text-lg font-semibold text-espresso hover:text-clay">{post.title}</h3></Link>
                  {post.excerpt && <p className="mt-2 line-clamp-2 text-sm text-charcoal">{post.excerpt}</p>}
                </div>
              </article>
            ))}
          </div>
        </section>
      )}
      {testimonials.length > 0 && (
        <section className="border-t border-sand bg-oat/45 py-16">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <div className="flex flex-wrap items-end justify-between gap-4">
              <div>
                <p className="text-xs font-semibold uppercase tracking-[0.2em] text-clay">Testimonials</p>
                <h2 className="mt-1 font-serif text-3xl font-semibold text-espresso">Approved maker stories</h2>
              </div>
              <Link href="/testimonials" className="rounded-full border border-sand bg-white px-5 py-2 text-sm font-semibold text-espresso hover:bg-oat">
                Read all →
              </Link>
            </div>
            <div className="mt-8 grid gap-6 md:grid-cols-3">
              {testimonials.map((t) => (
                <article key={t._id} className="rounded-3xl border border-sand bg-white p-6 shadow-card">
                  <div className="text-sm text-clay">{"★".repeat(t.rating || 5)}</div>
                  <blockquote className="mt-3 text-sm leading-relaxed text-espresso">“{t.quote}”</blockquote>
                  <p className="mt-4 text-sm font-semibold text-espresso">{t.customerName}</p>
                  {t.roleOrCity && <p className="text-xs text-charcoal">{t.roleOrCity}</p>}
                </article>
              ))}
            </div>
          </div>
        </section>
      )}
      <HomeFaqSection faqs={faqs} />
    </main>
  );
}
