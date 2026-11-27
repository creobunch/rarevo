import { AddressInput, IAddressRepository } from "../interfaces/address.repository.interface";
import { Address } from "../../types/database";
import { buildSet, execute, newId, query, queryOne, transaction, type Queryable } from "../../lib/db/mysql";

/**
 * Customer address book. Addresses are personal data, so every statement
 * filters on user_id itself: on Supabase RLS was the safety net behind that
 * filter; here the filter is the whole defence and must never be dropped.
 */
const COLUMNS = [
  "type", "first_name", "last_name", "company", "address_1", "address_2",
  "city", "state", "postal_code", "country", "phone", "is_default",
] as const;

export class MySqlAddressRepository implements IAddressRepository {
  async findByUserId(userId: string): Promise<Address[]> {
    return query<Address>(
      "SELECT * FROM addresses WHERE user_id = ? ORDER BY is_default DESC, updated_at DESC",
      [userId]
    );
  }

  async findById(userId: string, addressId: string): Promise<Address | null> {
    return queryOne<Address>("SELECT * FROM addresses WHERE id = ? AND user_id = ?", [addressId, userId]);
  }

  async create(userId: string, input: AddressInput): Promise<Address> {
    const id = newId();
    await transaction(async (conn) => {
      // A customer's first address becomes their default automatically.
      const [{ total }] = await query<{ total: number }>(
        "SELECT COUNT(*) AS total FROM addresses WHERE user_id = ?", [userId], conn
      );
      const isDefault = Boolean(input.is_default) || Number(total) === 0;
      if (isDefault) await this.clearDefaultForType(userId, input.type, conn);
      const { sql, params } = buildSet({ ...input, is_default: isDefault }, COLUMNS);
      await execute(`INSERT INTO addresses SET id = ?, user_id = ?, ${sql}`, [id, userId, ...params], conn);
    });
    const created = await this.findById(userId, id);
    if (!created) throw new Error("Failed to save address");
    return created;
  }

  async update(userId: string, addressId: string, input: Partial<AddressInput>): Promise<Address | null> {
    const found = await transaction(async (conn) => {
      const current = await queryOne<Address>(
        "SELECT * FROM addresses WHERE id = ? AND user_id = ? FOR UPDATE", [addressId, userId], conn
      );
      if (!current) return false;
      if (input.is_default) await this.clearDefaultForType(userId, input.type || current.type, conn);
      const { sql, params } = buildSet(input, COLUMNS);
      if (sql) {
        await execute(`UPDATE addresses SET ${sql} WHERE id = ? AND user_id = ?`, [...params, addressId, userId], conn);
      }
      return true;
    });
    return found ? this.findById(userId, addressId) : null;
  }

  async delete(userId: string, addressId: string): Promise<boolean> {
    const result = await execute("DELETE FROM addresses WHERE id = ? AND user_id = ?", [addressId, userId]);
    return result.affectedRows > 0;
  }

  async setDefault(userId: string, addressId: string): Promise<boolean> {
    return transaction(async (conn) => {
      const target = await queryOne<Address>(
        "SELECT * FROM addresses WHERE id = ? AND user_id = ? FOR UPDATE", [addressId, userId], conn
      );
      if (!target) return false;
      await this.clearDefaultForType(userId, target.type, conn);
      await execute("UPDATE addresses SET is_default = 1 WHERE id = ? AND user_id = ?", [addressId, userId], conn);
      return true;
    });
  }

  private async clearDefaultForType(userId: string, type: string, conn: Queryable): Promise<void> {
    await execute(
      "UPDATE addresses SET is_default = 0 WHERE user_id = ? AND type = ? AND is_default = 1", [userId, type], conn
    );
  }
}
