import AxeBuilder from '@axe-core/playwright';
import { expect, test as base, type Browser, type Page } from '@playwright/test';

// Mọi test đều hỏng nếu trang báo lỗi JavaScript.
// eslint-disable-next-line no-empty-pattern -- Playwright bắt buộc tham số đầu là một mẫu tách đối tượng
export const test = base.extend<{ noErrors: void }>({ extraHTTPHeaders: async ({}, use) => use(address()), noErrors: [async ({ page }, use) => { const errors: string[] = []; page.on('pageerror', e => errors.push(e.message)); await use(); expect(errors).toEqual([]); }, { auto: true }] });
export { expect };
export const PASSWORD = 'mat-khau-chi-de-test';
// Đăng nhập quản trị một lần cho mỗi tiến trình test, vì tài khoản này mở được mọi trang.
export const adminTest = test.extend<object, { admin: string }>({
  admin: [async ({ playwright }, use, info) => {
    const file = info.project.outputDir + `/admin-${info.workerIndex}.json`, api = await playwright.request.newContext({ baseURL: 'http://127.0.0.1:5183', extraHTTPHeaders: { 'x-forwarded-for': `10.9.9.${info.workerIndex + 1}` } });
    expect((await api.post('/api/auth/login', { data: { email: 'admin@brainarena.local', password: PASSWORD } })).status()).toBe(200);
    await api.storageState({ path: file }); await api.dispose(); await use(file);
  }, { scope: 'worker' }],
});
let n = 0;
export async function register(page: Page, displayName = 'Người Thử') {
  const username = `e${Date.now().toString(36)}${process.pid.toString(36)}${n++}`.slice(-20);
  await page.goto('/register');
  await page.getByLabel('Tên hiển thị').fill(displayName);
  await page.getByLabel('Tên đăng nhập').fill(username);
  await page.getByLabel('Email').fill(`${username}@test.local`);
  await page.getByLabel('Mật khẩu').fill(PASSWORD);
  await page.getByRole('button', { name: 'Tạo tài khoản' }).click();
  await expect(page).toHaveURL(/dashboard/);
  return username;
}
export async function login(page: Page, email: string, password = PASSWORD) {
  await page.goto('/login');
  await page.getByLabel('Email').fill(email);
  await page.getByLabel('Mật khẩu').fill(password);
  await page.getByRole('button', { name: 'Đăng nhập' }).click();
}
// Máy chủ giới hạn 10 lần đăng nhập hoặc đăng ký mỗi phút cho mỗi địa chỉ, nên mỗi người chơi test dùng một địa chỉ riêng.
export const address = () => ({ 'x-forwarded-for': `10.${[0, 0, 0].map(() => Math.floor(Math.random() * 254) + 1).join('.')}` });
export const newPlayer = async (browser: Browser, name: string) => { const page = await (await browser.newContext({ extraHTTPHeaders: address() })).newPage(); await register(page, name); return page; };
export const options = (page: Page) => page.locator('button[aria-pressed]');
// Trả lời các câu của trận 1v1 cho tới khi sang trang kết quả.
export async function playMatch(page: Page, choice = 0) {
  await expect(page).toHaveURL(/arena\/match/);
  while (!/arena\/results/.test(page.url())) {
    const button = page.locator('button[aria-pressed="false"][aria-disabled="false"]').nth(choice);
    if (await button.isVisible().catch(() => false)) await button.click({ timeout: 1000 }).catch(() => undefined);
    await page.waitForTimeout(150);
  }
}

// Tràn ngang và vi phạm trợ năng mức A, AA của trang đang mở. Đặt SHOTS=<thư mục> để chụp lại từng trang.
export async function audit(page: Page, name: string, { axe = true } = {}) {
  await expect(page.getByRole('heading', { level: 1 }).first()).toBeVisible();
  await page.waitForLoadState('networkidle');
  const width = page.viewportSize()!.width, over = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
  if (process.env.SHOTS) await page.screenshot({ path: `${process.env.SHOTS}/${width}${name.replace(/[/?=]/g, '_')}.png`, fullPage: true });
  const found = over > 0 ? [`${width}px ${name}: tràn ngang ${over}px`] : [];
  if (axe) for (const v of (await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa']).analyze()).violations) found.push(`${width}px ${name}: ${v.id} ${v.nodes.slice(0, 2).map(n => n.html.slice(0, 160)).join(' | ')}`);
  return found;
}
