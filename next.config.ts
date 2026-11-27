import type { NextConfig } from "next";
import oldShopifyHandles from "./data/catalog/old-shopify-handles.json";

/**
 * The previous littlecherries.ae ran on Shopify. Its product, collection and
 * page addresses are indexed and shared, so each one moves permanently (301)
 * to its new home rather than breaking: search rankings and old links carry
 * over.
 */
const OLD_COLLECTIONS: Record<string, string> = {
  "t-shirt": "/categories/t-shirts",
  "polo-t-shirt-with-shorts": "/categories/polo-sets",
  "full-sleeve-t-shirt-with-cargo-pant": "/categories/cargo-sets",
  "drop-shoulder-t-shirt-with-shorts": "/categories/co-ord-sets",
  dress: "/categories/dresses",
  all: "/products",
  frontpage: "/",
};

const shopifyRedirects = [
  ...Object.entries(oldShopifyHandles as Record<string, string>)
    .filter(([from, to]) => from !== to)
    .map(([from, to]) => ({ source: `/products/${from}`, destination: `/products/${to}`, permanent: true })),
  ...Object.entries(OLD_COLLECTIONS).map(([from, to]) => ({
    source: `/collections/${from}`,
    destination: to,
    permanent: true,
  })),
  { source: "/collections/:handle/products/:product", destination: "/products/:product", permanent: true },
  { source: "/collections", destination: "/products", permanent: true },
  { source: "/pages/our-story", destination: "/about", permanent: true },
  { source: "/pages/contact", destination: "/contact", permanent: true },
  { source: "/policies/privacy-policy", destination: "/privacy-policy", permanent: true },
  { source: "/policies/refund-policy", destination: "/refund-policy", permanent: true },
  { source: "/policies/shipping-policy", destination: "/shipping-policy", permanent: true },
  { source: "/policies/terms-of-service", destination: "/terms", permanent: true },
  // Engine pages this single-brand store does not use.
  { source: "/wholesale", destination: "/contact", permanent: true },
  { source: "/request-a-product", destination: "/contact", permanent: true },
];

const nextConfig: NextConfig = {
  reactStrictMode: true,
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
    return shopifyRedirects;
  },
};

export default nextConfig;
