#!/usr/bin/env node
/**
 * Schedule (or clear) a store-wide percentage sale.
 *
 *   node scripts/schedule-sale-mysql.mjs --percent 55 \
 *     --from "2026-12-02T00:00:00+04:00" --until "2026-12-05T00:00:00+04:00"
 *
 *   node scripts/schedule-sale-mysql.mjs --clear
 *
 * Options
 *   --percent <n>     markdown, 1-90
 *   --from <iso>      when it starts (default: now)
 *   --until <iso>     when it ends — exclusive, so pass midnight of the day
 *                     after the last sale day
 *   --category <slug> limit to one category and everything beneath it
 *   --clear           remove the scheduled sale from every product and variant
 *   --dry-run         report what would change, write nothing
 *
 * Why a scheduled sale rather than a bulk price edit: this writes
 * `sale_price` with a window and leaves `price` untouched, so the regular
 * price is still there to be struck through, the markdown switches itself on
 * and off at the times given, and nothing has to be put back by hand
 * afterwards. A bulk "-55%" on `price` is lossy — restoring it means
 * multiplying back up and living with the rounding.
 *
 * Variants carry their own markdown because a sized product prices per
 * variant; a product-level sale price alone would not apply to any of them.
 *
 * Re-runnable: running it again overwrites the previous schedule.
 */
import { connect } from "./lib/mysql-env.mjs";

const args = process.argv.slice(2);
const flag = (name) => args.includes(`--${name}`);
const option = (name, fallback) => {
  const i = args.indexOf(`--${name}`);
  return i >= 0 && args[i + 1] ? args[i + 1] : fallback;
};

const clear = flag("clear");
const dryRun = flag("dry-run");
const categorySlug = option("category", null);

/** MySQL DATETIME in UTC, matching the app's connection timezone. */
const toSqlUtc = (value) => {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) {
    console.error(`Could not read the date "${value}". Use an ISO value such as 2026-12-02T00:00:00+04:00.`);
    process.exit(1);
  }
  return date.toISOString().slice(0, 19).replace("T", " ");
};

let percent = 0;
let from = null;
let until = null;

if (!clear) {
  percent = Number(option("percent", NaN));
  if (!Number.isFinite(percent) || percent < 1 || percent > 90) {
    console.error("Pass --percent between 1 and 90, or --clear to remove a scheduled sale.");
    process.exit(1);
  }
  from = toSqlUtc(option("from", new Date().toISOString()));
  const untilRaw = option("until", null);
  if (!untilRaw) {
    console.error("Pass --until: a sale with no end date is a price cut, not a sale.");
    process.exit(1);
  }
  until = toSqlUtc(untilRaw);
  if (until <= from) {
    console.error("--until must be after --from.");
    process.exit(1);
  }
}

const conn = await connect();

try {
  // Which products are in scope. Only sellable ones: a draft or archived
  // product does not need a sale price.
  let scope = "status = 'active'";
  const params = [];

  if (categorySlug) {
    // The category and everything beneath it, two levels deep — which is as
    // deep as this catalogue goes (Girls > Dresses).
    const [rows] = await conn.query(
      `SELECT id FROM categories WHERE slug = ?
       UNION SELECT c.id FROM categories c
         JOIN categories p ON c.parent_id = p.id WHERE p.slug = ?`,
      [categorySlug, categorySlug]
    );
    if (rows.length === 0) {
      console.error(`No category with slug "${categorySlug}".`);
      process.exit(1);
    }
    scope += ` AND category_id IN (${rows.map(() => "?").join(", ")})`;
    params.push(...rows.map((row) => row.id));
  }

  const [targets] = await conn.query(
    `SELECT id, name, price FROM products WHERE ${scope} ORDER BY name`,
    params
  );

  if (targets.length === 0) {
    console.log("No active products in scope. Nothing to do.");
    process.exit(0);
  }

  if (clear) {
    console.log(`\nClearing the scheduled sale on ${targets.length} products${dryRun ? " — dry run" : ""}\n`);
    if (!dryRun) {
      const ids = targets.map((t) => t.id);
      const list = ids.map(() => "?").join(", ");
      await conn.execute(
        `UPDATE products SET sale_price = NULL, sale_starts_at = NULL, sale_ends_at = NULL WHERE id IN (${list})`,
        ids
      );
      await conn.execute(
        `UPDATE product_variants SET sale_price = NULL WHERE product_id IN (${list})`,
        ids
      );
    }
    console.log(dryRun ? "Nothing was written.\n" : "Done. Regular prices are showing again.\n");
    process.exit(0);
  }

  const keep = (100 - percent) / 100;
  // Round to .95 below the discounted figure: a sale price of AED 49.95 reads
  // as a considered price, 49.9499999 reads as a bug.
  const salePrice = (price) => {
    const raw = Number(price) * keep;
    const rounded = Math.max(0.95, Math.floor(raw) - 0.05);
    // Never above the regular price, whatever the rounding did.
    return Number(Math.min(rounded, Number(price) - 0.05).toFixed(2));
  };

  console.log(
    `\n${percent}% off ${targets.length} products, ${from} to ${until} UTC${dryRun ? " — dry run" : ""}\n`
  );

  for (const product of targets.slice(0, dryRun ? 10 : targets.length)) {
    const sale = salePrice(product.price);
    if (dryRun) {
      console.log(`  ${product.name}: ${product.price} -> ${sale}`);
      continue;
    }

    await conn.execute(
      `UPDATE products SET sale_price = ?, sale_starts_at = ?, sale_ends_at = ? WHERE id = ?`,
      [sale, from, until, product.id]
    );

    // Each variant is marked down from its own price, so a differently priced
    // size is not given the product's discount by accident.
    const [variants] = await conn.query(
      "SELECT id, price FROM product_variants WHERE product_id = ?",
      [product.id]
    );
    for (const variant of variants) {
      await conn.execute("UPDATE product_variants SET sale_price = ? WHERE id = ?", [
        salePrice(variant.price),
        variant.id,
      ]);
    }
  }

  if (dryRun) {
    console.log(`\n  ... and ${Math.max(0, targets.length - 10)} more. Nothing was written.\n`);
  } else {
    console.log("\nDone. The markdown starts and ends on its own — no second run needed.");
    console.log("To end it early: node scripts/schedule-sale-mysql.mjs --clear\n");
  }
} catch (error) {
  console.error(`Failed: ${error.message}`);
  process.exitCode = 1;
} finally {
  await conn.end();
}
