import { unstable_cache } from "next/cache";
import { ProductService } from "@/services/product.service";

/**
 * Brand list for the header menu and the homepage strip. It reads the whole
 * catalog, so it is cached rather than run on every page view; ten minutes of
 * staleness on a menu is harmless.
 */
export const getCachedBrands = unstable_cache(() => ProductService.getBrands(), ["store-brands-v2"], {
  revalidate: 600,
});
