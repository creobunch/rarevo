import { ISettingsRepository } from "../interfaces/settings.repository.interface";
import { HomepageSection, StoreSetting } from "../../types/database";
import { execute, parseJson, query, queryOne, toJson, transaction } from "../../lib/db/mysql";

function mapSetting(row: Record<string, any>): StoreSetting {
  return { ...(row as StoreSetting), value: parseJson(row.value, null) };
}

function mapSection(row: Record<string, any>): HomepageSection {
  return {
    ...(row as HomepageSection),
    content: parseJson(row.content, {}),
    settings: parseJson(row.settings, {}),
  };
}

// Columns an admin may edit on a homepage section. Keys outside this list are
// ignored, so a payload can never name an arbitrary column.
const SECTION_COLUMNS = ["section_type", "title", "subtitle", "content", "image_url", "settings", "display_order", "is_enabled"] as const;
const SECTION_JSON = new Set(["content", "settings"]);

export class MySqlSettingsRepository implements ISettingsRepository {
  async getByKey(key: string): Promise<StoreSetting | null> {
    const row = await queryOne("SELECT * FROM store_settings WHERE `key` = ?", [key]);
    return row ? mapSetting(row) : null;
  }

  async getAll(): Promise<StoreSetting[]> {
    return (await query("SELECT * FROM store_settings")).map(mapSetting);
  }

  async updateSetting(key: string, value: any, description?: string): Promise<void> {
    await execute(
      `INSERT INTO store_settings (\`key\`, value, description) VALUES (?, ?, ?)
       ON DUPLICATE KEY UPDATE value = VALUES(value), description = COALESCE(VALUES(description), description)`,
      [key, toJson(value), description ?? null]
    );
  }

  async getHomepageSections(enabledOnly = false): Promise<HomepageSection[]> {
    const rows = await query(
      `SELECT * FROM homepage_sections ${enabledOnly ? "WHERE is_enabled = 1" : ""} ORDER BY display_order ASC`
    );
    return rows.map(mapSection);
  }

  async updateHomepageSection(id: string, data: Partial<HomepageSection>): Promise<HomepageSection | null> {
    const sets: string[] = [];
    const params: unknown[] = [];
    for (const column of SECTION_COLUMNS) {
      if (!(column in data)) continue;
      const value = (data as Record<string, unknown>)[column];
      sets.push(`${column} = ?`);
      params.push(SECTION_JSON.has(column) ? toJson(value ?? {}) : typeof value === "boolean" ? (value ? 1 : 0) : value);
    }
    if (sets.length) {
      await execute(`UPDATE homepage_sections SET ${sets.join(", ")} WHERE id = ?`, [...params, id]);
    }
    const row = await queryOne("SELECT * FROM homepage_sections WHERE id = ?", [id]);
    return row ? mapSection(row) : null;
  }

  async reorderHomepageSections(orderedIds: string[]): Promise<void> {
    await transaction(async (conn) => {
      for (const [index, id] of orderedIds.entries()) {
        await execute("UPDATE homepage_sections SET display_order = ? WHERE id = ?", [index, id], conn);
      }
    });
  }
}
