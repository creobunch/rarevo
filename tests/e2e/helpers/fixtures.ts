/**
 * Test data for the E2E specs, written straight to whichever backend the
 * store runs on (DB_PROVIDER): Supabase via the service-role client, or MySQL.
 */
import { randomUUID } from 'node:crypto';
import { createClient } from '@supabase/supabase-js';
import mysql from 'mysql2/promise';
import { hashPassword } from '../../../src/lib/auth/password';

const usesMySql = () => (process.env.DB_PROVIDER || 'supabase').trim().toLowerCase() === 'mysql';

function supabase() {
  return createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.SUPABASE_SERVICE_ROLE_KEY!, {
    auth: { autoRefreshToken: false, persistSession: false },
  });
}

async function withMySql<T>(fn: (conn: mysql.Connection) => Promise<T>): Promise<T> {
  const url = process.env.DATABASE_URL;
  const conn = url?.startsWith('mysql')
    ? await mysql.createConnection({ uri: url, timezone: 'Z' })
    : await mysql.createConnection({
        host: process.env.DB_HOST,
        port: Number(process.env.DB_PORT || 3306),
        user: process.env.DB_USER,
        password: process.env.DB_PASSWORD,
        database: process.env.DB_NAME,
        timezone: 'Z',
      });
  try {
    return await fn(conn);
  } finally {
    await conn.end();
  }
}

/** A confirmed account that can sign in straight away. Returns its id. */
export async function createUser(user: { email: string; password: string; name: string; role?: string }): Promise<string> {
  const role = user.role ?? 'customer';
  if (usesMySql()) {
    const id = randomUUID();
    const hash = await hashPassword(user.password);
    await withMySql((c) =>
      c.query('INSERT INTO users (id, email, name, role, password_hash) VALUES (?, ?, ?, ?, ?)', [
        id, user.email.toLowerCase(), user.name, role, hash,
      ])
    );
    return id;
  }
  const db = supabase();
  const { data, error } = await db.auth.admin.createUser({
    email: user.email,
    password: user.password,
    email_confirm: true,
    user_metadata: { name: user.name },
  });
  if (error || !data?.user) throw error ?? new Error('User was not created');
  await db.from('users').upsert({ id: data.user.id, email: user.email, name: user.name, role });
  return data.user.id;
}

export async function deleteUser(id: string): Promise<void> {
  if (usesMySql()) {
    await withMySql((c) => c.query('DELETE FROM users WHERE id = ?', [id]));
    return;
  }
  const db = supabase();
  await db.from('users').delete().eq('id', id);
  await db.auth.admin.deleteUser(id).catch(() => {});
}

export async function createProduct(product: {
  name: string; slug: string; sku: string; price: number; stock_quantity: number; featured?: boolean;
}): Promise<void> {
  if (usesMySql()) {
    await withMySql((c) =>
      c.query(
        `INSERT INTO products (id, name, slug, sku, price, stock_quantity, featured, status, description, short_description, published_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, 'active', '', '', UTC_TIMESTAMP(3))`,
        [randomUUID(), product.name, product.slug, product.sku, product.price, product.stock_quantity, product.featured ?? false]
      )
    );
    return;
  }
  const { error } = await supabase().from('products').insert({ ...product, status: 'active' });
  if (error) throw error;
}

/**
 * Removes a product a spec created, matched only by the slug that spec
 * generated. Deleted outright unless an order line references it; then it is
 * archived instead, because order_items.product_id is ON DELETE SET NULL and a
 * delete would silently unlink the order history. Either way the fixture
 * leaves the storefront, sitemap and Merchant feed.
 */
export async function removeProduct(slug: string): Promise<void> {
  if (usesMySql()) {
    await withMySql(async (c) => {
      const [products] = await c.query('SELECT id FROM products WHERE slug = ?', [slug]);
      const id = (products as { id: string }[])[0]?.id;
      if (!id) return;
      const [ordered] = await c.query('SELECT 1 FROM order_items WHERE product_id = ? LIMIT 1', [id]);
      await ((ordered as unknown[]).length > 0
        ? c.query("UPDATE products SET status = 'archived' WHERE id = ?", [id])
        : c.query('DELETE FROM products WHERE id = ?', [id]));
    });
    return;
  }
  const db = supabase();
  const { data: product, error } = await db.from('products').select('id').eq('slug', slug).maybeSingle();
  if (error) throw error;
  if (!product) return;
  const { count, error: countError } = await db
    .from('order_items')
    .select('id', { count: 'exact', head: true })
    .eq('product_id', product.id);
  if (countError) throw countError;
  const { error: removeError } = count
    ? await db.from('products').update({ status: 'archived' }).eq('id', product.id)
    : await db.from('products').delete().eq('id', product.id);
  if (removeError) throw removeError;
}

export async function ensureFeaturedSection(): Promise<void> {
  if (usesMySql()) {
    await withMySql(async (c) => {
      const [rows] = await c.query("SELECT id FROM homepage_sections WHERE section_type = 'featured_products'");
      if ((rows as unknown[]).length === 0) {
        await c.query(
          `INSERT INTO homepage_sections (id, section_type, title, content, settings, display_order, is_enabled)
           VALUES (?, 'featured_products', 'Featured', '{}', '{}', 1, 1)`,
          [randomUUID()]
        );
      }
    });
    return;
  }
  const db = supabase();
  const { data: sections } = await db.from('homepage_sections').select('id').eq('section_type', 'featured_products');
  if (!sections || sections.length === 0) {
    await db.from('homepage_sections').insert({
      section_type: 'featured_products',
      title: 'Featured',
      display_order: 1,
      is_enabled: true,
    });
  }
}
