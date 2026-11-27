import { RepositoryFactory } from "@/repositories/repository.factory";
import type { ProductStats } from "@/repositories/interfaces/merchandising.repository.interface";
import type { Product } from "@/types/database";
import { contrastingScents, fragranceOf, scentSimilarity } from "@/lib/catalog/fragrance";

/**
 * Product recommendation engine.
 *
 * Deliberately rules-based rather than machine-learned. A new client store has
 * no interaction history on day one, so a model would have nothing to learn
 * from; a cascade of increasingly general strategies always returns something
 * useful, and gets sharper on its own as real orders accumulate.
 *
 * The cascade, strongest signal first:
 *   1. merchant-curated relations (an explicit editorial decision)
 *   2. real co-purchase history  ("people who bought this also bought…")
 *   3. same category, similar price band
 *   4. same brand
 *   5. best sellers
 *
 * Every strategy is filtered to active, in-stock products: recommending a
 * sold-out item wastes the slot and frustrates the shopper.
 */

export interface RecommendationOptions {
  limit?: number;
  /** Products already on screen or in the cart; never recommend these back. */
  excludeProductIds?: string[];
  /** Drop out-of-stock products. On by default. */
  inStockOnly?: boolean;
}

export interface ProductWithStats {
  product: Product;
  stats: ProductStats | null;
}

const DEFAULT_LIMIT = 4;

function dedupe(ids: string[], exclude: Set<string>): string[] {
  const seen = new Set<string>();
  const output: string[] = [];
  for (const id of ids) {
    if (!id || exclude.has(id) || seen.has(id)) continue;
    seen.add(id);
    output.push(id);
  }
  return output;
}

export class RecommendationService {
  /**
   * "Frequently bought together" — the bundle offered on the product page.
   *
   * Curated relations win over inferred ones: a merchant who has said "this
   * candle goes with that holder" knows something the order data does not.
   */
  static async getFrequentlyBoughtTogether(
    productId: string,
    options: RecommendationOptions = {}
  ): Promise<Product[]> {
    const limit = options.limit ?? 3;
    const exclude = new Set([productId, ...(options.excludeProductIds || [])]);
    const repo = RepositoryFactory.getMerchandisingRepository();

    const curated = await repo.getCuratedRelatedProductIds(productId, "bundle", limit);
    let ids = dedupe(curated, exclude);

    if (ids.length < limit) {
      const coPurchased = await repo.getCoPurchasedProductIds(productId, limit * 2);
      ids = dedupe([...ids, ...coPurchased], exclude);
    }

    // Still nothing (a brand-new catalog): suggest companions rather than
    // look-alikes, so this offer never repeats the "similar products" row.
    if (ids.length === 0) {
      return this.getComplementaryProducts(productId, { ...options, limit });
    }

    const products = await repo.getActiveProductsByIds(ids.slice(0, limit * 2));
    return this.applyStockFilter(products, options).slice(0, limit);
  }

  /**
   * "You may also like" — alternatives to the product being viewed.
   *
   * Merchant-curated picks first, then the catalog ranked by scent: shared
   * families, accords and notes, with the same category and a nearby price
   * (the budget the shopper signalled by what they clicked) as tie-breakers.
   */
  static async getSimilarProducts(
    productId: string,
    options: RecommendationOptions = {}
  ): Promise<Product[]> {
    const limit = options.limit ?? DEFAULT_LIMIT;
    const exclude = new Set([productId, ...(options.excludeProductIds || [])]);
    const merchandising = RepositoryFactory.getMerchandisingRepository();
    const products = RepositoryFactory.getProductRepository();

    const current = await products.findById(productId);
    if (!current) return [];

    const curated = await merchandising.getCuratedRelatedProductIds(productId, "similar", limit);
    const curatedIds = dedupe(curated, exclude);

    const curatedProducts = curatedIds.length ? await merchandising.getActiveProductsByIds(curatedIds) : [];
    const ranked = this.rankByPriceProximity(curatedProducts, current.price, exclude);

    // A catalog without scent data ranks on category and price alone.
    if (ranked.length < limit) {
      const { items } = await products.findAll({ limit: 500 });
      const taken = new Set([...exclude, ...ranked.map((product) => product.id)]);
      ranked.push(...this.rankBySimilarity(current, items, taken));
    }
    const filtered = this.applyStockFilter(ranked, options);

    if (filtered.length >= limit) return filtered.slice(0, limit);

    // Top up from best sellers so the row is never half-empty, which reads as
    // a broken page rather than a short list.
    const fillerIds = await merchandising.getBestSellerProductIds(limit * 3);
    const fillerExclude = new Set([...exclude, ...filtered.map((product) => product.id)]);
    const filler = await merchandising.getActiveProductsByIds(
      dedupe(fillerIds, fillerExclude).slice(0, limit)
    );

    return [...filtered, ...this.applyStockFilter(filler, options)].slice(0, limit);
  }

  /**
   * Cart page recommendations: complements to what is already in the bag.
   *
   * Aggregates the co-purchase signal across every cart line, so a two-item
   * cart gets recommendations that suit the combination rather than only the
   * last item added.
   */
  static async getCartRecommendations(
    cartProductIds: string[],
    options: RecommendationOptions = {}
  ): Promise<Product[]> {
    const limit = options.limit ?? DEFAULT_LIMIT;
    if (cartProductIds.length === 0) return [];

    const repo = RepositoryFactory.getMerchandisingRepository();
    const exclude = new Set([...cartProductIds, ...(options.excludeProductIds || [])]);

    // Score by how many distinct cart lines suggest the same companion — an
    // item that pairs with everything in the bag is the strongest offer.
    const scores = new Map<string, number>();

    // Cap the fan-out: a 40-line cart must not fire 40 sequential RPCs.
    for (const productId of cartProductIds.slice(0, 8)) {
      const [coPurchased, curated] = await Promise.all([
        repo.getCoPurchasedProductIds(productId, 6),
        repo.getCuratedRelatedProductIds(productId, "bundle", 4),
      ]);

      curated.forEach((id, index) => {
        if (exclude.has(id)) return;
        // Curated relations are worth more than inferred ones, and earlier
        // positions in a curated list are worth more than later ones.
        scores.set(id, (scores.get(id) || 0) + 10 - index);
      });

      coPurchased.forEach((id, index) => {
        if (exclude.has(id)) return;
        scores.set(id, (scores.get(id) || 0) + 5 - index * 0.5);
      });
    }

    let ids = [...scores.entries()]
      .sort((a, b) => b[1] - a[1])
      .map(([id]) => id)
      .slice(0, limit * 2);

    if (ids.length === 0) {
      ids = dedupe(await repo.getBestSellerProductIds(limit * 3), exclude);
    }

    const products = await repo.getActiveProductsByIds(ids);
    return this.applyStockFilter(products, options).slice(0, limit);
  }

  /** Hydrate ids the browser remembered locally into renderable products. */
  static async getProductsByIds(
    productIds: string[],
    options: RecommendationOptions = {}
  ): Promise<Product[]> {
    if (productIds.length === 0) return [];
    const exclude = new Set(options.excludeProductIds || []);
    const repo = RepositoryFactory.getMerchandisingRepository();
    const products = await repo.getActiveProductsByIds(
      dedupe(productIds, exclude).slice(0, options.limit ?? 12)
    );
    return products;
  }

  /** Best sellers, for homepage rails and empty recommendation slots. */
  static async getBestSellers(options: RecommendationOptions = {}): Promise<Product[]> {
    const limit = options.limit ?? 8;
    const repo = RepositoryFactory.getMerchandisingRepository();
    const exclude = new Set(options.excludeProductIds || []);

    // All-time units sold; "Popular" covers the last 30 days.
    const ids = dedupe(await repo.getBestSellerProductIds(limit * 2, 36500), exclude);
    let picks = this.applyStockFilter(await repo.getActiveProductsByIds(ids), options);
    if (picks.length < limit) {
      // Few sales yet: featured products are the merchant's own answer to
      // "what should a first-time visitor see".
      const featured = await RepositoryFactory.getProductRepository().getFeaturedProducts(limit * 2);
      picks = this.mergeUnique(picks, this.applyStockFilter(featured, options), exclude);
    }
    if (picks.length < limit) {
      picks = this.mergeUnique(picks, await this.brandMix(limit * 2, 0), exclude);
    }
    return picks.slice(0, limit);
  }

  /**
   * "Popular right now": most units sold in the last 30 days, never repeating
   * the best sellers it is shown beside. Until there are recent sales it
   * draws a different slice of the catalog's houses than best sellers do.
   */
  static async getPopular(options: RecommendationOptions = {}): Promise<Product[]> {
    const limit = options.limit ?? 8;
    const repo = RepositoryFactory.getMerchandisingRepository();
    const exclude = new Set(options.excludeProductIds || []);

    const ids = dedupe(await repo.getBestSellerProductIds(limit * 2, 30), exclude);
    let picks = this.applyStockFilter(await repo.getActiveProductsByIds(ids), options);
    if (picks.length < limit) {
      picks = this.mergeUnique(picks, await this.brandMix(limit * 3, 1), exclude);
    }
    return picks.slice(0, limit);
  }

  /**
   * In-stock products dealt round-robin across houses, best-stocked house
   * first, so a fallback rail shows range rather than ten of one brand.
   * `round` picks which product of each house leads, so two rails built from
   * this stay different.
   */
  private static async brandMix(limit: number, round: number): Promise<Product[]> {
    const { items } = await RepositoryFactory.getProductRepository().findAll({
      inStockOnly: true,
      sortBy: "featured",
      limit: 500,
    });
    const byBrand = new Map<string, Product[]>();
    for (const product of items) {
      const key = product.brand?.trim() || "";
      byBrand.set(key, [...(byBrand.get(key) ?? []), product]);
    }
    const houses = [...byBrand.values()].sort((a, b) => b.length - a.length);
    const output: Product[] = [];
    for (let depth = 0; output.length < limit && houses.some((h) => h.length > depth); depth++) {
      for (const house of houses) {
        const product = house[(depth + round) % house.length];
        if (house.length > depth && product) output.push(product);
        if (output.length >= limit) break;
      }
    }
    return output;
  }

  private static mergeUnique(first: Product[], second: Product[], exclude: Set<string>): Product[] {
    const seen = new Set([...exclude, ...first.map((product) => product.id)]);
    return [...first, ...second.filter((product) => !seen.has(product.id) && seen.add(product.id))];
  }

  /** Attach social-proof aggregates to a list of products in one round trip. */
  static async withStats(products: Product[]): Promise<ProductWithStats[]> {
    if (products.length === 0) return [];
    const repo = RepositoryFactory.getMerchandisingRepository();
    const stats = await repo.getProductStats(products.map((product) => product.id));
    return products.map((product) => ({
      product,
      stats: stats.get(product.id) ?? null,
    }));
  }

  /** Aggregates for a single product. */
  static async getStats(productId: string): Promise<ProductStats | null> {
    const repo = RepositoryFactory.getMerchandisingRepository();
    const stats = await repo.getProductStats([productId]);
    return stats.get(productId) ?? null;
  }

  // ---------------------------------------------------------------------------

  /**
   * Companions for a "bought together" offer while there is no order history:
   * a contrasting scent (a fresh day scent beside an oriental one) for the
   * same wearer, near the same price. Same house first, the way a counter
   * would build a gift pair. Unscented products (skincare) get another step
   * of the same routine instead.
   */
  static async getComplementaryProducts(
    productId: string,
    options: RecommendationOptions = {}
  ): Promise<Product[]> {
    const limit = options.limit ?? 3;
    const exclude = new Set([productId, ...(options.excludeProductIds || [])]);
    const productRepo = RepositoryFactory.getProductRepository();
    const current = await productRepo.findById(productId);
    if (!current) return [];

    const { items } = await productRepo.findAll({ limit: 500 });
    // A perfume pairs with perfumes and a serum with skincare: in a mixed
    // catalog, scent profile presence is what tells the two apart.
    const scented = (p: Product) => Boolean(fragranceOf(p).families?.length);
    const pool = this.applyStockFilter(items, options).filter(
      (p) => !exclude.has(p.id) && scented(p) === scented(current)
    );
    const sameWearer = (p: Product) =>
      !current.category_id || p.category_id === current.category_id || p.category?.slug === "unisex";
    // Without a scent, a companion is another step of the routine: a serum
    // beside a cleanser, not a second cleanser.
    const fits = (p: Product) =>
      scented(current)
        ? (contrastingScents(current, p) ? 2 : 0) + (sameWearer(p) ? 1 : 0)
        : (p.category_id !== current.category_id ? 1 : 0) + (p.product_type === current.product_type ? 1 : 0);
    const score = (p: Product) =>
      fits(p) +
      (p.brand && p.brand === current.brand ? 0.6 : 0) -
      Math.min(1, Math.abs(p.price - current.price) / Math.max(current.price, 1));
    return pool
      .map((product) => ({ product, score: score(product) }))
      .sort((a, b) => b.score - a.score)
      .slice(0, limit)
      .map(({ product }) => product);
  }

  private static rankBySimilarity(current: Product, candidates: Product[], exclude: Set<string>): Product[] {
    const score = (p: Product) =>
      scentSimilarity(current, p) * 4 +
      (current.category_id && p.category_id === current.category_id ? 0.6 : 0) +
      // Keeps a mixed catalog apart: a serum's neighbours are skincare, not perfume.
      (current.product_type && p.product_type === current.product_type ? 0.5 : 0) +
      (p.brand && p.brand === current.brand ? 0.15 : 0) -
      0.5 * Math.min(1, Math.abs(p.price - current.price) / Math.max(current.price, 1));
    return candidates
      .filter((p) => p.id !== current.id && !exclude.has(p.id))
      .map((product) => ({ product, score: score(product) }))
      .sort((a, b) => b.score - a.score)
      .map(({ product }) => product);
  }

  private static rankByPriceProximity(
    candidates: Product[],
    referencePrice: number,
    exclude: Set<string>
  ): Product[] {
    const seen = new Set<string>();
    const unique: Product[] = [];

    for (const candidate of candidates) {
      if (exclude.has(candidate.id) || seen.has(candidate.id)) continue;
      seen.add(candidate.id);
      unique.push(candidate);
    }

    return unique.sort((a, b) => {
      const distanceA = Math.abs(a.price - referencePrice);
      const distanceB = Math.abs(b.price - referencePrice);
      if (distanceA !== distanceB) return distanceA - distanceB;
      // Tie-break on featured, so merchant intent decides between equals.
      return Number(b.featured) - Number(a.featured);
    });
  }

  private static applyStockFilter(
    products: Product[],
    options: RecommendationOptions
  ): Product[] {
    if (options.inStockOnly === false) return products;
    return products.filter((product) => product.stock_quantity > 0);
  }
}
