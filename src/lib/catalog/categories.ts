import type { Category } from "@/types/database";

/** A category with its depth in the tree: 0 for a top-level category. */
export type FlatCategory = Category & { depth: number };

/**
 * Nests a flat category list into a tree of any depth, ordered as given.
 * Categories whose parent is missing (inactive, deleted) become roots, so a
 * hidden parent never hides its children.
 */
export function buildCategoryTree(categories: Category[]): Category[] {
  const ids = new Set(categories.map((c) => c.id));
  for (const category of categories) {
    category.subcategories = categories.filter((c) => c.parent_id === category.id);
  }
  return categories.filter((c) => !c.parent_id || !ids.has(c.parent_id));
}

/** The tree as one list, each parent followed by its descendants. */
export function flattenCategoryTree(tree: Category[], depth = 0): FlatCategory[] {
  return tree.flatMap((category) => [
    { ...category, depth },
    ...flattenCategoryTree(category.subcategories ?? [], depth + 1),
  ]);
}

/** The ids of a category and everything under it, from a flat category list. */
export function withDescendantIds(ids: string[], categories: Pick<Category, "id" | "parent_id">[]): string[] {
  const result = new Set(ids);
  let frontier = ids;
  while (frontier.length > 0) {
    frontier = categories
      .filter((c) => c.parent_id && frontier.includes(c.parent_id) && !result.has(c.id))
      .map((c) => c.id);
    frontier.forEach((id) => result.add(id));
  }
  return [...result];
}
