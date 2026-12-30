import { notFound } from "next/navigation";
import ProductDetailView from "@/features/products/ProductDetailView";
import {
  fetchProductBySlug,
  fetchProductReviews,
  fetchRelatedProducts,
} from "@/features/products/catalogApi";
export const dynamic = "force-dynamic";

export async function generateMetadata({ params }) {
  const { slug } = await params;
  const kit = await fetchProductBySlug(slug);

  if (!kit) {
    return {
      title: "Kit Not Found | Hunarloom",
    };
  }

  return {
    title: `${kit.name} | Hunarloom`,
    alternates: { canonical: "/products/" + encodeURIComponent(slug) },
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
