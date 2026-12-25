import { adminTest as test, audit, expect, login, newPlayer } from './helpers';

test.use({ storageState: ({ admin }, use) => use(admin), contextOptions: { reducedMotion: 'reduce' } });

test('bảy tab quản trị không tràn khung và đạt trợ năng', async ({ page }) => {
  const found: string[] = [];
  // Dữ liệu xấu nhất: đường dẫn, lỗi và thao tác là chuỗi rất dài không có dấu cách.
  await page.route('**/api/admin/system', async route => {
    const response = await route.fetch(), long = 'GET/api/'.padEnd(120, 'x'), createdAt = new Date().toISOString();
    await route.fulfill({ response, json: { ...await response.json(), slowest: [{ route: long, count: 3, maxMs: 1234 }], recentErrors: [{ id: 1, createdAt, source: 'api', message: long, stack: long }], audit: [{ id: 1, admin: long, action: long, createdAt }] } });
  });
  await page.goto('/admin');
  for (const tab of ['Thống kê', 'Câu hỏi', 'Báo lỗi', 'Chủ đề', 'Người chơi', 'Giải đấu', 'Hệ thống']) {
    await page.getByRole('tab', { name: tab, exact: true }).click();
    for (const width of [375, 1440]) { await page.setViewportSize({ width, height: 900 }); found.push(...await audit(page, `/admin-${tab}`)); }
  }
  expect(found).toEqual([]);
});

test('cấp mật khẩu tạm: người chơi bị đăng xuất và vào lại bằng mật khẩu mới', async ({ page, browser }) => {
  const name = `Hay Quên ${Date.now() % 1e6}`, player = await newPlayer(browser, name);
  await player.goto('/settings');
  await page.goto('/admin');
  await page.getByRole('tab', { name: 'Người chơi' }).click();
  await page.getByRole('searchbox').fill(name);
  await page.getByRole('button', { name: `Cấp mật khẩu tạm cho ${name}` }).click();
  await page.getByRole('button', { name: 'Cấp mật khẩu tạm', exact: true }).click();
  const dialog = page.getByRole('dialog', { name: `Mật khẩu tạm của ${name}` });
  await expect(dialog).toBeVisible();
  const password = (await dialog.locator('p.select-all').innerText()).trim(), email = (await page.locator('td', { hasText: '@test.local' }).first().textContent())!.trim();
  await player.goto('/dashboard');
  await expect(player).toHaveURL(/login/);
  await login(player, email, password);
  await expect(player).toHaveURL(/dashboard/);
});

test('mở giải, người chơi tham gia rồi rút tên, quản trị hủy giải', async ({ page, browser }) => {
  const name = `Cúp thử ${Date.now() % 1e6}`, player = await newPlayer(browser, 'Tay Đấu');
  await page.goto('/admin');
  await page.getByRole('tab', { name: 'Giải đấu' }).click();
  await page.getByLabel('Tên giải').fill(name);
  await page.getByRole('button', { name: 'Mở giải' }).click();
  await expect(page.getByRole('link', { name })).toBeVisible();
  await player.goto('/tournaments');
  await player.getByRole('link', { name }).click();
  await player.getByRole('button', { name: 'Tham gia' }).click();
  await expect(player.getByText('Tay Đấu').last()).toBeVisible();
  await player.setViewportSize({ width: 375, height: 812 });
  await expect(player.getByText('Bạn đã có tên trong giải')).toBeHidden();
  expect(await audit(player, '/tournament')).toEqual([]);
  await player.getByRole('button', { name: 'Rút tên' }).click();
  await expect(player.getByRole('button', { name: 'Tham gia' })).toBeVisible();
  await page.getByRole('listitem').filter({ hasText: name }).getByRole('button', { name: 'Hủy giải' }).click();
  await page.getByRole('alertdialog').getByRole('button', { name: 'Hủy giải' }).click();
  await expect(page.getByRole('listitem').filter({ hasText: name }).getByText('Đã hủy')).toBeVisible();
});
