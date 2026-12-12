import type { NextConfig } from "next";

/**
 * Pages of the previous store that no longer exist move permanently (301) to
 * their nearest equivalent, so old links and bookmarks keep working.
 */
const legacyRedirects = [
  { source: "/size-guide", destination: "/care-guide", permanent: true },
  { source: "/wholesale", destination: "/contact", permanent: true },
  { source: "/request-a-product", destination: "/contact", permanent: true },
];

const nextConfig: NextConfig = {
  reactStrictMode: true,
  // exceljs (and its zip library unzipper) are loaded from node_modules at
  // runtime instead of being bundled: unzipper has an optional S3 import that
  // the bundler cannot resolve, and these Node-only libraries gain nothing
  // from bundling.
  serverExternalPackages: ["exceljs"],
  images: {
    formats: ["image/avif", "image/webp"],
    remotePatterns: [
      {
        protocol: "https",
        hostname: "*.supabase.co",
      },
    ],
  },
  async redirects() {
    return legacyRedirects;
  },
};

export default nextConfig;
