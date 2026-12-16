import { test, expect } from '@playwright/test';

test('visitor register, login, profile and logout', async ({ page }) => {
  await page.route('https://*.tile.openstreetmap.org/**', (route) => route.fulfill({ contentType: 'image/png', body: Buffer.from('') }));
  await page.route('https://unpkg.com/**', (route) => route.fulfill({ body: '' }));

  const email = `visitor+${Date.now()}@e2e.local`;
  await page.goto('/register');
  await page.getByLabel('Họ và tên').fill('Visitor E2E');
  await page.locator('input[type=email]').fill(email);
  await page.locator('input[type=password]').fill('Password123');
  await page.getByRole('button', { name: 'Tạo tài khoản' }).click();
  await expect(page).toHaveURL('/', { timeout: 30000 });

  await page.goto('/profile');
  await expect(page.getByText(email)).toBeVisible({ timeout: 30000 });

  await page.getByRole('button', { name: 'Đăng xuất' }).click();
  await expect(page).toHaveURL(/\/login/, { timeout: 30000 });
});

test('guest can browse app pages but profile requires login', async ({ page }) => {
  await page.route('https://*.tile.openstreetmap.org/**', (route) => route.fulfill({ contentType: 'image/png', body: Buffer.from('') }));
  await page.route('https://unpkg.com/**', (route) => route.fulfill({ body: '' }));

  const email = `guard+${Date.now()}@e2e.local`;
  await page.goto('/register');
  await page.getByLabel('Họ và tên').fill('Guard E2E');
  await page.locator('input[type=email]').fill(email);
  await page.locator('input[type=password]').fill('Password123');
  await page.getByRole('button', { name: 'Tạo tài khoản' }).click();
  await expect(page).toHaveURL('/', { timeout: 30000 });

  await page.goto('/profile');
  await page.getByRole('button', { name: 'Đăng xuất' }).click();
  await expect(page).toHaveURL(/\/login/, { timeout: 30000 });

  // Guest browsing: non-account pages stay open without a session.
  await page.goto('/settings');
  await expect(page).toHaveURL(/\/settings/, { timeout: 30000 });
  await expect(page.getByRole('heading', { name: 'Cài đặt trải nghiệm' })).toBeVisible();
  await page.goto('/list');
  await expect(page).toHaveURL(/\/list/, { timeout: 30000 });

  // Account-bound page (profile, favorites, history) requires login.
  await page.goto('/profile');
  await expect(page).toHaveURL(/\/login\?callbackUrl=%2Fprofile/, { timeout: 30000 });
  await page.locator('input[type=email]').fill(email);
  await page.locator('input[type=password]').fill('Password123');
  await page.getByRole('button', { name: 'Đăng nhập' }).click();
  await expect(page).toHaveURL(/\/profile/, { timeout: 30000 });
  await expect(page.getByText(email)).toBeVisible();
});

test('poi and qr guest previews stay public', async ({ page }) => {
  await page.route('https://*.tile.openstreetmap.org/**', (route) => route.fulfill({ contentType: 'image/png', body: Buffer.from('') }));
  await page.route('https://unpkg.com/**', (route) => route.fulfill({ body: '' }));

  await page.goto('/poi/999999');
  await expect(page).toHaveURL(/\/poi\/999999/, { timeout: 30000 });

  await page.goto('/q/E2EGUEST1');
  await expect(page).toHaveURL(/\/q\/E2EGUEST1/, { timeout: 30000 });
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
  await page.getByRole('tab', { name: 'Nhật ký kiểm toán' }).click();
  await expect(page.getByRole('heading', { name: 'Nhật ký kiểm toán (Audit Log)' })).toBeVisible();
});
