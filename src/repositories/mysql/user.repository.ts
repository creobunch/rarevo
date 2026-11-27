import { IUserRepository } from "../interfaces/user.repository.interface";
import { User, UserRole } from "../../types/database";
import { execute, newId, queryOne } from "../../lib/db/mysql";

// Never select password_hash into a User: credentials are read only by the
// auth module (src/lib/auth), and only for the one comparison it needs.
const USER_COLUMNS = "id, email, name, phone, role, avatar_url, created_at, updated_at";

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

  // Role changes are privileged; callers must already be authorised as admin.
  async updateRole(userId: string, role: UserRole): Promise<void> {
    const result = await execute("UPDATE users SET role = ? WHERE id = ?", [role, userId]);
    if (result.affectedRows === 0) throw new Error("Failed to update user role");
  }
}
