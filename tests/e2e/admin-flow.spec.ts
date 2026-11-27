import { test, expect } from '@playwright/test';
import { createUser, removeProduct } from './helpers/fixtures';

test.describe('E2E Admin Flow', () => {
  let adminEmail: string;
  let adminPass = 'admin123';

  test.beforeAll(async () => {
    // Inject deterministic admin data
    adminEmail = `admin_${Date.now()}@example.com`;
    await createUser({ email: adminEmail, password: adminPass, name: 'E2E Admin', role: 'admin' });
  });

  // Slugs of products the test saved through the admin UI. Without this every
  // run (and every retry) leaves a live "New Admin Product" on the storefront.
  const createdProductSlugs: string[] = [];
  test.afterEach(async () => {
    for (const slug of createdProductSlugs.splice(0)) await removeProduct(slug);
  });

  test('Admin can login, view dashboard, and create a product', async ({ page }) => {
    // 1. Admin login
    await page.goto('/login');
    await page.fill('input[name="email"]', adminEmail);
    await page.fill('input[name="password"]', adminPass);
    await page.getByRole('button', { name: /^Sign In$/i }).click();

    // 2. View dashboard
    // When successful, login redirects to /account or whatever is in URL. Let's go to admin explicitly.
    await page.waitForURL(/\/account|\/admin/);
    await page.goto('/admin');
    await expect(page.getByText(/Merchant Overview/i)).toBeVisible();

    // 3. Create a product
    await page.goto('/admin/products/new');

    const pName = `New Admin Product ${Date.now()}`;
    await page.fill('input[name="name"]', pName);

    const slug = `new-admin-product-${Date.now()}`;
    createdProductSlugs.push(slug);
    await page.fill('input[name="slug"]', slug);

    await page.fill('input[name="short_description"]', 'Test short description for admin product');
    await page.fill('textarea[name="description"]', 'Test description for admin product');
    await page.fill('input[name="price"]', '199.99');
    await page.fill('input[name="sku"]', `SKU-${Date.now()}`);
    await page.fill('input[name="stock_quantity"]', '100');

    // Since we do not have an actual bucket for images in tests maybe, we can skip file upload
    // or upload a fake file if the test environment supports it.
    // We'll skip file upload for hermetic test stability and just save.

    await page.getByRole('button', { name: /Save Product/i }).first().click();

    // Wait for success and exact redirect to the products list
    await page.waitForURL('**/admin/products', { timeout: 15000 });

    // Bypass Next.js client-side router cache to ensure we see the latest database state
    await page.reload();

    await expect(page.getByText(pName)).toBeVisible();
  });
});
