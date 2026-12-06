import { getStoreDisplayName } from "@/lib/config/store.config";
import { absoluteUrl, getStoreContact, getStoreDescription, isIndexable } from "@/lib/seo/site";
import { fragranceOf } from "@/lib/catalog/fragrance";
import { CategoryService } from "@/services/category.service";
import { ProductService } from "@/services/product.service";
import { flattenCategoryTree } from "@/lib/catalog/categories";

// Rebuilt hourly, like the sitemap.
export const revalidate = 3600;

/**
 * /llms.txt: a plain-text map of the store for AI assistants and answer
 * engines (the llmstxt.org convention). It points them at the pages that
 * answer shoppers' questions, so a model citing the store cites the right
 * page. Built from configuration and the live catalog only.
 */
export async function GET() {
  if (!isIndexable()) return new Response("", { status: 404 });

  const name = getStoreDisplayName();
  const contact = getStoreContact();
  const [categories, { items }] = await Promise.all([
    CategoryService.getCategories(true).then(flattenCategoryTree).catch(() => []),
    ProductService.getProducts({ limit: 5000 }).catch(() => ({ items: [] })),
  ]);
  const brands = [...new Set(items.map((p) => p.brand).filter(Boolean))].sort();
  const families = [...new Set(items.flatMap((p) => fragranceOf(p).families ?? []))].sort();

  const link = (title: string, path: string, note?: string) =>
    `- [${title}](${absoluteUrl(path)})${note ? `: ${note}` : ""}`;

  const lines = [
    `# ${name}`,
    "",
    `> ${getStoreDescription()}`,
    "",
    `${name} is an online store with ${items.length} products${brands.length ? ` from ${brands.length} brands` : ""}.`,
    families.length
      ? "Every product page lists price, availability, concentration, size and, for fragrances, the scent family and note pyramid."
      : "Every product page lists price, availability by size, materials, finish, dimensions and care.",
    "",
    "## Shop",
    link("All products", "/products"),
    ...categories.map((c) => link(c.name, `/categories/${c.slug}`)),
    ...families.map((f) => link(`${f} perfumes`, `/products?family=${encodeURIComponent(f)}`)),
    "",
    ...(brands.length ? ["## Brands", brands.join(", "), ""] : []),
    "## Help",
    link("Contact us", "/contact"),
    link("Book a private showroom visit", "/visit", "visit the Palakkad showroom by appointment"),
    link("Members' lounge", "/members", "the members' collection for Rarevo VIPs"),
    link("Furniture care guide", "/care-guide", "caring for timber, upholstery, leather and stone"),
    link("About us", "/about"),
    link("Track an order", "/track-order"),
    link("Shipping policy", "/shipping-policy"),
    link("Refund and returns policy", "/refund-policy"),
    link("Privacy policy", "/privacy-policy"),
    link("Terms and conditions", "/terms"),
    "",
    ...(contact.email ? [`Customer care: ${contact.email}`] : []),
    ...(contact.salesEmail && contact.salesEmail !== contact.email ? [`Sales and wholesale: ${contact.salesEmail}`] : []),
    "",
    `Sitemap: ${absoluteUrl("/sitemap.xml")}`,
  ];

  return new Response(lines.join("\n"), {
    headers: { "Content-Type": "text/plain; charset=utf-8" },
  });
}
