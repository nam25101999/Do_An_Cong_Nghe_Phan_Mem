import { adminTest as test, audit, expect } from './helpers';

const PUBLIC = ['/', '/login', '/register', '/khong-co-trang-nay'];
const PRIVATE = ['/dashboard', '/play', '/arena', '/daily', '/endless', '/friends', '/leaderboard', '/leaderboard?tab=rating', '/tournaments', '/achievements', '/profile/minhanh', '/settings', '/admin'];
const SIZES = [[320, 640], [375, 812], [820, 1180], [1440, 900]] as const;

test.use({ contextOptions: { reducedMotion: 'reduce' } });
const sizes = async (page: Parameters<typeof audit>[0], name: string) => { const found: string[] = []; for (const [width, height] of SIZES) { await page.setViewportSize({ width, height }); found.push(...await audit(page, name, { axe: width === 375 || width === 1440 })); } expect(found).toEqual([]); };

for (const path of PUBLIC) test(`giao diện ${path}`, async ({ page }) => { await page.goto(path); await sizes(page, path); });
test.describe('đã đăng nhập', () => {
  test.use({ storageState: ({ admin }, use) => use(admin) });
  for (const path of PRIVATE) test(`giao diện ${path}`, async ({ page }) => { await page.goto(path); await sizes(page, path); });
});
