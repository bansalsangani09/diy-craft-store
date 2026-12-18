import { Fraunces, Plus_Jakarta_Sans } from "next/font/google";
import "./globals.css";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import Pwa from "@/components/Pwa";
import { AuthProvider } from "@/context/AuthContext";
import { CartProvider } from "@/context/CartContext";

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

export const metadata = {
  applicationName: "Craft & Create",
  manifest: "/manifest.webmanifest",
  appleWebApp: { capable: true, title: "Craft & Create", statusBarStyle: "default" },
  icons: { apple: "/apple-touch-icon.png" },
  title: "Craft & Create | Adult DIY Craft Kits",
  description:
    "Modern, tactile DIY craft kits for adults—pottery, rug tufting, macramé, candle-making, and paint-by-numbers with video workshops.",
};

export default function RootLayout({ children }) {
  return (
    <html lang="en" data-scroll-behavior="smooth" className={`${fraunces.variable} ${plusJakartaSans.variable}`}>
      <body className="flex min-h-screen flex-col bg-linen font-sans text-espresso antialiased">
        <AuthProvider>
          <CartProvider>
            <Navbar />
            <div className="flex-1">{children}</div>
            <Footer />
            <Pwa />
          </CartProvider>
        </AuthProvider>
      </body>
    </html>
  );
}
