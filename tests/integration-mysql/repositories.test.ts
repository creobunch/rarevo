/**
 * MySQL repositories against a real MySQL / MariaDB database.
 *
 * Runs only when MYSQL_TEST_URL is set, e.g.
 *   MYSQL_TEST_URL=mysql://root:devroot@127.0.0.1:3307/zevaa npm run test:mysql
 * The database must already have db/migrations applied (npm run db:migrate:mysql).
 * Every row this suite creates is removed again in afterAll.
 */
import { afterAll, beforeAll, describe, expect, it } from "vitest";

const url = process.env.MYSQL_TEST_URL;

describe.skipIf(!url)("MySQL repositories", () => {
  // Assigned in beforeAll, after the environment points at the test database.
  let F: typeof import("../../src/repositories/repository.factory").RepositoryFactory;
  let db: typeof import("../../src/lib/db/mysql");
  const run = Date.now().toString(36);
  const productIds: string[] = [];
  const userIds: string[] = [];
  const couponIds: string[] = [];

  const newProduct = (over: Record<string, unknown> = {}) => ({
    name: `Test Oud ${run}`,
    slug: `test-oud-${run}-${Math.random().toString(36).slice(2, 7)}`,
    sku: `T-${run}-${Math.random().toString(36).slice(2, 7)}`,
    price: 100,
    stock_quantity: 5,
    status: "active" as const,
    ...over,
  });

  beforeAll(async () => {
    process.env.DB_PROVIDER = "mysql";
    process.env.DATABASE_URL = url;
    db = await import("../../src/lib/db/mysql");
    F = (await import("../../src/repositories/repository.factory")).RepositoryFactory;
    F.clearOverrides();
  });

  afterAll(async () => {
    if (!db) return;
    if (productIds.length) await db.execute("DELETE FROM products WHERE id IN (?)", [productIds]);
    if (couponIds.length) await db.execute("DELETE FROM coupons WHERE id IN (?)", [couponIds]);
    if (userIds.length) {
      await db.execute("DELETE FROM orders WHERE user_id IN (?)", [userIds]);
      await db.execute("DELETE FROM carts WHERE user_id IN (?)", [userIds]);
      await db.execute("DELETE FROM users WHERE id IN (?)", [userIds]);
    }
    await db.execute("DELETE FROM orders WHERE order_number LIKE ?", [`T${run}%`]);
    await db.execute("DELETE FROM store_settings WHERE `key` LIKE ?", [`test_${run}%`]);
    await db.getPool().end();
  });

  async function makeUser(label: string) {
    const user = await F.getUserRepository().create({ email: `${label}.${run}@Example.com`, name: label, role: "customer" });
    userIds.push(user.id);
    return user;
  }

  it("saves a product with its children and reads it back in order", async () => {
    const repo = F.getProductRepository();
    const product = await repo.create({
      ...newProduct({ tags: ["oud", "unisex"], metadata: { notes: "amber" } }),
      images: [{ url: "/b.jpg", display_order: 1 }, { url: "/a.jpg", display_order: 0 }],
      options: [{ name: "Size", values: ["100ml", "50ml", "50ml"], position: 0 }],
      variants: [
        { sku: `V2-${run}`, price: 100, stock: 2, position: 1, attributes: { Size: "100ml" }, is_default: true },
        { sku: `V1-${run}`, price: 60, stock: 3, position: 0, attributes: { Size: "50ml" }, is_default: true },
      ],
    } as any);
    productIds.push(product.id);

    expect(product.tags).toEqual(["oud", "unisex"]);
    expect(product.metadata).toEqual({ notes: "amber" });
    expect(product.featured).toBe(false);
    expect(typeof product.created_at).toBe("string");
    expect(product.created_at).toMatch(/Z$/);
    expect(product.images!.map((i) => i.url)).toEqual(["/a.jpg", "/b.jpg"]);
    expect(product.images!.filter((i) => i.is_primary)).toHaveLength(1);
    expect(product.options![0].values).toEqual(["100ml", "50ml"]);
    expect(product.variants!.map((v) => v.sku)).toEqual([`V1-${run}`, `V2-${run}`]);
    // Only one default survives, as the Postgres unique index guaranteed.
    expect(product.variants!.filter((v) => v.is_default)).toHaveLength(1);
    expect(product.variants![0].attributes).toEqual({ Size: "50ml" });

    // Editing keeps real variant ids (the stock ledger references them).
    const keep = product.variants!.find((v) => v.sku === `V1-${run}`)!;
    const updated = await repo.update(product.id, { name: "Renamed", variants: [{ ...keep, stock: 9 }] } as any);
    expect(updated!.name).toBe("Renamed");
    expect(updated!.variants).toHaveLength(1);
    expect(updated!.variants![0].id).toBe(keep.id);
    expect(updated!.variants![0].stock).toBe(9);
  });

  it("lists only published products by default and filters, sorts and paginates", async () => {
    const repo = F.getProductRepository();
    const brand = `Brand-${run}`;
    const live = await repo.create(newProduct({ brand, price: 50, name: `Alpha ${run}` }));
    const draft = await repo.create(newProduct({ brand, status: "draft" }));
    const scheduled = await repo.create(newProduct({ brand, published_at: new Date(Date.now() + 86400000).toISOString() }));
    const pricey = await repo.create(newProduct({ brand, price: 500, name: `Zeta ${run}` }));
    productIds.push(live.id, draft.id, scheduled.id, pricey.id);

    const all = await repo.findAll({ brand });
    expect(all.items.map((p) => p.id).sort()).toEqual([live.id, pricey.id].sort());
    expect(all.total).toBe(2);

    const cheap = await repo.findAll({ brand, maxPrice: 100 });
    expect(cheap.items.map((p) => p.id)).toEqual([live.id]);

    const sorted = await repo.findAll({ brand, sortBy: "price_desc" });
    expect(sorted.items[0].id).toBe(pricey.id);

    const paged = await repo.findAll({ brand, limit: 1, page: 2, sortBy: "price_asc" });
    expect(paged.items.map((p) => p.id)).toEqual([pricey.id]);
    expect(paged.totalPages).toBe(2);

    const admin = await repo.findAll({ brand, status: "all" });
    expect(admin.total).toBe(4);

    // LIKE wildcards in a search are literal text, not patterns.
    expect((await repo.findAll({ brand, searchQuery: "%" })).total).toBe(0);
  });

  it("matches any of several brands and any of several price bands", async () => {
    const repo = F.getProductRepository();
    const [a, b, c] = [`BrandA-${run}`, `BrandB-${run}`, `BrandC-${run}`];
    const cheapA = await repo.create(newProduct({ brand: a, price: 40 }));
    const midB = await repo.create(newProduct({ brand: b, price: 150 }));
    const dearB = await repo.create(newProduct({ brand: b, price: 400 }));
    const cheapC = await repo.create(newProduct({ brand: c, price: 40 }));
    productIds.push(cheapA.id, midB.id, dearB.id, cheapC.id);

    const ids = async (params: Parameters<typeof repo.findAll>[0]) =>
      (await repo.findAll(params)).items.map((p) => p.id).sort();

    expect(await ids({ brands: [a, b] })).toEqual([cheapA.id, midB.id, dearB.id].sort());
    // Bands widen within themselves (cheap OR dear) and narrow against brands.
    expect(await ids({ brands: [a, b, c], priceRanges: [{ max: 100 }, { min: 300 }] })).toEqual(
      [cheapA.id, dearB.id, cheapC.id].sort()
    );
    expect(await ids({ brands: [b], priceRanges: [{ min: 100, max: 200 }] })).toEqual([midB.id]);
  });

  it("lists the products of every category under a parent and filters by concern tag", async () => {
    const repo = F.getProductRepository();
    const cats = F.getCategoryRepository();
    const department = await cats.create({ name: `Beauty ${run}`, slug: `beauty-${run}` });
    const parent = await cats.create({ name: `Skin ${run}`, slug: `skin-${run}`, parent_id: department.id });
    const child = await cats.create({ name: `Serums ${run}`, slug: `serums-${run}`, parent_id: parent.id });
    const brand = `BrandK-${run}`;
    const inParent = await repo.create(newProduct({ brand, category_id: parent.id, tags: ["Oil & Pores"] }));
    const inChild = await repo.create(newProduct({ brand, category_id: child.id, tags: ["Acne & Blemishes", "K-Beauty"] }));
    productIds.push(inParent.id, inChild.id);
    const ids = async (params: Parameters<typeof repo.findAll>[0]) =>
      (await repo.findAll({ brand, ...params })).items.map((p) => p.id).sort();
    try {
      expect(await ids({ categorySlug: parent.slug })).toEqual([inParent.id, inChild.id].sort());
      expect(await ids({ categorySlugs: [parent.slug] })).toEqual([inParent.id, inChild.id].sort());
      expect(await ids({ categorySlug: child.slug })).toEqual([inChild.id]);
      // Two levels down: the department lists both.
      expect(await ids({ categorySlug: department.slug })).toEqual([inParent.id, inChild.id].sort());
      expect(await ids({ categorySlugs: [department.slug] })).toEqual([inParent.id, inChild.id].sort());
      const tree = await cats.findAll();
      const top = tree.find((c) => c.id === department.id);
      expect(top?.subcategories?.[0]?.subcategories?.map((c) => c.id)).toEqual([child.id]);
      expect(await ids({ concerns: ["Acne & Blemishes"] })).toEqual([inChild.id]);
      expect(await ids({ concerns: ["Acne & Blemishes", "Oil & Pores"] })).toEqual([inParent.id, inChild.id].sort());
    } finally {
      await db.execute("DELETE FROM products WHERE id IN (?)", [[inParent.id, inChild.id]]);
      await db.execute("DELETE FROM categories WHERE id IN (?)", [[child.id, parent.id, department.id]]);
    }
  });

  it("reprices in bulk and clears a markdown that is no longer a discount", async () => {
    const repo = F.getProductRepository();
    const p = await repo.create(newProduct({ price: 100, sale_price: 90 }));
    productIds.push(p.id);
    await repo.bulkUpdate([p.id], { price_change_percent: -20 });
    const after = await repo.findById(p.id);
    expect(after!.price).toBe(80);
    expect(after!.sale_price).toBeNull();
  });

  it("duplicates a product as an unreviewed draft with no stock", async () => {
    const repo = F.getProductRepository();
    const p = await repo.create({ ...newProduct(), variants: [{ sku: `D-${run}`, price: 10, stock: 7, attributes: {} }] } as any);
    productIds.push(p.id);
    const copy = await repo.duplicate(p.id);
    productIds.push(copy!.id);
    expect(copy!.status).toBe("draft");
    expect(copy!.sku).toBe(`${p.sku}-COPY`);
    expect(copy!.variants![0].stock).toBe(0);
    expect(copy!.variants![0].id).not.toBe(p.variants![0].id);
  });

  it("never sells the last unit twice", async () => {
    const p = await F.getProductRepository().create(newProduct({ stock_quantity: 1 }));
    productIds.push(p.id);
    const inventory = F.getInventoryRepository();
    const results = await Promise.all(Array.from({ length: 5 }, () => inventory.decrementStockAtomic(p.id, 1)));
    expect(results.filter(Boolean)).toHaveLength(1);
    expect(await inventory.getStock(p.id)).toBe(0);
    const ledger = await inventory.getTransactions(p.id);
    expect(ledger.filter((t) => t.transaction_type === "sale")).toHaveLength(1);
  });

  it("keeps the product total equal to its variants after a stock count", async () => {
    const p = await F.getProductRepository().create({
      ...newProduct({ stock_quantity: 0 }),
      variants: [
        { sku: `S1-${run}`, price: 10, stock: 1, attributes: {} },
        { sku: `S2-${run}`, price: 10, stock: 2, attributes: {} },
      ],
    } as any);
    productIds.push(p.id);
    const inventory = F.getInventoryRepository();
    await inventory.setStock(p.id, p.variants![0].id, 6, "Stock count");
    expect(await inventory.getStock(p.id)).toBe(8);
    const [adjustment] = await inventory.getTransactions(p.id, 1);
    expect(adjustment.quantity_change).toBe(5);
  });

  it("records coupon use once per customer and counts it", async () => {
    const repo = F.getCouponRepository();
    const coupon = await repo.create({ code: ` save${run} `, discount_type: "percentage", discount_value: 10, product_ids: [] });
    couponIds.push(coupon.id);
    expect(coupon.code).toBe(`SAVE${run}`.toUpperCase());
    await expect(repo.create({ code: `SAVE${run}`, discount_type: "fixed", discount_value: 5 })).rejects.toThrow(/already exists/);

    const user = await makeUser("coupon");
    await repo.recordUsage(coupon.id, user.id);
    await expect(repo.recordUsage(coupon.id, user.id)).rejects.toThrow(/already used/);
    expect((await repo.findById(coupon.id))!.usage_count).toBe(1);
    expect(await repo.validateCouponForUser(coupon.id, user.id)).toBe(false);
  });

  it("merges a guest cart into the customer's cart at login", async () => {
    const p = await F.getProductRepository().create(newProduct());
    productIds.push(p.id);
    const carts = F.getCartRepository();
    const user = await makeUser("cart");
    const userCart = await carts.createCart({ userId: user.id });
    await carts.addItem(userCart.id, { product_id: p.id, quantity: 1 } as any);
    const token = `guest-${run}`;
    const guest = await carts.createCart({ guestToken: token });
    await carts.addItem(guest.id, { product_id: p.id, quantity: 2 } as any);

    const merged = await carts.mergeGuestCartToUser(token, user.id);
    expect(merged.items).toHaveLength(1);
    expect(merged.items[0].quantity).toBe(3);
    expect(merged.items[0].product!.id).toBe(p.id);
    expect(await carts.findByGuestToken(token)).toBeNull();
  });

  it("keeps each customer's addresses private to them", async () => {
    const repo = F.getAddressRepository();
    const owner = await makeUser("owner");
    const other = await makeUser("other");
    const address = await repo.create(owner.id, {
      type: "shipping", first_name: "A", last_name: "B", address_1: "1 St", city: "Dubai",
      state: "Dubai", postal_code: "00000", country: "AE", phone: "+971", is_default: false,
    } as any);
    expect(address.is_default).toBe(true); // first address becomes default

    expect(await repo.findById(other.id, address.id)).toBeNull();
    expect(await repo.findByUserId(other.id)).toEqual([]);
    expect(await repo.update(other.id, address.id, { city: "Hacked" })).toBeNull();
    expect(await repo.delete(other.id, address.id)).toBe(false);
    expect((await repo.findById(owner.id, address.id))!.city).toBe("Dubai");
  });

  it("creates orders with items and history, visible only to their owner", async () => {
    const p = await F.getProductRepository().create(newProduct());
    productIds.push(p.id);
    const orders = F.getOrderRepository();
    const owner = await makeUser("buyer");
    const other = await makeUser("nosy");
    const address = { type: "shipping", first_name: "A", last_name: "B", address_1: "1", city: "Dubai", state: "Dubai", postal_code: "0", country: "AE", phone: "1" };
    const order = await orders.createOrder(
      {
        order_number: `T${run}1`, user_id: owner.id, status: "pending", payment_status: "pending",
        subtotal: 100, discount_amount: 0, shipping_amount: 0, tax_amount: 5, total_amount: 105, currency: "AED",
        shipping_address: address as any, billing_address: address as any,
        shipping_method: { id: "std", title: "Standard", rate: 0 },
      },
      [{ product_id: p.id, product_name_snapshot: p.name, sku_snapshot: p.sku, price_snapshot: 100, quantity: 1, total_price: 100, attributes_snapshot: { Size: "100ml" } }]
    );
    expect(order.items![0].attributes_snapshot).toEqual({ Size: "100ml" });
    expect(order.shipping_method.title).toBe("Standard");
    expect(order.history).toHaveLength(1);

    await orders.updateOrderStatus(order.id, "paid", "Paid online");
    const payment = await orders.addPayment({ order_id: order.id, payment_provider: "manual", amount: 105, currency: "AED", status: "pending", payload: { a: 1 } });
    await orders.updatePaymentStatus(payment.id, "captured", "prov-1");

    const reloaded = await orders.findByOrderNumber(`T${run}1`);
    expect(reloaded!.status).toBe("paid");
    expect(reloaded!.history).toHaveLength(2);
    expect(reloaded!.payments![0].status).toBe("captured");
    expect(reloaded!.payments![0].payload).toEqual({ a: 1 });

    expect((await orders.findByUserId(owner.id)).map((o) => o.id)).toEqual([order.id]);
    expect(await orders.findByUserId(other.id)).toEqual([]);

    // A paid order now counts as social proof.
    const stats = await F.getMerchandisingRepository().getProductStats([p.id]);
    expect(stats.get(p.id)!.units_sold).toBe(1);
  });

  it("stores settings as JSON and ignores unknown section columns", async () => {
    const settings = F.getSettingsRepository();
    await settings.updateSetting(`test_${run}`, { currency: "AED", rate: 5 });
    await settings.updateSetting(`test_${run}`, { currency: "AED", rate: 7 });
    expect((await settings.getByKey(`test_${run}`))!.value).toEqual({ currency: "AED", rate: 7 });
  });

  it("never returns a password hash with a user and normalises email", async () => {
    const user = await makeUser("Mixed.Case");
    expect(user.email).toBe(`mixed.case.${run}@example.com`);
    expect(Object.keys(user)).not.toContain("password_hash");
  });

  it("filters by fragrance family, concentration and size, and sorts by name both ways", async () => {
    const repo = F.getProductRepository();
    const woody = await repo.create(newProduct({
      name: `A Woody ${run}`,
      metadata: { fragrance: { families: ["Woody", "Oriental"] }, specifications: { Concentration: "Extrait de Parfum", Size: "50ml" } },
    }));
    const citrus = await repo.create(newProduct({
      name: `B Citrus ${run}`,
      metadata: { fragrance: { families: ["Citrus"] }, specifications: { Concentration: "Eau de Parfum", Size: "100ml" } },
    }));
    productIds.push(woody.id, citrus.id);
    const ids = async (params: Record<string, unknown>) =>
      (await repo.findAll({ searchQuery: run, limit: 50, ...params })).items.map((p) => p.id);

    expect(await ids({ families: ["Woody"] })).toEqual([woody.id]);
    expect((await ids({ families: ["Woody", "Citrus"] })).sort()).toEqual([woody.id, citrus.id].sort());
    expect(await ids({ concentrations: ["Eau de Parfum"] })).toEqual([citrus.id]);
    expect(await ids({ sizes: ["50ml"] })).toEqual([woody.id]);
    expect(await ids({ families: ["Woody", "Citrus"], sortBy: "name_desc" })).toEqual([citrus.id, woody.id]);
    expect((await ids({ families: ["Woody", "Citrus"], sortBy: "bestselling" })).length).toBe(2);
  });

  it("stores enquiries and moves them through the inbox", async () => {
    const leads = F.getLeadRepository();
    const email = `enquiry.${run}@example.com`;
    await leads.createEnquiry({ type: "product_request", name: "Test", email, product_name: "Some Oud", quantity: 2, message: "hi" });
    const found = (await leads.listEnquiries({ status: "new" })).find((e) => e.email === email)!;
    expect(found.product_name).toBe("Some Oud");
    expect(await leads.setEnquiryStatus(found.id, "closed")).toBe(true);
    expect((await leads.listEnquiries({ status: "closed" })).some((e) => e.id === found.id)).toBe(true);
    await db.execute("DELETE FROM enquiries WHERE email = ?", [email]);
  });

  it("undoes a change-log entry only once", async () => {
    const log = F.getChangeLogRepository();
    const entry = await log.record({ entity_type: "product", entity_id: "x", entity_label: "X", action: "update", summary: "s", before_state: { a: 1 }, after_state: { a: 2 }, actor_email: "a@b.c", is_revert: false });
    expect(entry.before_state).toEqual({ a: 1 });
    await log.markReverted(entry.id);
    const first = (await log.findById(entry.id))!.reverted_at;
    await log.markReverted(entry.id);
    expect((await log.findById(entry.id))!.reverted_at).toBe(first);
    await db.execute("DELETE FROM admin_change_log WHERE id = ?", [entry.id]);
  });
});
