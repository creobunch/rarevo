#!/usr/bin/env node
/**
 * Import a product catalog CSV (and optional photos) into the MySQL store.
 *
 *   npm run catalog:import:mysql -- --csv <file.csv> [options]
 *
 * Options
 *   --images <dir>            photos named <SKU>-<n>.<ext> or <slug>-<n>.<ext>
 *                             (n = gallery order, 1 = primary); copied into
 *                             STORAGE_DIR and served from /media
 *   --category-column <name>  CSV column holding the category name (default
 *                             "category"); missing categories are created
 *   --specs <a,b,c>           CSV columns shown as product specifications
 *   --currency <XXX>          price currency (default AED)
 *   --dry-run                 report what would change, write nothing
 *
 * Columns: sku, name, slug, price (or price_<currency>), and optionally brand,
 * cost (or cost_<currency>), stock, barcode, status, short_description,
 * description, seo_title, seo_description, tags (comma separated),
 * weight_grams, featured (yes/no), compare_at_price,
 * parent_category (the category's parent, created when missing), and
 * sizes ("2-3Y:6, 3-4Y:6", optionally Name:stock:price, the same grammar as
 * the admin spreadsheet import). Sizes become a Size option and one variant
 * each, SKU <sku>-<size>; the product's stock is their sum.
 *
 * Re-runnable: products are matched by SKU and updated in place. Stock is only
 * set when a product is first created, so a re-import never overwrites stock
 * that has since moved through sales or admin edits.
 */
import { randomUUID } from "node:crypto";
import { copyFileSync, existsSync, mkdirSync, readdirSync, readFileSync, statSync } from "node:fs";
import { extname, join, resolve } from "node:path";
import { connect } from "./lib/mysql-env.mjs";

const args = process.argv.slice(2);
const flag = (name) => args.includes(`--${name}`);
const option = (name, fallback) => {
  const i = args.indexOf(`--${name}`);
  return i >= 0 && args[i + 1] ? args[i + 1] : fallback;
};

const csvPath = option("csv");
if (!csvPath) {
  console.error("Usage: npm run catalog:import:mysql -- --csv <file.csv> [--images <dir>] [--dry-run]");
  process.exit(1);
}
const DRY_RUN = flag("dry-run");
const imagesDir = option("images");
const categoryColumn = option("category-column", "category");
const specColumns = option("specs", "").split(",").map((s) => s.trim()).filter(Boolean);
const currency = option("currency", "AED").toUpperCase();
const IMAGE_EXT = new Set([".jpg", ".jpeg", ".png", ".webp", ".avif"]);
const SAFE_KEY = /^[a-zA-Z0-9][a-zA-Z0-9._-]{0,199}$/;

/** RFC 4180 CSV: quoted fields may hold commas, quotes ("") and newlines. */
function parseCsv(text) {
  const rows = [];
  let row = [], field = "", quoted = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (quoted) {
      if (c === '"' && text[i + 1] === '"') { field += '"'; i++; }
      else if (c === '"') quoted = false;
      else field += c;
    } else if (c === '"') quoted = true;
    else if (c === ",") { row.push(field); field = ""; }
    else if (c === "\n" || c === "\r") {
      if (c === "\r" && text[i + 1] === "\n") i++;
      row.push(field); rows.push(row); row = []; field = "";
    } else field += c;
  }
  if (field || row.length) { row.push(field); rows.push(row); }
  const [header, ...body] = rows.filter((r) => r.some((v) => v.trim()));
  return body.map((r) => Object.fromEntries(header.map((h, i) => [h.trim(), (r[i] ?? "").trim()])));
}

const slugify = (value) => value.toLowerCase().normalize("NFKD").replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "");
const titleCase = (value) => value.replace(/\b\w/g, (c) => c.toUpperCase());
const num = (value) => (value === "" || value == null ? null : Number(value));

const rows = parseCsv(readFileSync(csvPath, "utf8").replace(/^﻿/, ""));
const lower = currency.toLowerCase();
const problems = [];
const products = rows.map((r, i) => {
  const p = {
    sku: r.sku,
    name: r.name,
    slug: r.slug || slugify(r.name || ""),
    price: num(r.price ?? r[`price_${lower}`]),
    cost: num(r.cost ?? r[`cost_${lower}`]),
    stock: num(r.stock) ?? 0,
    status: ["draft", "active", "archived", "out_of_stock"].includes(r.status) ? r.status : "draft",
    brand: r.brand || null,
    barcode: r.barcode || null,
    short_description: r.short_description || "",
    description: r.description || "",
    seo_title: r.seo_title || null,
    seo_description: r.seo_description || null,
    tags: (r.tags || "").split(",").map((t) => t.trim()).filter(Boolean),
    weight_grams: num(r.weight_grams),
    featured: /^(yes|true|1)$/i.test(r.featured || ""),
    compare_at_price: num(r.compare_at_price),
    sizes: (r.sizes || "").split(",").map((t) => t.trim()).filter(Boolean).map((entry) => {
      const [name, stock, price] = entry.split(":").map((v) => v.trim());
      return { name, stock: num(stock) ?? 0, price: num(price) };
    }),
    category: r[categoryColumn] ? titleCase(r[categoryColumn]) : null,
    parent: r.parent_category ? titleCase(r.parent_category) : null,
    specifications: Object.fromEntries(
      specColumns.filter((c) => r[c]).map((c) => [titleCase(c.replace(/_/g, " ")), r[c]])
    ),
  };
  if (!p.sku || !p.name || !p.slug) problems.push(`row ${i + 2}: sku, name and slug are required`);
  if (p.price == null || !(p.price >= 0)) problems.push(`row ${i + 2} (${p.sku}): invalid price`);
  if (!Number.isInteger(p.stock) || p.stock < 0) problems.push(`row ${i + 2} (${p.sku}): invalid stock`);
  for (const size of p.sizes) {
    if (!size.name || !Number.isInteger(size.stock) || size.stock < 0) problems.push(`row ${i + 2} (${p.sku}): invalid size "${size.name}"`);
  }
  if (p.sizes.length) p.stock = p.sizes.reduce((sum, size) => sum + size.stock, 0);
  return p;
});
for (const key of ["sku", "slug"]) {
  const seen = new Set();
  for (const p of products) {
    if (seen.has(p[key])) problems.push(`duplicate ${key} ${p[key]}`);
    seen.add(p[key]);
  }
}
if (problems.length) {
  console.error(`Refusing to import:\n  ${problems.join("\n  ")}`);
  process.exit(1);
}

/** Photos by lowercase SKU or slug, in gallery order. */
const photos = new Map();
if (imagesDir) {
  for (const file of readdirSync(imagesDir)) {
    const ext = extname(file).toLowerCase();
    const m = file.slice(0, -ext.length).match(/^(.*?)(?:-(\d+))?$/);
    if (!IMAGE_EXT.has(ext) || !SAFE_KEY.test(file) || !m) continue;
    const list = photos.get(m[1].toLowerCase()) ?? [];
    list.push({ file, order: Number(m[2] ?? 1) });
    photos.set(m[1].toLowerCase(), list);
  }
  for (const list of photos.values()) list.sort((a, b) => a.order - b.order);
}

const storageDir = process.env.STORAGE_DIR?.trim() ? resolve(process.env.STORAGE_DIR.trim()) : null;
if (imagesDir && !storageDir && !DRY_RUN) {
  console.error("Set STORAGE_DIR to the folder the store serves uploads from (outside the app directory).");
  process.exit(1);
}

const conn = await connect();
const counts = { created: 0, updated: 0, photos: 0, withoutPhotos: 0, categories: 0 };
try {
  const [catRows] = await conn.query("SELECT id, slug FROM categories");
  const categoryIds = new Map(catRows.map((c) => [c.slug, c.id]));
  const [existingRows] = await conn.query("SELECT id, sku FROM products");
  const existing = new Map(existingRows.map((p) => [p.sku, p.id]));

  if (!DRY_RUN) await conn.beginTransaction();

  // Parents first, so a child can point at its parent.
  const parentOf = new Map(products.filter((p) => p.category && p.parent).map((p) => [p.category, p.parent]));
  const names = [...new Set([...parentOf.values(), ...products.map((p) => p.category).filter(Boolean)])];
  for (const name of names) {
    const slug = slugify(name);
    const parentId = parentOf.has(name) ? categoryIds.get(slugify(parentOf.get(name))) ?? null : null;
    if (categoryIds.has(slug)) {
      if (parentId && !DRY_RUN) await conn.query("UPDATE categories SET parent_id = ? WHERE id = ?", [parentId, categoryIds.get(slug)]);
      continue;
    }
    const id = randomUUID();
    if (!DRY_RUN) await conn.query("INSERT INTO categories (id, name, slug, parent_id) VALUES (?, ?, ?, ?)", [id, name, slug, parentId]);
    categoryIds.set(slug, id);
    counts.categories++;
  }

  for (const p of products) {
    const fields = {
      name: p.name, slug: p.slug, price: p.price, cost_price: p.cost, currency, status: p.status,
      brand: p.brand, barcode: p.barcode, short_description: p.short_description, description: p.description,
      seo_title: p.seo_title, seo_description: p.seo_description, tags: JSON.stringify(p.tags),
      weight_grams: p.weight_grams, category_id: p.category ? categoryIds.get(slugify(p.category)) : null,
      featured: p.featured, compare_at_price: p.compare_at_price,
      metadata: JSON.stringify({ specifications: p.specifications }),
    };
    let id = existing.get(p.sku);
    if (id) {
      counts.updated++;
      if (!DRY_RUN) await conn.query("UPDATE products SET ? WHERE id = ?", [fields, id]);
    } else {
      id = randomUUID();
      counts.created++;
      if (!DRY_RUN) {
        await conn.query("INSERT INTO products SET ?", [{
          ...fields, id, sku: p.sku, stock_quantity: p.stock,
          published_at: p.status === "active" ? new Date() : null,
        }]);
      }
    }

    if (p.sizes.length && !DRY_RUN) {
      // Variants are rebuilt from the sheet, keeping the stock of a size that
      // already exists so a re-import never resets sold-through counts.
      const [current] = await conn.query("SELECT sku, stock FROM product_variants WHERE product_id = ?", [id]);
      const stockBySku = new Map(current.map((v) => [v.sku, v.stock]));
      await conn.query("DELETE FROM product_options WHERE product_id = ?", [id]);
      await conn.query("INSERT INTO product_options (id, product_id, name, `values`, position) VALUES (?, ?, 'Size', ?, 0)", [
        randomUUID(), id, JSON.stringify(p.sizes.map((size) => size.name)),
      ]);
      await conn.query("DELETE FROM product_variants WHERE product_id = ?", [id]);
      for (const [i, size] of p.sizes.entries()) {
        const sku = `${p.sku}-${slugify(size.name).toUpperCase()}`;
        await conn.query("INSERT INTO product_variants SET ?", [{
          id: randomUUID(), product_id: id, sku, price: size.price ?? p.price,
          compare_at_price: p.compare_at_price, stock: stockBySku.get(sku) ?? size.stock,
          attributes: JSON.stringify({ Size: size.name }), is_active: 1, is_default: i === 0 ? 1 : 0, position: i,
        }]);
      }
      const [[{ total }]] = await conn.query("SELECT COALESCE(SUM(stock), 0) AS total FROM product_variants WHERE product_id = ?", [id]);
      await conn.query("UPDATE products SET stock_quantity = ? WHERE id = ?", [total, id]);
    }

    const list = photos.get(p.sku.toLowerCase()) ?? photos.get(p.slug.toLowerCase()) ?? [];
    if (!list.length) { counts.withoutPhotos++; continue; }
    counts.photos += list.length;
    if (DRY_RUN) continue;
    mkdirSync(storageDir, { recursive: true });
    await conn.query("DELETE FROM product_images WHERE product_id = ?", [id]);
    for (const [i, photo] of list.entries()) {
      const source = join(imagesDir, photo.file);
      const target = join(storageDir, photo.file);
      if (!existsSync(target) || statSync(target).size !== statSync(source).size) copyFileSync(source, target);
      await conn.query(
        "INSERT INTO product_images (id, product_id, url, alt_text, display_order, is_primary) VALUES (?, ?, ?, ?, ?, ?)",
        [randomUUID(), id, `/media/${photo.file}`, p.name.slice(0, 255), i, i === 0]
      );
    }
  }

  if (!DRY_RUN) await conn.commit();
} catch (error) {
  if (!DRY_RUN) await conn.rollback();
  throw error;
} finally {
  await conn.end();
}

console.log(`${DRY_RUN ? "[dry run] " : ""}${products.length} products: ${counts.created} created, ${counts.updated} updated; ` +
  `${counts.categories} new categories; ${counts.photos} photos; ${counts.withoutPhotos} products without photos.`);
