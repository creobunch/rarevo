#!/usr/bin/env node
/**
 * Apply db/migrations/*.sql to a MySQL / MariaDB database, in filename order,
 * each exactly once. Applied files are recorded in `schema_migrations`, and a
 * file that changed after being applied is reported rather than re-run: edit
 * the schema with a new migration, never by rewriting an old one.
 *
 * Connection comes from DATABASE_URL (mysql://user:pass@host:port/db) or the
 * DB_HOST / DB_PORT / DB_USER / DB_PASSWORD / DB_NAME variables, read from the
 * environment or .env.local.
 *
 *   npm run db:migrate:mysql
 */
import { createHash } from "node:crypto";
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { connect, root } from "./lib/mysql-env.mjs";

const migrationsDir = join(root, "db", "migrations");

// `--if-enabled` runs from the build (npm "prebuild"): it migrates only when
// the deployment opts in with AUTO_MIGRATE=true and uses MySQL, so a local or
// CI build without a database is never blocked by this step.
if (process.argv.includes("--if-enabled")) {
  if (process.env.AUTO_MIGRATE !== "true" || (process.env.DB_PROVIDER || "").toLowerCase() !== "mysql") {
    console.log("Skipping database migrations (set AUTO_MIGRATE=true and DB_PROVIDER=mysql to run them on build).");
    process.exit(0);
  }
}

const conn = await connect({ multipleStatements: true });
try {
  await conn.query(`CREATE TABLE IF NOT EXISTS schema_migrations (
    filename VARCHAR(191) NOT NULL PRIMARY KEY,
    checksum CHAR(64) NOT NULL,
    applied_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3)
  ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`);

  const [rows] = await conn.query("SELECT filename, checksum FROM schema_migrations");
  const applied = new Map(rows.map((r) => [r.filename, r.checksum]));
  const files = readdirSync(migrationsDir).filter((f) => f.endsWith(".sql")).sort();

  let ran = 0;
  for (const file of files) {
    const sql = readFileSync(join(migrationsDir, file), "utf8");
    const checksum = createHash("sha256").update(sql).digest("hex");
    if (applied.has(file)) {
      if (applied.get(file) !== checksum) {
        console.warn(`! ${file} changed after it was applied. Add a new migration instead of editing it.`);
      }
      continue;
    }
    // MySQL commits DDL implicitly, so a failed file can leave partial changes;
    // it is recorded only after every statement succeeded.
    await conn.query(sql);
    await conn.query("INSERT INTO schema_migrations (filename, checksum) VALUES (?, ?)", [file, checksum]);
    console.log(`✓ applied ${file}`);
    ran++;
  }
  console.log(ran ? `${ran} migration(s) applied.` : "Database is up to date.");
} finally {
  await conn.end();
}
