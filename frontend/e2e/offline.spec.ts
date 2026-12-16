import { test, expect, type APIRequestContext, type Page } from '@playwright/test';
import fs from 'node:fs';
import path from 'node:path';

const api = 'http://localhost:18080/api/v1';
const audioFile = path.resolve(__dirname, '../../audio/poi_1_vi.mp3');

async function apiToken(request: APIRequestContext) {
  const response = await request.post(`${api}/auth/login`, {
    data: { email: 'admin@e2e.local', password: 'E2eTest123!' },
  });
  expect(response.ok()).toBeTruthy();
  return `Bearer ${(await response.json()).token}`;
}

async function login(page: Page) {
  await page.route('https://*.tile.openstreetmap.org/**', (route) =>
    route.fulfill({ contentType: 'image/png', body: Buffer.from('') }));
  await page.route('https://unpkg.com/**', (route) => route.fulfill({ body: '' }));
  await page.goto('/cms/login');
  await page.locator('input[type=email]').fill('admin@e2e.local');
  await page.locator('input[type=password]').fill('E2eTest123!');
  await page.getByRole('button', { name: 'Đăng nhập hệ thống', exact: true }).click();
  await expect(page).toHaveURL(/\/cms\/dashboard/);
}

test('downloaded offline package serves audio with the network disabled', async ({ page, context, request }) => {
  test.setTimeout(180_000);
  const token = await apiToken(request);
  const name = `POI offline ${Date.now()}`;
  const created = await request.post(`${api}/admin/pois/editor`, {
    headers: { Authorization: token },
    data: {
      poi: { name, latitude: 10.7681, longitude: 106.7052, radiusMeters: 50, priority: 3 },
      translations: { vi: { name, description: 'Mô tả offline', ttsScript: 'Kịch bản offline' } },
    },
  });
  expect(created.ok()).toBeTruthy();
  const poiId = (await created.json()).poi.id as number;
  const audio = await request.post(`${api}/admin/pois/${poiId}/audio?lang=vi`, {
    headers: { Authorization: token },
    multipart: { file: { name: 'offline.mp3', mimeType: 'audio/mpeg', buffer: fs.readFileSync(audioFile) } },
  });
  expect(audio.ok()).toBeTruthy();

  const published = await request.post(`${api}/admin/publish`, {
    headers: { Authorization: token }, data: { poiIds: [poiId] },
  });
  expect(published.ok()).toBeTruthy();
  const version = (await published.json()).dataVersion as number;

  let pkg: { name: string; languageCode: string; dataVersion: number } | undefined;
  await expect.poll(async () => {
    const packages = await (await request.get(`${api}/admin/offline-packages`, {
      headers: { Authorization: token },
    })).json() as Array<{ name: string; languageCode: string; dataVersion: number; status: string }>;
    pkg = packages.find((item) => item.dataVersion === version && item.status === 'READY');
    return packages.filter((item) => item.dataVersion === version && item.status === 'READY').length;
  }, { timeout: 60_000 }).toBe(7);
  expect(pkg).toBeTruthy();

  await login(page);
  await page.goto('/offline');
  await page.evaluate(() => navigator.serviceWorker.ready);
  if (!(await page.evaluate(() => Boolean(navigator.serviceWorker.controller)))) {
    await page.reload();
  }
  const row = page.locator('li', { hasText: pkg!.name });
  await expect(row).toBeVisible();
  await row.getByRole('button', { name: 'Tải gói', exact: true }).click();
  await expect(row.getByText(/Đã tải ·/)).toBeVisible({ timeout: 90_000 });
  await page.evaluate(() => navigator.serviceWorker.ready);

  const cached = await page.evaluate(async () => {
    const names = (await caches.keys()).filter((item) => item.startsWith('offline-pkg-'));
    const keys = names.length ? await (await caches.open(names[0])).keys() : [];
    const audio = keys.find((key) => key.url.endsWith('.mp3'));
    return { names, files: keys.length, audioUrl: audio?.url ?? null };
  });
  expect(cached.names.length).toBeGreaterThan(0);
  expect(cached.files).toBeGreaterThan(0);
  expect(cached.audioUrl).toContain('.mp3');

  await context.setOffline(true);
  const offline = await page.evaluate(async (audioUrl) => {
    const basename = audioUrl!.split('/').pop()!;
    const cachedResponse = await (await caches.open((await caches.keys()).find((n) => n.startsWith('offline-pkg-'))!)).match(audioUrl!);
    const response = await fetch(`/api/v1/media/${basename}`);
    const body = await response.arrayBuffer();
    return {
      online: navigator.onLine,
      cacheBytes: cachedResponse ? (await cachedResponse.blob()).size : 0,
      responseOk: response.ok,
      responseBytes: body.byteLength,
    };
  }, cached.audioUrl);
  expect(offline.online).toBe(false);
  expect(offline.cacheBytes).toBeGreaterThan(0);
  expect(offline.responseOk).toBe(true);
  expect(offline.responseBytes).toBeGreaterThan(0);
});
