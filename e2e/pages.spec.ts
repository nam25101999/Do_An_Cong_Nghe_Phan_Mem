import { audit, expect, PASSWORD, test as base } from './helpers';

// Đăng nhập quản trị một lần cho mỗi tiến trình test, vì tài khoản này mở được mọi trang.
const test = base.extend<object, { admin: string }>({
  admin: [async ({ playwright }, use, info) => {
    const file = info.project.outputDir + `/admin-${info.workerIndex}.json`, api = await playwright.request.newContext({ baseURL: 'http://127.0.0.1:5183', extraHTTPHeaders: { 'x-forwarded-for': `10.9.9.${info.workerIndex + 1}` } });
    expect((await api.post('/api/auth/login', { data: { email: 'admin@brainarena.local', password: PASSWORD } })).status()).toBe(200);
    await api.storageState({ path: file }); await api.dispose(); await use(file);
  }, { scope: 'worker' }],
});
const PUBLIC = ['/', '/login', '/register', '/khong-co-trang-nay'];
const PRIVATE = ['/dashboard', '/play', '/arena', '/daily', '/leaderboard', '/leaderboard?tab=rating', '/tournaments', '/achievements', '/profile/minhanh', '/settings', '/admin'];
const SIZES = [[320, 640], [375, 812], [820, 1180], [1440, 900]] as const;

test.use({ contextOptions: { reducedMotion: 'reduce' } });
const sizes = async (page: Parameters<typeof audit>[0], name: string) => { const found: string[] = []; for (const [width, height] of SIZES) { await page.setViewportSize({ width, height }); found.push(...await audit(page, name, { axe: width === 375 || width === 1440 })); } expect(found).toEqual([]); };

for (const path of PUBLIC) test(`giao diện ${path}`, async ({ page }) => { await page.goto(path); await sizes(page, path); });
test.describe('đã đăng nhập', () => {
  test.use({ storageState: ({ admin }, use) => use(admin) });
  for (const path of PRIVATE) test(`giao diện ${path}`, async ({ page }) => { await page.goto(path); await sizes(page, path); });
});
