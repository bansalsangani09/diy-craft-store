import { notFound } from "next/navigation";
import ProductDetailView from "@/features/products/ProductDetailView";
import {
  fetchProductBySlug,
  fetchProductReviews,
  fetchRelatedProducts,
} from "@/features/products/catalogApi";
import { ALL_KITS } from "@/features/products/sampleKits";

export function generateStaticParams() {
  return ALL_KITS.map((kit) => ({ slug: kit.slug }));
}

export async function generateMetadata({ params }) {
  const { slug } = await params;
  const kit = await fetchProductBySlug(slug);

  if (!kit) {
    return {
      title: "Kit Not Found | Craft & Create",
    };
  }

  return {
    title: `${kit.name} | Craft & Create`,
    description: kit.description,
  };
}

export default async function ProductPage({ params }) {
  const { slug } = await params;
  const kit = await fetchProductBySlug(slug);

  if (!kit) {
    notFound();
  }

  const [relatedKits, reviewData] = await Promise.all([
    fetchRelatedProducts(kit.slug, kit.category, 4),
    fetchProductReviews(kit._id),
  ]);

  return (
    <ProductDetailView
      kit={kit}
      relatedKits={relatedKits}
      reviews={reviewData.reviews}
    />
  );
}
