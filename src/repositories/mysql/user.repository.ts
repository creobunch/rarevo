import { IUserRepository } from "../interfaces/user.repository.interface";
import { User, UserRole } from "../../types/database";
import { execute, newId, query, queryOne } from "../../lib/db/mysql";

// Never select password_hash into a User: credentials are read only by the
// auth module (src/lib/auth), and only for the one comparison it needs.
const USER_COLUMNS = "id, email, name, phone, role, is_vip, avatar_url, created_at, updated_at";

export class MySqlUserRepository implements IUserRepository {
  async findById(id: string): Promise<User | null> {
    return queryOne<User>(`SELECT ${USER_COLUMNS} FROM users WHERE id = ?`, [id]);
  }

  async findByIdAsService(id: string): Promise<User | null> {
    return this.findById(id);
  }

  async findByEmail(email: string): Promise<User | null> {
    return queryOne<User>(`SELECT ${USER_COLUMNS} FROM users WHERE email = ?`, [email.trim().toLowerCase()]);
  }

  async create(user: Omit<User, "id" | "created_at" | "updated_at">): Promise<User> {
    const id = newId();
    await execute(
      "INSERT INTO users (id, email, name, phone, role, avatar_url) VALUES (?, ?, ?, ?, ?, ?)",
      [id, user.email.trim().toLowerCase(), user.name, user.phone ?? null, user.role ?? "customer", user.avatar_url ?? null]
    );
    const created = await this.findById(id);
    if (!created) throw new Error("Failed to create user");
    return created;
  }

  // Only name and phone are written, whatever the caller passes: role and
  // email changes have their own privileged paths.
  async updateProfile(userId: string, profile: { name: string; phone: string | null }): Promise<User | null> {
    await execute("UPDATE users SET name = ?, phone = ? WHERE id = ?", [profile.name, profile.phone, userId]);
    return this.findById(userId);
  }

  async listCustomers(filter: { search?: string; vipOnly?: boolean; limit?: number } = {}): Promise<User[]> {
    const where: string[] = [];
    const params: unknown[] = [];
    if (filter.vipOnly) where.push("is_vip = 1");
    if (filter.search?.trim()) {
      where.push("(email LIKE ? OR name LIKE ? OR phone LIKE ?)");
      const like = `%${filter.search.trim().replace(/[%_\\]/g, (c) => `\\${c}`)}%`;
      params.push(like, like, like);
    }
    params.push(Math.min(filter.limit ?? 200, 500));
    return query<User>(
      `SELECT ${USER_COLUMNS} FROM users ${where.length ? `WHERE ${where.join(" AND ")}` : ""}
       ORDER BY is_vip DESC, created_at DESC LIMIT ?`,
      params
    );
  }

  async setVip(userId: string, isVip: boolean): Promise<boolean> {
    const result = await execute("UPDATE users SET is_vip = ? WHERE id = ?", [isVip ? 1 : 0, userId]);
    return result.affectedRows > 0;
  }

  // Role changes are privileged; callers must already be authorised as admin.
  async updateRole(userId: string, role: UserRole): Promise<void> {
    const result = await execute("UPDATE users SET role = ? WHERE id = ?", [role, userId]);
    if (result.affectedRows === 0) throw new Error("Failed to update user role");
  }
}
