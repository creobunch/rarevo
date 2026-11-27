import { IReviewRepository } from "../interfaces/review.repository.interface";
import { Review, ReviewStatus } from "../../types/database";
import { execute, newId, query, queryOne } from "../../lib/db/mysql";

export class MySqlReviewRepository implements IReviewRepository {
  async findByProductId(productId: string, status?: ReviewStatus): Promise<Review[]> {
    return query<Review>(
      `SELECT * FROM reviews WHERE product_id = ? ${status ? "AND status = ?" : ""} ORDER BY created_at DESC`,
      status ? [productId, status] : [productId]
    );
  }

  async findAll(status?: ReviewStatus): Promise<Review[]> {
    return query<Review>(
      `SELECT * FROM reviews ${status ? "WHERE status = ?" : ""} ORDER BY created_at DESC`,
      status ? [status] : []
    );
  }

  async findById(id: string): Promise<Review | null> {
    return queryOne<Review>("SELECT * FROM reviews WHERE id = ?", [id]);
  }

  async delete(id: string): Promise<boolean> {
    const result = await execute("DELETE FROM reviews WHERE id = ?", [id]);
    return result.affectedRows > 0;
  }

  /** Approved-review average and count for a page of products, in one query. */
  async getApprovedSummaries(productIds: string[]): Promise<Record<string, { average: number; count: number }>> {
    if (productIds.length === 0) return {};
    const rows = await query<{ product_id: string; average: number; count: number }>(
      `SELECT product_id, AVG(rating) AS average, COUNT(*) AS count
       FROM reviews WHERE status = 'approved' AND product_id IN (?) GROUP BY product_id`,
      [productIds]
    );
    const summaries: Record<string, { average: number; count: number }> = {};
    for (const row of rows) {
      summaries[row.product_id] = { average: Math.round(Number(row.average) * 10) / 10, count: Number(row.count) };
    }
    return summaries;
  }

  // ReviewService submits storefront reviews as "pending"; only trusted server
  // code (imports, admin) reaches this with any other status.
  async create(review: Omit<Review, "id" | "created_at" | "updated_at">): Promise<Review> {
    const id = newId();
    await execute(
      "INSERT INTO reviews (id, product_id, user_id, customer_name, rating, title, comment, status) VALUES (?, ?, ?, ?, ?, ?, ?, ?)",
      [id, review.product_id, review.user_id ?? null, review.customer_name, review.rating, review.title ?? null, review.comment, review.status ?? "pending"]
    );
    const created = await this.findById(id);
    if (!created) throw new Error("Failed to create review");
    return created;
  }

  async updateStatus(reviewId: string, status: ReviewStatus): Promise<void> {
    const result = await execute("UPDATE reviews SET status = ? WHERE id = ?", [status, reviewId]);
    if (result.affectedRows === 0) throw new Error("Failed to update review status");
  }
}
