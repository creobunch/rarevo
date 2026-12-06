import { randomUUID } from "node:crypto";
import mysql, { type Pool, type PoolConnection, type ResultSetHeader, type RowDataPacket } from "mysql2/promise";

/**
 * MySQL / MariaDB access for hosts that provide MySQL instead of Supabase
 * (Hostinger web hosting). Server-only: the database is never reachable from a
 * browser, which is why the schema carries no Row Level Security and every
 * repository filters by owner itself.
 *
 * Values come back in the shapes the rest of the app already expects from
 * Supabase: ISO-8601 UTC strings for timestamps, booleans for TINYINT(1),
 * numbers for DECIMAL. JSON columns are parsed by the repositories with
 * `parseJson`, because MariaDB reports JSON as plain text.
 */

export type Queryable = Pool | PoolConnection;

const globalForDb = globalThis as unknown as { __mysqlPool?: Pool };

function connectionOptions(): mysql.PoolOptions {
  const url = process.env.DATABASE_URL?.trim();
  if (url?.startsWith("mysql")) return { uri: url };

  const host = process.env.DB_HOST?.trim();
  const user = process.env.DB_USER?.trim();
  const database = process.env.DB_NAME?.trim();
  if (!host || !user || !database) {
    // Fail clearly: a missing database must never degrade into demo data.
    throw new Error(
      "Database is not configured: set DATABASE_URL=mysql://... or DB_HOST, DB_USER, DB_PASSWORD and DB_NAME."
    );
  }
  return {
    host,
    port: Number(process.env.DB_PORT || 3306),
    user,
    password: process.env.DB_PASSWORD ?? "",
    database,
  };
}

/** Convert a DATETIME the database holds in UTC to an ISO string. */
function datetimeToIso(value: string | null): string | null {
  if (!value) return null;
  return value.replace(" ", "T") + (value.includes(".") ? "Z" : ".000Z");
}

export function getPool(): Pool {
  if (!globalForDb.__mysqlPool) {
    globalForDb.__mysqlPool = mysql.createPool({
      ...connectionOptions(),
      connectionLimit: Number(process.env.DB_POOL_SIZE || 5),
      waitForConnections: true,
      timezone: "Z",
      decimalNumbers: true,
      charset: "utf8mb4",
      typeCast(field, next) {
        if (field.type === "TINY" && field.length === 1) {
          const v = field.string();
          return v === null ? null : v === "1";
        }
        if (field.type === "DATETIME" || field.type === "TIMESTAMP") {
          return datetimeToIso(field.string());
        }
        // A calendar day stays "YYYY-MM-DD": as a JS Date it would shift with
        // the server's time zone.
        if (field.type === "DATE") return field.string();
        return next();
      },
    });
    // Every session works in UTC so NOW() and stored values agree.
    globalForDb.__mysqlPool.on("connection", (conn) => {
      conn.query("SET time_zone = '+00:00'");
    });
  }
  return globalForDb.__mysqlPool;
}

/** Rows for a SELECT. */
export async function query<T = Record<string, any>>(
  sql: string,
  params: unknown[] = [],
  db: Queryable = getPool()
): Promise<T[]> {
  const [rows] = await db.query<RowDataPacket[]>(sql, params);
  return rows as T[];
}

/** First row of a SELECT, or null. */
export async function queryOne<T = Record<string, any>>(
  sql: string,
  params: unknown[] = [],
  db: Queryable = getPool()
): Promise<T | null> {
  const rows = await query<T>(sql, params, db);
  return rows[0] ?? null;
}

/** INSERT / UPDATE / DELETE. */
export async function execute(sql: string, params: unknown[] = [], db: Queryable = getPool()): Promise<ResultSetHeader> {
  const [result] = await db.query<ResultSetHeader>(sql, params);
  return result;
}

/** Run `fn` in a transaction; commits on success, rolls back on any error. */
export async function transaction<T>(fn: (conn: PoolConnection) => Promise<T>): Promise<T> {
  const conn = await getPool().getConnection();
  try {
    await conn.beginTransaction();
    const result = await fn(conn);
    await conn.commit();
    return result;
  } catch (error) {
    await conn.rollback();
    throw error;
  } finally {
    conn.release();
  }
}

export const newId = (): string => randomUUID();

/** A JSON column's value, whether the driver parsed it (MySQL) or not (MariaDB). */
export function parseJson<T>(value: unknown, fallback: T): T {
  if (value === null || value === undefined || value === "") return fallback;
  if (typeof value !== "string") return value as T;
  try {
    return JSON.parse(value) as T;
  } catch {
    return fallback;
  }
}

/** Serialise for a JSON column. */
export const toJson = (value: unknown): string => JSON.stringify(value ?? null);

/** A timestamp for a DATETIME(3) column (UTC), from an ISO string or Date. */
export function toDbDate(value: string | Date | null | undefined): string | null {
  if (value === null || value === undefined || value === "") return null;
  const d = value instanceof Date ? value : new Date(value);
  if (Number.isNaN(d.getTime())) throw new Error(`Invalid date: ${String(value)}`);
  return d.toISOString().replace("T", " ").replace("Z", "");
}

/**
 * Build `col = ?, col = ?` from a partial record, taking only allowlisted
 * columns so caller data can never name an arbitrary column. JSON columns are
 * serialised, booleans become 0/1 and ISO dates become DATETIME strings.
 */
export function buildSet(
  data: Record<string, unknown>,
  columns: readonly string[],
  kinds: { json?: readonly string[]; dates?: readonly string[] } = {}
): { sql: string; params: unknown[] } {
  const json = new Set(kinds.json ?? []);
  const dates = new Set(kinds.dates ?? []);
  const sets: string[] = [];
  const params: unknown[] = [];
  for (const column of columns) {
    if (!(column in data) || data[column] === undefined) continue;
    const value = data[column];
    sets.push(`\`${column}\` = ?`);
    if (json.has(column)) params.push(value === null ? null : toJson(value));
    else if (dates.has(column)) params.push(toDbDate(value as string | null));
    else if (typeof value === "boolean") params.push(value ? 1 : 0);
    else params.push(value);
  }
  return { sql: sets.join(", "), params };
}

/** True when the error is a unique-key violation (MySQL/MariaDB 1062). */
export function isDuplicateKeyError(error: unknown): boolean {
  return (error as { errno?: number })?.errno === 1062;
}
