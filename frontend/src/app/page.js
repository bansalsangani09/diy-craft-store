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
      <CategorySection />
      <ShopDiscoverySection />
      <FeaturedProductsSection initialKits={featuredKits} />
      <BestSellersAndNewArrivalsSection />
      <PromoSections />
      <HomeFaqSection faqs={faqs} />
    </main>
  );
}
