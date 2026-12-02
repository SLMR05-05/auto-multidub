import { test, expect } from '@playwright/test';

const ADMIN = { email: 'admin@e2e.local', password: 'E2eTest123!' };
const VISITOR = { email: 'visitor@e2e.local', password: 'Visitor123!' };

const VISITOR_ROUTES = ['/', '/list', '/settings', '/tours', '/offline', '/profile', '/assistant', '/qr'];
const CMS_ROUTES = [
  '/cms/dashboard',
  '/cms/analytics/heatmap',
  '/cms/audio',
  '/cms/bus-stops',
  '/cms/devices',
  '/cms/languages',
  '/cms/login',
  '/cms/playback-logs',
  '/cms/poi',
  '/cms/publish',
  '/cms/qr-codes',
  '/cms/settings',
  '/cms/tours',
  '/cms/translations/matrix',
  '/cms/users',
];

async function audit(page: import('@playwright/test').Page) {
  return page.evaluate(() => {
    const visible = (el: Element) => {
      const rect = el.getBoundingClientRect();
      const style = getComputedStyle(el);
      return rect.width > 0 && rect.height > 0 && style.visibility !== 'hidden' && style.display !== 'none';
    };
    const nameOf = (el: Element) => {
      const aria = el.getAttribute('aria-label')?.trim();
      if (aria) return aria;
      const labelledBy = el.getAttribute('aria-labelledby');
      if (labelledBy) {
        const text = labelledBy.split(/\s+/).map((id) => document.getElementById(id)?.textContent ?? '').join(' ').trim();
        if (text) return text;
      }
      const title = el.getAttribute('title')?.trim();
      if (title) return title;
      const text = (el as HTMLElement).innerText?.trim();
      if (text) return text;
      const id = el.getAttribute('id');
      if (id) {
        const label = document.querySelector(`label[for="${CSS.escape(id)}"]`)?.textContent?.trim();
        if (label) return label;
      }
      const wrapping = el.closest('label')?.textContent?.trim();
      if (wrapping) return wrapping;
      return el.getAttribute('placeholder')?.trim() ?? '';
    };
    const issues: string[] = [];
    for (const el of document.querySelectorAll('button, a[href], input, select, textarea, [role="button"], [role="switch"]')) {
      if (!visible(el)) continue;
      if (!nameOf(el)) {
        issues.push(`unnamed ${el.tagName.toLowerCase()}${el.id ? '#' + el.id : ''}${el.className ? '.' + String(el.className).split(/\s+/).slice(0, 2).join('.') : ''}`);
      }
    }
    for (const img of document.querySelectorAll('img')) {
      if (!img.hasAttribute('alt')) issues.push(`img missing alt: ${img.getAttribute('src')?.slice(0, 60)}`);
    }
    const h1 = document.querySelectorAll('h1').length;
    if (h1 === 0) issues.push('no h1');
    if (h1 > 1) issues.push(`multiple h1 (${h1})`);
    return issues;
  });
}

test('cms mobile drawer', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/cms/login');
  await page.locator('#cms-email').fill(ADMIN.email);
  await page.locator('#cms-password').fill(ADMIN.password);
  await page.getByRole('button', { name: 'Đăng nhập hệ thống', exact: true }).click();
  await expect(page).toHaveURL(/\/cms\/dashboard/, { timeout: 20_000 });

  const sidebar = page.locator('#cms-sidebar');
  await expect(sidebar).not.toBeInViewport();
  await page.getByRole('button', { name: 'Mở menu quản trị' }).click();
  await expect(sidebar).toBeInViewport();
  await page.getByRole('link', { name: /Điểm thuyết minh/ }).click();
  await expect(page).toHaveURL(/\/cms\/poi/);
  await expect(sidebar).not.toBeInViewport();

  await page.goto('/cms/settings');
  await page.waitForTimeout(800);
  const clipped = await page.evaluate(() =>
    [...document.querySelectorAll('section')].filter((el) => el.scrollWidth > el.clientWidth + 1).length,
  );
  expect(clipped).toBe(0);
});

test('a11y audit of 22 routes', async ({ page, request }) => {
  test.setTimeout(5 * 60_000);
  await request.post('http://localhost:18080/api/v1/auth/register', { data: { ...VISITOR, fullName: 'E2E Visitor' } });
  await page.goto('/login');
  await page.locator('input[type=email]').fill(VISITOR.email);
  await page.locator('input[type=password]').fill(VISITOR.password);
  await page.getByRole('button', { name: 'Đăng nhập', exact: true }).click();
  await expect(page).not.toHaveURL(/\/login/, { timeout: 20_000 });

  for (const route of VISITOR_ROUTES) {
    await page.goto(route, { waitUntil: 'domcontentloaded' });
    await page.waitForTimeout(800);
    const issues = await audit(page);
    console.log(`A11Y ${route} ${issues.length ? JSON.stringify(issues) : 'OK'}`);
  }

  await page.goto('/cms/login');
  await page.locator('input[type=email]').fill(ADMIN.email);
  await page.locator('input[type=password]').fill(ADMIN.password);
  await page.getByRole('button', { name: 'Đăng nhập hệ thống', exact: true }).click();
  await expect(page).toHaveURL(/\/cms\/dashboard/, { timeout: 20_000 });

  for (const route of CMS_ROUTES) {
    await page.goto(route, { waitUntil: 'domcontentloaded' });
    await page.waitForTimeout(800);
    const issues = await audit(page);
    console.log(`A11Y ${route} ${issues.length ? JSON.stringify(issues) : 'OK'}`);
  }
});