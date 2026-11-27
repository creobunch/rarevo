import { IChangeLogRepository } from "../interfaces/changelog.repository.interface";
import { AdminChangeLogEntry } from "../../types/database";
import { execute, newId, parseJson, query, queryOne, toJson } from "../../lib/db/mysql";

// The log embeds full record snapshots, cost prices included. Every read and
// write here sits behind requireAdmin().

function mapEntry(row: Record<string, any>): AdminChangeLogEntry {
  return {
    ...(row as AdminChangeLogEntry),
    before_state: parseJson(row.before_state, null),
    after_state: parseJson(row.after_state, null),
  };
}

export class MySqlChangeLogRepository implements IChangeLogRepository {
  async record(
    entry: Omit<AdminChangeLogEntry, "id" | "created_at" | "reverted_at" | "reverted_by">
  ): Promise<AdminChangeLogEntry> {
    const id = newId();
    await execute(
      `INSERT INTO admin_change_log
         (id, entity_type, entity_id, entity_label, action, summary, before_state, after_state, actor_id, actor_email, is_revert)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        id,
        entry.entity_type,
        entry.entity_id,
        entry.entity_label || "",
        entry.action,
        entry.summary || "",
        entry.before_state == null ? null : toJson(entry.before_state),
        entry.after_state == null ? null : toJson(entry.after_state),
        entry.actor_id ?? null,
        entry.actor_email || "",
        entry.is_revert ? 1 : 0,
      ]
    );
    const created = await this.findById(id);
    if (!created) throw new Error("Failed to record change");
    return created;
  }

  async list(limit = 100): Promise<AdminChangeLogEntry[]> {
    const rows = await query("SELECT * FROM admin_change_log ORDER BY created_at DESC LIMIT ?", [limit]);
    return rows.map(mapEntry);
  }

  async findById(id: string): Promise<AdminChangeLogEntry | null> {
    const row = await queryOne("SELECT * FROM admin_change_log WHERE id = ?", [id]);
    return row ? mapEntry(row) : null;
  }

  async markReverted(id: string, actorId?: string | null): Promise<void> {
    // Guarded on reverted_at IS NULL so two concurrent undos cannot both apply.
    await execute(
      "UPDATE admin_change_log SET reverted_at = UTC_TIMESTAMP(3), reverted_by = ? WHERE id = ? AND reverted_at IS NULL",
      [actorId ?? null, id]
    );
  }
}
