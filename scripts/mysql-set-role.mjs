#!/usr/bin/env node
/**
 * Give an existing account a role. The first admin registers on the site as
 * a normal customer, then someone with database access runs:
 *
 *   npm run user:role:mysql -- owner@example.com admin
 *
 * Roles: customer, admin, super_admin. The role is read on every request, so it
 * applies immediately.
 */
import { connect } from "./lib/mysql-env.mjs";

const [email, role] = process.argv.slice(2);
if (!email || !["customer", "admin", "super_admin"].includes(role)) {
  console.error("Usage: npm run user:role:mysql -- <email> <customer|admin|super_admin>");
  process.exit(1);
}

const conn = await connect();
try {
  const [result] = await conn.query("UPDATE users SET role = ? WHERE email = ?", [role, email.trim().toLowerCase()]);
  if (result.affectedRows === 0) {
    console.error(`No account with email ${email}. Register it on the site first.`);
    process.exitCode = 1;
  } else {
    console.log(`${email} is now ${role}.`);
  }
} finally {
  await conn.end();
}
