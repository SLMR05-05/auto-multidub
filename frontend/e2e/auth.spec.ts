import { test, expect } from '@playwright/test';

test('visitor register, login, profile and logout', async ({ page }) => {
  await page.route('https://*.tile.openstreetmap.org/**', (route) => route.fulfill({ contentType: 'image/png', body: Buffer.from('') }));
  await page.route('https://unpkg.com/**', (route) => route.fulfill({ body: '' }));

  const email = `visitor+${Date.now()}@e2e.local`;
  await page.goto('/register');
  await page.locator('input[placeholder="Họ và tên"]').fill('Visitor E2E');
  await page.locator('input[type=email]').fill(email);
  await page.locator('input[type=password]').fill('Password123');
  await page.getByRole('button', { name: 'Tạo tài khoản' }).click();
  await expect(page).toHaveURL('/', { timeout: 30000 });

  await page.goto('/profile');
  await expect(page.getByText(email)).toBeVisible({ timeout: 30000 });

  await page.getByRole('button', { name: 'Đăng xuất' }).click();
  await expect(page).toHaveURL(/\/login/, { timeout: 30000 });
});

test('cms audit log page loads', async ({ page }) => {
  await page.route('https://*.tile.openstreetmap.org/**', (route) => route.fulfill({ contentType: 'image/png', body: Buffer.from('') }));
  await page.route('https://unpkg.com/**', (route) => route.fulfill({ body: '' }));
  await page.goto('/cms/login');
  await page.locator('input[type=email]').fill('admin@e2e.local');
  await page.locator('input[type=password]').fill('E2eTest123!');
  await page.getByRole('button', { name: 'Đăng nhập' }).click();
  await expect(page).toHaveURL(/\/cms\/dashboard/);
  await page.goto('/cms/users');
  await expect(page.getByRole('heading', { name: 'Nhật ký kiểm toán (Audit Log)' })).toBeVisible();
});
