import HeroSection from "@/components/home/HeroSection";
import CategorySection from "@/components/home/CategorySection";
import FeaturedProductsSection from "@/components/home/FeaturedProductsSection";
import BestSellersAndNewArrivalsSection from "@/components/home/BestSellersAndNewArrivalsSection";
import PromoSections from "@/components/home/PromoSections";
import { fetchProducts } from "@/features/products/catalogApi";

export default async function HomePage() {
  const { products: featuredKits } = await fetchProducts({ featured: "true", limit: 12 });

  return (
    <main>
      <HeroSection />
      <CategorySection />
      <FeaturedProductsSection initialKits={featuredKits} />
      <BestSellersAndNewArrivalsSection />
      <PromoSections />
    </main>
  );
}
