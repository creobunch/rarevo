import { ICategoryRepository } from "../interfaces/category.repository.interface";
import { Category } from "../../types/database";
import { buildCategoryTree } from "../../lib/catalog/categories";
import { buildSet, execute, newId, parseJson, query, queryOne } from "../../lib/db/mysql";

const COLUMNS = ["name", "slug", "description", "image_url", "parent_id", "display_order", "is_active", "metadata"] as const;
const JSON_COLUMNS = ["metadata"] as const;

function mapCategory(row: Record<string, any>): Category {
  return { ...(row as Category), metadata: parseJson(row.metadata, {}) };
}

export class MySqlCategoryRepository implements ICategoryRepository {
  async findById(id: string): Promise<Category | null> {
    const row = await queryOne("SELECT * FROM categories WHERE id = ?", [id]);
    return row ? mapCategory(row) : null;
  }

  async findBySlug(slug: string): Promise<Category | null> {
    const row = await queryOne("SELECT * FROM categories WHERE slug = ?", [slug]);
    return row ? mapCategory(row) : null;
  }

  async findAll(includeSubcategories = true): Promise<Category[]> {
    const categories = (await query("SELECT * FROM categories WHERE is_active = 1 ORDER BY display_order ASC")).map(mapCategory);
    return includeSubcategories ? buildCategoryTree(categories) : categories;
  }

  async getMainCategories(): Promise<Category[]> {
    const rows = await query(
      "SELECT * FROM categories WHERE parent_id IS NULL AND is_active = 1 ORDER BY display_order ASC"
    );
    return rows.map(mapCategory);
  }

  async create(data: Partial<Category>): Promise<Category> {
    const id = data.id || newId();
    const { sql, params } = buildSet({ metadata: {}, ...data }, COLUMNS, { json: JSON_COLUMNS });
    await execute(`INSERT INTO categories SET id = ?, ${sql}`, [id, ...params]);
    const created = await this.findById(id);
    if (!created) throw new Error("Failed to create category");
    return created;
  }

  async update(id: string, data: Partial<Category>): Promise<Category | null> {
    const { sql, params } = buildSet(data, COLUMNS, { json: JSON_COLUMNS });
    if (sql) await execute(`UPDATE categories SET ${sql} WHERE id = ?`, [...params, id]);
    return this.findById(id);
  }

  async delete(id: string): Promise<boolean> {
    const result = await execute("DELETE FROM categories WHERE id = ?", [id]);
    return result.affectedRows > 0;
  }
}
