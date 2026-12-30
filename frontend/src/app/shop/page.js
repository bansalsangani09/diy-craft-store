import { Suspense } from "react";
import ShopCatalog from "@/features/products/ShopCatalog";

export const metadata = {
  alternates: { canonical: "/shop" },
  title: "Shop All DIY Craft Kits | Hunarloom",
  description:
    "Browse adult pottery, tufting, macramé, candle-making, and paint-by-numbers kits.",
};

function ShopLoadingFallback() {
  return (
    <main className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
      <div className="h-10 w-64 animate-pulse rounded-full bg-oat" />
      <div className="mt-8 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
        {[0, 1, 2, 3].map((item) => (
          <div key={item} className="h-80 animate-pulse rounded-3xl bg-oat" />
        ))}
      </div>
    </main>
  );
}

export default function ShopPage() {
  return (
    <Suspense fallback={<ShopLoadingFallback />}>
      <ShopCatalog />
    </Suspense>
  );
}
