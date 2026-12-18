import { dirname } from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = dirname(fileURLToPath(import.meta.url));

/** @type {import('next').NextConfig} */
const nextConfig = {
  async headers() {
    return [
      { source: "/sw.js", headers: [
        { key: "Service-Worker-Allowed", value: "/" },
        { key: "Cache-Control", value: "no-cache, must-revalidate" },
      ] },
      { source: "/manifest.webmanifest", headers: [
        { key: "Content-Type", value: "application/manifest+json" },
        { key: "Cache-Control", value: "no-cache" },
      ] },
    ];
  },
  async rewrites() {
    // Same-origin cookies even when Vercel and Render use unrelated domains.
    const origin = process.env.BACKEND_ORIGIN?.replace(/\/$/, "") || (process.env.VERCEL ? "https://diy-craft-store.onrender.com" : "http://localhost:5000");
    return [{ source: "/api/:path*", destination: origin + "/api/:path*" }];
  },
  reactStrictMode: true,
  outputFileTracingRoot: __dirname,
  images: {
    unoptimized: true,
  },
};

export default nextConfig;
