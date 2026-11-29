import { test, expect } from '@playwright/test';

async function registerVisitor(page: any) {
  const email = `v+${Date.now()}@e2e.local`;
  await page.goto('/register');
  await page.locator('input[placeholder="Họ và tên"]').fill('Visitor E2E');
  await page.locator('input[type=email]').fill(email);
  await page.locator('input[type=password]').fill('Password123');
  await page.getByRole('button', { name: 'Tạo tài khoản' }).click();
  await page.waitForURL('/', { timeout: 30000 });
}

test('assistant page loads', async ({ page }) => {
  await page.route('https://*.tile.openstreetmap.org/**', (route) => route.fulfill({ contentType: 'image/png', body: Buffer.from('') }));
  await page.route('https://unpkg.com/**', (route) => route.fulfill({ body: '' }));
  await registerVisitor(page);
  await page.goto('/assistant');
  await expect(page.locator('body')).toBeVisible();
});

test('settings page loads', async ({ page }) => {
  await page.route('https://*.tile.openstreetmap.org/**', (route) => route.fulfill({ contentType: 'image/png', body: Buffer.from('') }));
  await page.route('https://unpkg.com/**', (route) => route.fulfill({ body: '' }));
  await registerVisitor(page);
  await page.goto('/settings');
  await expect(page.getByText('Cài đặt hệ thống')).toBeVisible();
});

test('offline page loads', async ({ page }) => {
  await page.route('https://*.tile.openstreetmap.org/**', (route) => route.fulfill({ contentType: 'image/png', body: Buffer.from('') }));
  await page.route('https://unpkg.com/**', (route) => route.fulfill({ body: '' }));
  await registerVisitor(page);
  await page.goto('/offline');
  await expect(page.getByText('Trung tâm tải Offline')).toBeVisible();
});
