import type { Product } from "@/types/database";

/**
 * A product's scent profile, from `metadata.fragrance` (written by the
 * catalog scripts). Every field may be missing on a store that sells
 * something other than perfume; the helpers below then return neutral values.
 */
export interface FragranceProfile {
  family?: string | null;
  /** Broad families used for filtering, e.g. ["Oriental", "Woody"]. */
  families?: string[];
  accords?: string[];
  top?: string[];
  middle?: string[];
  base?: string[];
}

export function fragranceOf(product: Pick<Product, "metadata">): FragranceProfile {
  const value = product.metadata?.fragrance;
  return value && typeof value === "object" ? (value as FragranceProfile) : {};
}

const lower = (values: string[] | undefined) => new Set((values ?? []).map((v) => v.toLowerCase()));

function jaccard(a: Set<string>, b: Set<string>): number {
  if (a.size === 0 || b.size === 0) return 0;
  let shared = 0;
  for (const value of a) if (b.has(value)) shared++;
  return shared / (a.size + b.size - shared);
}

/**
 * How alike two perfumes smell, 0 to 1: shared families count most, then
 * the leading accords, then individual notes. Two products with no scent
 * data score 0, and callers fall back to category and price.
 */
export function scentSimilarity(a: Pick<Product, "metadata">, b: Pick<Product, "metadata">): number {
  const fa = fragranceOf(a);
  const fb = fragranceOf(b);
  const notes = (f: FragranceProfile) => lower([...(f.top ?? []), ...(f.middle ?? []), ...(f.base ?? [])]);
  return (
    (3 * jaccard(lower(fa.families), lower(fb.families)) +
      2 * jaccard(lower(fa.accords?.slice(0, 6)), lower(fb.accords?.slice(0, 6))) +
      jaccard(notes(fa), notes(fb))) /
    6
  );
}

/** True when two products share no fragrance family: a contrasting pair. */
export function contrastingScents(a: Pick<Product, "metadata">, b: Pick<Product, "metadata">): boolean {
  const fa = lower(fragranceOf(a).families);
  const fb = lower(fragranceOf(b).families);
  if (fa.size === 0 || fb.size === 0) return false;
  for (const family of fa) if (fb.has(family)) return false;
  return true;
}
