import HeroSection from "@/components/home/HeroSection";
import CategorySection from "@/components/home/CategorySection";
import FeaturedProductsSection from "@/components/home/FeaturedProductsSection";
import BestSellersAndNewArrivalsSection from "@/components/home/BestSellersAndNewArrivalsSection";
import PromoSections from "@/components/home/PromoSections";
import { fetchProducts, fetchHome } from "@/features/products/catalogApi";

export default async function HomePage() {
  const [home, catalog] = await Promise.all([fetchHome(), fetchProducts({ featured:"true", limit:12 })]);
  const featuredKits = catalog.products;

  return (
    <main>
      <HeroSection store={home.store} banner={home.banners?.[0]} announcement={home.announcement} />
      {catalog.source === "offline" && <p role="alert" className="p-5 text-center">The catalog is temporarily unavailable. Please try again shortly.</p>}
      <CategorySection />
      <FeaturedProductsSection initialKits={featuredKits} />
      <BestSellersAndNewArrivalsSection />
      <PromoSections />
    </main>
  );
}
