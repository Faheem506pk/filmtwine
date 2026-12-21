import path from "node:path";
import { fileURLToPath } from "node:url";

/** @type {import('next').NextConfig} */
const nextConfig = {
  poweredByHeader: false,
  outputFileTracingRoot: path.dirname(fileURLToPath(import.meta.url)),
  images: {
    // TMDB already serves resized copies, so the custom loader just picks the closest size.
    loader: "custom",
    loaderFile: "./src/lib/tmdb-image-loader.ts",
  },
  async headers() {
    // Private screens are kept out of search by a header as well as by the page tags and robots.txt.
    const noIndex = { key: "X-Robots-Tag", value: "noindex, nofollow, noarchive" };
    return [
      ...["/admin/:path*", "/admin", "/login", "/signup", "/forgot-password", "/verify-email", "/watchlist", "/api/:path*"].map((source) => ({ source, headers: [noIndex] })),
      {
        source: "/(.*)",
        headers: [
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          { key: "X-Frame-Options", value: "SAMEORIGIN" },
        ],
      },
    ];
  },
};

export default nextConfig;
