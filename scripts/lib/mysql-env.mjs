/**
 * Shared by the MySQL scripts: load .env.local and build connection options
 * from DATABASE_URL (mysql://user:pass@host:port/db) or DB_HOST / DB_PORT /
 * DB_USER / DB_PASSWORD / DB_NAME.
 */
import { existsSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import mysql from "mysql2/promise";

export const root = join(dirname(fileURLToPath(import.meta.url)), "..", "..");

// Minimal .env.local reader, so the scripts work without extra dependencies.
const envFile = join(root, ".env.local");
if (existsSync(envFile)) {
  for (const line of readFileSync(envFile, "utf8").split(/\r?\n/)) {
    const m = line.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*)\s*$/);
    if (m && process.env[m[1]] === undefined) process.env[m[1]] = m[2].replace(/^["']|["']$/g, "");
  }
}

export function connectionConfig() {
  if (process.env.DATABASE_URL?.startsWith("mysql")) return { uri: process.env.DATABASE_URL };
  const { DB_HOST, DB_PORT, DB_USER, DB_PASSWORD, DB_NAME } = process.env;
  if (!DB_HOST || !DB_USER || !DB_NAME) {
    console.error("Set DATABASE_URL=mysql://... or DB_HOST, DB_USER, DB_PASSWORD and DB_NAME.");
    process.exit(1);
  }
  return { host: DB_HOST, port: Number(DB_PORT || 3306), user: DB_USER, password: DB_PASSWORD, database: DB_NAME };
}

/** A UTC connection, matching the app's pool (src/lib/db/mysql.ts). */
export async function connect(options = {}) {
  const conn = await mysql.createConnection({ ...connectionConfig(), timezone: "Z", ...options });
  await conn.query("SET time_zone = '+00:00'");
  return conn;
}
