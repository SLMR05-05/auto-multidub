import { test, expect, type Page } from '@playwright/test';

const pixel = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+/l9sAAAAASUVORK5CYII=', 'base64');

async function login(page: Page) {
  await page.route('https://*.tile.openstreetmap.org/**', (route) =>
    route.fulfill({ contentType: 'image/png', body: pixel }));
  await page.route('https://unpkg.com/**', (route) => route.fulfill({ body: '' }));
  await page.goto('/cms/login');
  await page.locator('input[type=email]').fill('admin@e2e.local');
  await page.locator('input[type=password]').fill('E2eTest123!');
  await page.getByRole('button', { name: 'Đăng nhập hệ thống', exact: true }).click();
  await expect(page).toHaveURL(/\/cms\/dashboard/);
}

test('CMS language create, toggle and delete persist through the API', async ({ page }) => {
  await login(page);
  await page.goto('/cms/languages');
  await page.getByRole('button', { name: 'Thêm ngôn ngữ mới', exact: true }).click();
  const suffix = String(Date.now()).slice(-6);
  const code = 'de';
  const name = `E2E Language ${suffix}`;
  await page.locator('input[placeholder="Mã (vi, en, fr...)"]').fill(code);
  await page.locator('input[placeholder="Tên tiếng Anh"]').fill(name);
  await page.locator('input[placeholder="Tên bản địa"]').fill(`E2E Native ${suffix}`);
  await page.getByRole('button', { name: 'Tạo', exact: true }).click();

  const row = page.locator('tr', { hasText: name });
  await expect(row).toBeVisible();
  await row.getByRole('button').first().click();
  await expect(row.getByText('Tạm ẩn', { exact: true })).toBeVisible();

  page.once('dialog', (dialog) => dialog.accept());
  await row.getByRole('button', { name: 'Xóa', exact: true }).click();
  await expect(page.locator('tr', { hasText: code })).toHaveCount(0);
});

test('heatmap filters by hour and weekday without errors', async ({ page }) => {
  await login(page);
  await page.goto('/cms/analytics/heatmap');
  await expect(page.getByRole('heading', { name: 'Bản đồ nhiệt và luồng di chuyển' })).toBeVisible();
  const selects = page.locator('select');
  await selects.nth(1).selectOption('10');
  await selects.nth(2).selectOption('12');
  await selects.nth(3).selectOption('1');
  await expect(selects.nth(1)).toHaveValue('10');
  await expect(selects.nth(3)).toHaveValue('1');
  await expect(page.getByRole('alert').filter({ hasText: 'Không tải được bản đồ nhiệt' })).toHaveCount(0);
  await expect(page.getByRole('heading', { name: 'Điểm nghe nhiều nhất' })).toBeVisible();
  await page.getByRole('button', { name: 'Thiết bị GPS' }).click();
  await expect(page.getByText('Chưa có dữ liệu đạt ngưỡng trong khoảng này.')).toBeVisible();
});
