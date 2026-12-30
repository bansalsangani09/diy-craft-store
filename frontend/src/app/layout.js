import { Fraunces, Plus_Jakarta_Sans } from "next/font/google";
import "./globals.css";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import Pwa from "@/components/Pwa";
import { AuthProvider } from "@/context/AuthContext";
import { CartProvider } from "@/context/CartContext";
import { fetchCmsGroup } from "@/features/products/catalogApi";

const fraunces = Fraunces({
  subsets: ["latin"],
  variable: "--font-serif",
  display: "swap",
});

const plusJakartaSans = Plus_Jakarta_Sans({
  subsets: ["latin"],
  variable: "--font-sans",
  display: "swap",
});

export const viewport = {
  themeColor: "#B85D3B",
  viewportFit: "cover",
};

const defaultMetadata = {
  metadataBase: new URL(process.env.SITE_URL || "https://hunarloom.cv"),
  openGraph: {
    siteName: "Hunarloom",
    type: "website",
    locale: "en_IN",
    images: [{ url: "/images/hero-studio.jpg", alt: "Hunarloom DIY craft studio" }],
  },
  applicationName: "Hunarloom",
  manifest: "/manifest.webmanifest",
  appleWebApp: { capable: true, title: "Hunarloom", statusBarStyle: "default" },
  icons: { apple: "/apple-touch-icon.png" },
  title: "Hunarloom | Adult DIY Craft Kits",
  description:
    "Modern, tactile DIY craft kits for adults—pottery, rug tufting, macramé, candle-making, and paint-by-numbers with video workshops.",
};

export async function generateMetadata() {
  const seo = await fetchCmsGroup("seo");
  if (!seo) return defaultMetadata;
  const title = seo.siteTitle || defaultMetadata.title;
  const description = seo.metaDescription || defaultMetadata.description;
  return {
    ...defaultMetadata,
    metadataBase: seo.canonicalBase ? new URL(seo.canonicalBase) : defaultMetadata.metadataBase,
    title,
    description,
    robots: { index: seo.robotsIndex, follow: seo.robotsIndex },
    openGraph: {
      ...defaultMetadata.openGraph,
      title,
      description,
      images: seo.ogImage ? [seo.ogImage] : defaultMetadata.openGraph.images,
    },
  };
}

export default async function RootLayout({ children }) {
  const navigation = await fetchCmsGroup("navigation");
  return (
    <html lang="en" data-scroll-behavior="smooth" className={`${fraunces.variable} ${plusJakartaSans.variable}`}>
      <body className="flex min-h-screen flex-col bg-linen font-sans text-espresso antialiased">
        <AuthProvider>
          <CartProvider>
            <Navbar navigation={navigation} />
            <div className="flex-1">{children}</div>
            <Footer navigation={navigation} />
            <Pwa />
          </CartProvider>
        </AuthProvider>
      </body>
    </html>
  );
}
