import { test, expect, type Page, type APIRequestContext } from '@playwright/test';
import fs from 'node:fs';
import path from 'node:path';

const API = 'http://localhost:18080';
const ADMIN = { email: 'admin@e2e.local', password: 'E2eTest123!' };
const VISITOR = { email: 'visitor@e2e.local', password: 'Visitor123!', fullName: 'E2E Visitor' };
const OUT_DIR = path.join(process.cwd(), '.taste-skill', 'sweep');
const AUDIO_PATH = path.resolve(process.cwd(), '../audio/poi_1_vi.mp3');

type RouteResult = {
  route: string;
  group: 'visitor' | 'cms';
  status: 'PASS' | 'FAIL';
  consoleErrors: string[];
  pageErrors: string[];
  failedResponses: string[];
  overflow: { desktop: number; mobile: number };
  notes: string[];
};

const VISITOR_ROUTES = [
  { route: '/', label: 'Bản đồ' },
  { route: '/list', label: 'Danh sách điểm' },
  { route: '/poi/{poi}', label: 'Chi tiết điểm' },
  { route: '/settings', label: 'Cài đặt du khách' },
  { route: '/tours', label: 'Danh sách tour' },
  { route: '/offline', label: 'Gói offline' },
  { route: '/profile', label: 'Hồ sơ du khách' },
  { route: '/assistant', label: 'Trợ lý Voice AI' },
  { route: '/qr', label: 'Quét QR' },
  { route: '/q/{qr}', label: 'QR landing' },
];

const CMS_ROUTES = [
  { route: '/cms', label: 'CMS root' },
  { route: '/cms/dashboard', label: 'Dashboard' },
  { route: '/cms/analytics/heatmap', label: 'Heatmap' },
  { route: '/cms/audio', label: 'Audio' },
  { route: '/cms/bus-stops', label: 'Trạm dừng' },
  { route: '/cms/devices', label: 'Thiết bị' },
  { route: '/cms/languages', label: 'Ngôn ngữ' },
  { route: '/cms/login', label: 'CMS login' },
  { route: '/cms/playback-logs', label: 'Playback logs' },
  { route: '/cms/poi', label: 'POI' },
  { route: '/cms/publish', label: 'Xuất bản' },
  { route: '/cms/qr-codes', label: 'QR codes' },
  { route: '/cms/settings', label: 'Cài đặt CMS' },
  { route: '/cms/tours', label: 'Tour CMS' },
  { route: '/cms/translations/matrix', label: 'Ma trận bản dịch' },
  { route: '/cms/users', label: 'Người dùng' },
];

async function apiLogin(api: APIRequestContext) {
  const response = await api.post(`${API}/api/v1/auth/login`, { data: ADMIN });
  expect(response.ok()).toBeTruthy();
  const body = await response.json();
  return { Authorization: `Bearer ${body.token}`, 'Content-Type': 'application/json' };
}

async function seed(api: APIRequestContext) {
  const headers = await apiLogin(api);
  const suffix = String(Date.now()).slice(-6);
  const poiName = `E2E Sweep POI ${suffix}`;
  const poiDisplayName = `Điểm quét giao diện ${suffix}`;
  const tourName = `E2E Tour ${suffix}`;
  const qrLabel = `E2E QR ${suffix}`;

  await api.post(`${API}/api/v1/auth/register`, { data: VISITOR });

  const poiRes = await api.post(`${API}/api/v1/admin/pois`, {
    headers,
    data: {
      name: poiName,
      latitude: 10.7626,
      longitude: 106.7045,
      radiusMeters: 80,
      priority: 4,
      cooldownMinutes: 5,
    },
  });
  expect(poiRes.ok()).toBeTruthy();
  const poi = await poiRes.json();

  const translationRes = await api.put(`${API}/api/v1/admin/pois/${poi.id}/translations/vi`, {
    headers,
    data: {
      name: poiDisplayName,
      description: 'POI seed cho vòng kiểm tra giao diện.',
      ttsScript: 'Xin chào. Đây là bài thuyết minh kiểm tra giao diện.',
    },
  });
  expect(translationRes.ok()).toBeTruthy();

  const audioRes = await api.post(`${API}/api/v1/admin/pois/${poi.id}/audio?lang=vi`, {
    headers: { Authorization: headers.Authorization },
    multipart: {
      file: { name: 'sweep.mp3', mimeType: 'audio/mpeg', buffer: fs.readFileSync(AUDIO_PATH) },
    },
  });
  expect(audioRes.ok()).toBeTruthy();

  const published = await api.post(`${API}/api/v1/admin/publish`, {
    headers,
    data: { poiIds: [poi.id] },
  });
  expect(published.ok()).toBeTruthy();
  expect((await published.json()).publishedCount).toBe(1);

  const qrRes = await api.post(`${API}/api/v1/admin/qr-codes`, {
    headers,
    data: { poiId: poi.id, label: qrLabel },
  });
  expect(qrRes.ok()).toBeTruthy();
  const qr = await qrRes.json();

  const tourRes = await api.post(`${API}/api/v1/admin/tours`, {
    headers,
    data: { name: tourName, description: 'Tour seed cho kiểm tra giao diện.' },
  });
  expect(tourRes.ok()).toBeTruthy();
  const tour = await tourRes.json();
  const tourPois = await api.put(`${API}/api/v1/admin/tours/${tour.id}/pois`, {
    headers,
    data: { poiIds: [poi.id] },
  });
  expect(tourPois.ok()).toBeTruthy();
  const tourPublished = await api.post(`${API}/api/v1/admin/tours/${tour.id}/publish`, { headers });
  expect(tourPublished.ok()).toBeTruthy();
  const tourVersion = (await tourPublished.json()).version as number;

  // Publishing audio makes the backend build offline packages (tour publish also bumps the version).
  let packageName = '';
  await expect.poll(async () => {
    const response = await api.get(`${API}/api/v1/admin/offline-packages`, { headers });
    if (!response.ok()) return 0;
    const packages = await response.json() as Array<{ name: string; status: string; languageCode: string; dataVersion: number }>;
    const ready = packages.filter((item) => item.status === 'READY'
      && item.languageCode === 'vi' && item.dataVersion === tourVersion);
    if (ready[0]) packageName = ready[0].name;
    return ready.length;
  }, { timeout: 60_000 }).toBeGreaterThan(0);
  expect(packageName).not.toBe('');

  return {
    poiId: poi.id as number,
    poiName,
    poiDisplayName,
    tourName,
    qrCode: qr.code as string,
    qrLabel,
    packageName,
  };
}

function ignoreConsole(text: string) {
  return (
    text.includes('favicon') ||
    text.includes('tile.openstreetmap.org') ||
    text.includes('unpkg.com') ||
    text.includes('Download the React DevTools')
  );
}

async function measureOverflow(page: Page) {
  return page.evaluate(() => {
    const doc = document.documentElement;
    return Math.max(0, doc.scrollWidth - doc.clientWidth);
  });
}

type Seeded = Awaited<ReturnType<typeof seed>>;

function expectedText(route: string, seeded: Seeded) {
  const map: Record<string, string> = {
    '/': seeded.poiDisplayName,
    '/list': seeded.poiDisplayName,
    '/poi/{poi}': seeded.poiDisplayName,
    '/settings': 'Cài đặt trải nghiệm',
    '/tours': seeded.tourName,
    '/offline': seeded.packageName,
    '/profile': VISITOR.email,
    '/assistant': 'Trợ lý Voice AI',
    '/qr': 'Mở điểm thuyết minh bằng mã QR',
    '/cms': 'Tổng quan tham quan',
    '/cms/dashboard': 'Tổng quan tham quan',
    '/cms/analytics/heatmap': 'Bản đồ nhiệt và luồng di chuyển',
    '/cms/audio': 'Kho Audio Thu Sẵn',
    '/cms/bus-stops': 'Quản lý Phường & Trạm dừng Xe buýt',
    '/cms/devices': 'Quản lý Thiết bị Truy cập',
    '/cms/languages': 'Quản lý Danh mục Ngôn ngữ Hệ thống',
    '/cms/login': 'Chào mừng trở lại',
    '/cms/playback-logs': 'Nhật ký phát (Playback Log)',
    '/cms/poi': 'Quản lý Điểm thuyết minh',
    '/cms/publish': 'Xuất bản dữ liệu tham quan',
    '/cms/qr-codes': 'Quản lý Mã QR',
    '/cms/settings': 'Cài đặt hệ thống (P1–P10)',
    '/cms/tours': 'Quản lý Tuyến Tour Tham quan',
    '/cms/translations/matrix': 'Ma trận độ phủ Ngôn ngữ & Bản dịch',
    '/cms/users': 'Quản trị Tài khoản Nhân sự',
  };
  if (route.startsWith('/q/')) return seeded.poiDisplayName;
  return map[route];
}

async function exercise(page: Page, route: string, seeded: Seeded, notes: string[]) {
  const button = (name: RegExp) => page.getByRole('button', { name }).first();

  if (route === '/settings') {
    const autoPlay = page.getByRole('switch', { name: /Tự động phát/ }).first();
    const before = await autoPlay.getAttribute('aria-checked');
    await autoPlay.click();
    await expect(autoPlay).toHaveAttribute('aria-checked', before === 'true' ? 'false' : 'true');
    await autoPlay.click();
    await page.selectOption('#gps-mode', 'ACCURATE');
    await page.selectOption('#radius-multiplier', '1.5');
    notes.push('toggle autoPlay + đổi GPS mode + hệ số bán kính');
  } else if (route === '/tours') {
    await expect(page.getByText(seeded.tourName, { exact: false }).first()).toBeVisible();
    await page.getByRole('link', { name: /Bắt đầu tour/ }).first().click();
    await expect(page).toHaveURL(/\/poi\/\d+/, { timeout: 15_000 });
    await page.goBack();
    await expect(page.getByText(seeded.tourName, { exact: false }).first()).toBeVisible();
    await page.getByRole('button', { name: /Lộ trình/ }).first().click();
    await expect(page.getByRole('dialog')).toBeVisible();
    await page.getByRole('button', { name: 'Đóng' }).click();
    await expect(page.getByRole('dialog')).toBeHidden();
    notes.push('mở tour → POI, mở/đóng bản đồ lộ trình');
  } else if (route === '/offline') {
    const row = page.locator('li').filter({ hasText: seeded.packageName }).first();
    await expect(row).toBeVisible({ timeout: 20_000 });
    const download = row.getByRole('button', { name: /Tải gói/ });
    await download.click();
    await expect(row.getByText(/Đã tải ·/)).toBeVisible({ timeout: 90_000 });
    notes.push('tải gói offline + lưu IndexedDB/cache');
  } else if (route === '/profile') {
    await expect(page.getByText(VISITOR.email)).toBeVisible();
    await expect(page.getByText('Lịch sử tham quan')).toBeVisible();
    notes.push('hồ sơ + lịch sử hiển thị đúng tài khoản');
  } else if (route === '/assistant') {
    const input = page.locator('input[type="text"]').first();
    await input.fill('Có món ăn nào ngon?');
    await input.press('Enter');
    await expect(page.getByText(/Gợi ý: khu vực Quận 4/)).toBeVisible({ timeout: 20_000 });
    await page.getByRole('tab', { name: /Phiên dịch/ }).click();
    await page.getByRole('button', { name: /Nói câu tiếng Việt/ }).click();
    await expect(page.getByText('How much does this dish cost?')).toBeVisible();
    await page.getByRole('tab', { name: /^Hỏi đáp$/ }).click();
    notes.push('gửi câu hỏi có trả lời + dịch mẫu 2 chiều');
  } else if (route === '/qr') {
    await expect(page.locator('#qr-code')).toBeVisible();
    notes.push('scanner + form nhập mã hiển thị');
  } else if (route.startsWith('/q/')) {
    await expect(page).toHaveURL(/\/poi\/\d+/, { timeout: 20_000 });
    await expect(page.getByRole('heading', { level: 1, name: seeded.poiDisplayName }).first()).toBeVisible();
    notes.push(`QR tự mở POI: ${new URL(page.url()).pathname}`);
  } else if (route === '/cms') {
    await expect(page).toHaveURL(/\/cms\/dashboard/, { timeout: 15_000 });
    notes.push('redirect /cms → /cms/dashboard');
  } else if (route === '/cms/dashboard') {
    await expect(page.getByText('Tổng lượt nghe')).toBeVisible();
    await expect(page.getByText('Tổng thiết bị')).toBeVisible();
    notes.push('KPI tổng lượt nghe + thiết bị hiển thị');
  } else if (route === '/cms/analytics/heatmap') {
    await page.locator('select').first().selectOption('30');
    await page.waitForTimeout(500);
    await expect(page.getByText(/Các ô có ít hơn|Chưa có dữ liệu đạt ngưỡng/).first()).toBeVisible();
    notes.push('đổi khoảng thời gian 30 ngày, dữ liệu nhiệt render');
  } else if (route === '/cms/audio') {
    const poiOption = page.locator('select[aria-label="POI nhận audio"] option').filter({ hasText: seeded.poiName });
    await expect(poiOption).toHaveCount(1, { timeout: 15_000 });
    notes.push('audio seed xuất hiện trong danh sách POI');
  } else if (route === '/cms/bus-stops') {
    await button(/Thêm Trạm Xe Buýt Mới/).click();
    await expect(page.getByText('Đăng ký Trạm Dừng Mới')).toBeVisible();
    await button(/^Hủy$/).click();
    await expect(page.getByText('Đăng ký Trạm Dừng Mới')).toBeHidden();
    notes.push('mở/đóng modal tạo trạm');
  } else if (route === '/cms/devices') {
    await expect(page.getByText('Tổng thiết bị')).toBeVisible();
    await button(/Làm mới/).click();
    await page.waitForTimeout(500);
    notes.push('KPI thiết bị + làm mới danh sách');
  } else if (route === '/cms/languages') {
    await expect(page.getByText('Tiếng Việt').first()).toBeVisible();
    await button(/Thêm ngôn ngữ mới/).click();
    const modalHeading = page.getByRole('heading', { name: 'Thêm ngôn ngữ', exact: true });
    await expect(modalHeading).toBeVisible();
    await page.locator('form').filter({ hasText: 'Thêm ngôn ngữ' }).locator('button[type=button]').first().click();
    await expect(modalHeading).toBeHidden();
    notes.push('danh sách ngôn ngữ + mở/đóng modal');
  } else if (route === '/cms/login') {
    await expect(page.locator('input[type=email]')).toBeVisible();
    await expect(page.getByRole('button', { name: /Đăng nhập hệ thống/ })).toBeVisible();
    notes.push('form đăng nhập CMS hiển thị');
  } else if (route === '/cms/playback-logs') {
    const option = page.locator('select').first().locator('option').filter({ hasText: seeded.poiName });
    await expect(option).toHaveCount(1, { timeout: 15_000 });
    notes.push('bộ lọc POI có dữ liệu seed');
  } else if (route === '/cms/poi') {
    await expect(page.getByText(seeded.poiName, { exact: false }).first()).toBeVisible();
    await page.getByRole('link', { name: /Tạo điểm POI mới/ }).click();
    await expect(page).toHaveURL(/\/cms\/poi\/editor/, { timeout: 15_000 });
    await expect(page.getByText('Tạo điểm POI mới').first()).toBeVisible();
    await page.goBack();
    await expect(page.getByText(seeded.poiName, { exact: false }).first()).toBeVisible();
    notes.push('danh sách POI + mở form tạo mới');
  } else if (route === '/cms/publish') {
    await page.locator('select[aria-label="Trạng thái xuất bản"]').selectOption('ALL');
    await expect(page.getByText(seeded.poiName, { exact: false }).first()).toBeVisible({ timeout: 15_000 });
    await button(/Tải lại/).click();
    await expect(page.getByText(seeded.poiName, { exact: false }).first()).toBeVisible({ timeout: 15_000 });
    notes.push('lọc tất cả + tải lại danh sách xuất bản');
  } else if (route === '/cms/qr-codes') {
    await expect(page.getByText(seeded.qrLabel, { exact: false }).first()).toBeVisible();
    await button(/Tạo Mã QR Mới/).click();
    await expect(page.getByText('Tạo Mã QR Mới').first()).toBeVisible();
    await button(/^Hủy$/).click();
    notes.push('danh sách QR seed + mở/đóng modal tạo');
  } else if (route === '/cms/settings') {
    await expect(page.getByText('data_version')).toBeVisible();
    const inputs = page.locator('input:not([disabled])');
    expect(await inputs.count()).toBeGreaterThan(0);
    notes.push('nhóm cấu hình P1–P10 + input chỉnh sửa');
  } else if (route === '/cms/tours') {
    await expect(page.getByText(seeded.tourName, { exact: false }).first()).toBeVisible();
    await button(/Tạo Tour Mới/).click();
    await expect(page.getByText('Tạo Tour Mới').first()).toBeVisible();
    await button(/Hủy bỏ/).click();
    notes.push('danh sách tour seed + mở/đóng modal tạo');
  } else if (route === '/cms/translations/matrix') {
    await expect(page.getByText(seeded.poiName, { exact: false }).first()).toBeVisible();
    await page.getByRole('button', { name: new RegExp(seeded.poiName) }).first().click();
    await expect(page.getByRole('dialog')).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(page.getByRole('dialog')).toBeHidden();
    notes.push('ma trận chứa POI seed + mở/đóng chi tiết ô');
  } else if (route === '/cms/users') {
    await expect(page.getByText(VISITOR.email)).toBeVisible();
    await button(/Thêm User/).click();
    await expect(page.getByText('Thêm người dùng')).toBeVisible();
    await button(/^Hủy$/).click();
    await expect(page.getByText('Thêm người dùng')).toBeHidden();
    notes.push('danh sách user seed + mở/đóng modal tạo');
  }
}

test.describe.configure({ mode: 'serial' });

test('UI sweep: 26 routes desktop + mobile, navigation and interactions', async ({ page, request }) => {
  test.setTimeout(15 * 60_000);
  fs.mkdirSync(OUT_DIR, { recursive: true });

  const seeded = await seed(request);
  const results: RouteResult[] = [];
  const consoleErrors: string[] = [];
  const pageErrors: string[] = [];
  const failedResponses: string[] = [];

  page.on('console', (msg) => {
    if (msg.type() === 'error') consoleErrors.push(msg.text().slice(0, 6000));
  });
  page.on('pageerror', (error) => pageErrors.push(error.message.slice(0, 1500)));
  page.on('response', (response) => {
    if (!response.url().startsWith(API)) return;
    if (response.status() >= 400) {
      failedResponses.push(`${response.status()} ${response.url().replace(API, '')}`);
    }
  });

  const resetCollectors = () => {
    consoleErrors.length = 0;
    pageErrors.length = 0;
    failedResponses.length = 0;
  };

  // Visitor login first: /api/v1/user/** is USER-only, so admin gets 403.
  await page.goto('/login', { waitUntil: 'domcontentloaded' });
  await page.locator('input[type=email]').fill(VISITOR.email);
  await page.locator('input[type=password]').fill(VISITOR.password);
  await page.getByRole('button', { name: 'Đăng nhập', exact: true }).click();
  await expect(page).not.toHaveURL(/\/login/, { timeout: 20_000 });

  async function check(route: string, group: 'visitor' | 'cms', label: string) {
    const target = route.replace('{qr}', seeded.qrCode).replace('{poi}', String(seeded.poiId));
    const only = (process.env.SWEEP_ONLY ?? '').split(',').map((s) => s.trim()).filter(Boolean);
    if (only.length && !only.some((prefix) => target.startsWith(prefix))) return;
    const notes: string[] = [];
    resetCollectors();
    await page.waitForTimeout(300);
    const safeName = `${group}${target.replace(/[^a-z0-9]+/gi, '_')}`;

    try {
      await page.setViewportSize({ width: 1440, height: 1000 });
      await page.goto(target, { waitUntil: 'domcontentloaded' });

      const expected = expectedText(route, seeded);
      if (route.startsWith('/q/')) {
        await expect(page).toHaveURL(/\/poi\/\d+/, { timeout: 20_000 });
        await expect(page.getByRole('heading', { level: 1, name: expected }).first()).toBeVisible({ timeout: 20_000 });
      } else {
        await expect(page.getByText(expected, { exact: false }).and(page.locator(':visible')).first()).toBeVisible({ timeout: 20_000 });
      }
      notes.push(`nội dung: ${expected}`);

      await exercise(page, route, seeded, notes);

      await page.screenshot({ path: path.join(OUT_DIR, `${safeName}-1440.png`), fullPage: true, caret: 'initial' });
      const desktopOverflow = await measureOverflow(page);

      await page.setViewportSize({ width: 390, height: 844 });
      await page.goto(target, { waitUntil: 'domcontentloaded' });
      if (route.startsWith('/q/')) {
        await expect(page).toHaveURL(/\/poi\/\d+/, { timeout: 20_000 });
        await expect(page.getByRole('heading', { level: 1, name: expected }).first()).toBeVisible({ timeout: 20_000 });
      } else {
        await expect(page.getByText(expected, { exact: false }).and(page.locator(':visible')).first()).toBeVisible({ timeout: 20_000 });
      }
      await page.waitForTimeout(400);
      await page.screenshot({ path: path.join(OUT_DIR, `${safeName}-390.png`), fullPage: true, caret: 'initial' });
      const mobileOverflow = await measureOverflow(page);

      const realConsole = consoleErrors.filter((text) => !ignoreConsole(text));
      const status = realConsole.length === 0 && pageErrors.length === 0 && failedResponses.length === 0
        && desktopOverflow <= 1 && mobileOverflow <= 1
        ? 'PASS'
        : 'FAIL';

      results.push({
        route: target,
        group,
        status,
        consoleErrors: [...realConsole],
        pageErrors: [...pageErrors],
        failedResponses: [...failedResponses],
        overflow: { desktop: desktopOverflow, mobile: mobileOverflow },
        notes: [`${label} · ${notes.join(' · ')}`],
      });
      console.log(`[${status}] ${group} ${target} overflow d=${desktopOverflow} m=${mobileOverflow} console=${realConsole.length} page=${pageErrors.length} http=${failedResponses.join(',')}`);
    } catch (error) {
      await page.screenshot({ path: path.join(OUT_DIR, `${safeName}-FAIL-1440.png`), fullPage: true, caret: 'initial' }).catch(() => undefined);
      const expected = expectedText(route, seeded);
      const expectedCount = await page.getByText(expected, { exact: false }).count().catch(() => -1);
      const headingText = await page.locator('h1').allTextContents().catch(() => []);
      const expectedVisible = await page.getByText(expected, { exact: false }).filter({ visible: true }).count().catch(() => -1);
      notes.push(`debug expected="${expected}" count=${expectedCount} visible=${expectedVisible} h1=${JSON.stringify(headingText)}`);
      const realConsole = consoleErrors.filter((text) => !ignoreConsole(text));
      results.push({
        route: target,
        group,
        status: 'FAIL',
        consoleErrors: [...realConsole],
        pageErrors: [...pageErrors],
        failedResponses: [...failedResponses],
        overflow: { desktop: -1, mobile: -1 },
        notes: [`${label} · ${notes.join(' · ')} · url=${page.url()} · lỗi: ${(error instanceof Error ? error.message : String(error)).slice(0, 1800)}`],
      });
      console.log(`[FAIL] ${group} ${target} exception: ${error instanceof Error ? error.message.split('\n')[0] : error}`);
    }
  }

  for (const { route, label } of VISITOR_ROUTES) await check(route, 'visitor', label);

  // CMS login for admin-only routes.
  await page.goto('/cms/login', { waitUntil: 'domcontentloaded' });
  await page.locator('input[type=email]').fill(ADMIN.email);
  await page.locator('input[type=password]').fill(ADMIN.password);
  await page.getByRole('button', { name: 'Đăng nhập hệ thống', exact: true }).click();
  await expect(page).toHaveURL(/\/cms\/dashboard/, { timeout: 20_000 });

  for (const { route, label } of CMS_ROUTES) await check(route, 'cms', label);

  fs.writeFileSync(path.join(OUT_DIR, 'results.json'), JSON.stringify(results, null, 2));

  const failed = results.filter((item) => item.status === 'FAIL');
  console.log(`\nSWEEP SUMMARY: ${results.length} routes, ${results.length - failed.length} PASS, ${failed.length} FAIL`);
  for (const item of failed) {
    console.log(` - ${item.route}: http=${JSON.stringify(item.failedResponses)} console=${JSON.stringify(item.consoleErrors)} page=${JSON.stringify(item.pageErrors)} overflow=${JSON.stringify(item.overflow)} notes=${JSON.stringify(item.notes)}`);
  }
  expect(results.length).toBe(26);
});
