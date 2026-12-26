import { address, audit, expect, login, newPlayer, options, PASSWORD, playMatch, register, test } from './helpers';

test('đăng ký, đăng xuất, sai mật khẩu, đăng nhập lại', async ({ page }) => {
  await page.goto('/settings');
  await expect(page).toHaveURL(/login\?next=%2Fsettings/);
  const username = await register(page, 'Lan Chi');
  await expect(page.getByRole('heading', { name: 'Lan Chi' })).toBeVisible();
  await page.context().clearCookies();
  await login(page, `${username}@test.local`, 'sai-mat-khau');
  await expect(page.locator('#form-error')).toBeVisible();
  await login(page, `${username}@test.local`);
  await expect(page).toHaveURL(/dashboard/);
});

test('chơi đơn đủ 10 câu, tải lại giữa chừng vẫn chơi tiếp, xem kết quả', async ({ page }) => {
  test.setTimeout(150_000); // câu trí nhớ phải chờ ghi nhớ xong mới trả lời được, tối đa 10 giây mỗi câu
  const problems: string[] = [];
  await register(page);
  await page.goto('/play');
  await page.getByRole('button', { name: 'Bắt đầu', exact: true }).click();
  await expect(page).toHaveURL(/\/game\//);
  for (let i = 1; i <= 10; i++) {
    await expect(page.getByText(`Câu ${i} trên 10`)).toBeVisible();
    await options(page).first().click();
    await expect(page.getByLabel('Đáp án đúng')).toBeVisible();
    if (i === 1) { await page.waitForTimeout(500); problems.push(...await audit(page, '/game')); await page.setViewportSize({ width: 375, height: 640 }); problems.push(...await audit(page, '/game')); }
    if (i === 4) { await page.reload(); await expect(page.getByLabel('Đáp án đúng').or(page.getByText('Câu 5 trên 10')).first()).toBeVisible(); }
    const next = page.getByRole('button', { name: i < 10 ? 'Câu tiếp theo' : 'Xem kết quả' });
    if (await next.isVisible()) await next.click();
  }
  await expect(page).toHaveURL(/\/results\//);
  await expect(page.getByText(/^\d+\/10$/)).toBeVisible();
  await page.setViewportSize({ width: 375, height: 812 });
  await page.waitForTimeout(1200); // chờ hiệu ứng vào trang xong rồi mới đo độ tương phản
  problems.push(...await audit(page, '/results'));
  expect(problems).toEqual([]);
  await page.goto('/dashboard');
  await expect(page.getByRole('heading', { name: 'Ván gần đây' })).toBeVisible();
  await expect(page.locator('a[href^="/results/"]').first()).toBeVisible(); await page.waitForTimeout(1500);
  expect(await audit(page, '/dashboard-played')).toEqual([]);
});

test('ván dở hiện lại ở trang Chơi', async ({ page }) => {
  await register(page);
  await page.goto('/play');
  await page.getByRole('button', { name: 'Bắt đầu', exact: true }).click();
  await expect(page).toHaveURL(/\/game\//); // trang Chơi cũng có các nút chọn, nên phải chờ vào hẳn ván
  await expect(options(page).first()).toBeVisible();
  await page.goto('/play');
  await page.getByRole('link', { name: 'Chơi tiếp' }).click();
  await expect(options(page).first()).toBeVisible();
});

test('hai người đấu phòng riêng tới hết trận', async ({ browser }) => {
  test.setTimeout(120_000);
  const a = await newPlayer(browser, 'Bên Xanh'), b = await newPlayer(browser, 'Bên Đỏ');
  await a.goto('/arena');
  await a.getByRole('button', { name: 'Tạo phòng' }).click();
  const code = (await a.getByLabel(/^Mã phòng \S/).innerText()).trim();
  await b.goto(`/arena?ma=${code}`);
  await b.getByRole('button', { name: 'Vào phòng' }).click();
  await Promise.all([playMatch(a, 0), playMatch(b, 1)]);
  await a.waitForTimeout(1500);
  expect(await audit(a, '/arena-results')).toEqual([]);
  const title = (p: typeof a) => p.getByRole('heading', { level: 1 }).textContent(); // chữ hiển thị được CSS viết hoa
  await expect(a.getByRole('heading', { level: 1 })).toHaveText(/Chiến thắng!|Thua trận|Hòa/);
  await expect(b.getByRole('heading', { level: 1 })).toHaveText(/Chiến thắng!|Thua trận|Hòa/);
  expect([await title(a), await title(b)].sort().join()).toMatch(/^(Chiến thắng!,Thua trận|Hòa,Hòa)$/);
  await a.getByRole('button', { name: 'Đấu lại' }).click();
  await expect(a.getByRole('button', { name: 'Đang chờ Bên Đỏ' })).toBeDisabled();
  await b.getByRole('button', { name: 'Bên Xanh mời đấu lại, vào luôn' }).click();
  await Promise.all([a, b].map(p => expect(p).toHaveURL(/arena\/match/)));
});

test('đấu tập với máy, không đổi điểm hạng', async ({ page }) => {
  test.setTimeout(120_000);
  await register(page);
  await page.goto('/arena');
  await page.getByRole('button', { name: 'Máy dễ' }).click();
  await playMatch(page);
  await expect(page.getByText('Trận với máy không đổi điểm hạng')).toBeVisible();
  await expect(page.getByText('điểm hạng', { exact: true })).toHaveCount(0);
  await page.getByRole('button', { name: 'Đấu lại với máy' }).click();
  await expect(page).toHaveURL(/arena\/match/);
});

test('xóa tài khoản: sai mật khẩu thì giữ, đúng thì mất quyền đăng nhập', async ({ page }) => {
  const username = await register(page);
  await page.goto('/settings');
  await page.getByRole('button', { name: 'Xóa tài khoản' }).click();
  await page.getByLabel('Nhập mật khẩu để xác nhận').fill('sai-mat-khau');
  await page.getByRole('button', { name: 'Xóa vĩnh viễn' }).click();
  await expect(page.getByRole('dialog').getByRole('alert')).toBeVisible();
  await page.getByLabel('Nhập mật khẩu để xác nhận').fill(PASSWORD);
  await page.getByRole('button', { name: 'Xóa vĩnh viễn' }).click();
  await expect(page).toHaveURL(/\/(login.*)?$/);
  await login(page, `${username}@test.local`);
  await expect(page.locator('#form-error')).toBeVisible();
});
test('đồng hồ máy người chơi chạy sai thì đếm ngược vẫn theo giờ máy chủ', async ({ page }) => {
  await register(page);
  await page.clock.setFixedTime(Date.now() + 5 * 3_600_000);
  await page.goto('/daily');
  const label = await page.getByRole('timer').getAttribute('aria-label'), [, h, m] = label!.match(/(\d+) giờ (\d+) phút/)!;
  const { nextAt } = await (await page.request.get('/api/daily')).json() as { nextAt: string };
  expect(Math.abs((Date.parse(nextAt) - Date.now()) / 60_000 - Number(h) * 60 - Number(m))).toBeLessThan(2);
});
test('kết bạn rồi mời đấu', async ({ browser }) => {
  test.setTimeout(90_000); // hai trình duyệt, và trạng thái trực tuyến của bạn bè được cập nhật mỗi 10 giây
  const a = await (await browser.newContext({ extraHTTPHeaders: address() })).newPage(), b = await (await browser.newContext({ extraHTTPHeaders: address() })).newPage();
  await register(a, 'Bạn Một'); const other = await register(b, 'Bạn Hai');
  await a.goto('/friends'); await b.goto('/friends');
  await a.getByLabel('Thêm bạn bằng tên đăng nhập').fill(other); await a.getByRole('button', { name: 'Mời', exact: true }).click();
  await b.getByRole('button', { name: 'Chấp nhận' }).click(); // lời mời hiện ra không cần tải lại trang
  await expect(a.getByRole('button', { name: 'Mời đấu' })).toBeVisible(); await expect(a.locator('[data-sonner-toast]')).toHaveCount(0); // thông báo đang mờ dần thì đo tương phản sẽ sai
  expect(await audit(a, '/friends-full')).toEqual([]);
  await a.getByRole('link', { name: 'Xếp hạng bạn bè' }).click();
  await expect(a.getByRole('button', { name: 'Bạn bè', exact: true })).toHaveAttribute('aria-pressed', 'true'); await expect(a.getByText('Bạn và bạn bè chưa có điểm trên bảng này')).toBeVisible();
  await a.waitForTimeout(500); expect(await audit(a, '/leaderboard-friends')).toEqual([]);
  await a.goto('/friends'); await b.goto('/arena'); await b.getByRole('button', { name: 'Tạo phòng' }).click(); await expect(b.getByRole('heading', { name: 'Phòng của bạn' })).toBeVisible(); // b cũng đang mở phòng riêng mà vẫn nhận lời được
  await a.getByRole('button', { name: 'Mời đấu' }).click();
  await b.getByRole('button', { name: 'Vào phòng' }).click();
  await Promise.all([a, b].map(p => expect(p).toHaveURL(/arena\/match/)));
  await Promise.all([a, b].map(p => p.context().close()));
});
test('câu trí nhớ: hình hiện trước, biến mất rồi mới có đáp án', async ({ page }) => {
  await register(page);
  await page.goto('/play');
  await page.getByRole('button', { name: 'Trí nhớ' }).click(); await page.getByRole('button', { name: 'Dễ', exact: true }).click();
  await page.getByRole('button', { name: 'Bắt đầu', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Ghi nhớ hình này' })).toBeVisible(); await expect(page.getByRole('img', { name: /^Hình:/ })).toBeVisible();
  expect(await audit(page, '/memory', { axe: false })).toEqual([]);
  await expect(options(page)).toHaveCount(4); await expect(page.getByRole('img', { name: /^Hình:/ })).toHaveCount(0);
  await options(page).first().click();
  await expect(page.getByRole('img', { name: /^Hình:/ })).toBeVisible();
});
test('rớt mạng tới khi trận xong thì nối lại thấy ngay kết quả', async ({ browser }) => {
  test.setTimeout(100_000);
  const page = await newPlayer(browser, 'Mất Mạng'), open: { close: () => Promise<void> }[] = []; let cut = false;
  await page.routeWebSocket(/\/api\/socket/, ws => { if (cut) { void ws.close(); return; } open.push(ws, ws.connectToServer()); });
  await page.route(/\/api\/socket/, r => (cut ? r.abort() : r.continue()));
  await page.goto('/arena');
  await page.getByRole('button', { name: 'Máy dễ' }).click();
  await expect(page.getByText('Câu 1 trên 7')).toBeAttached();
  cut = true; await Promise.all(open.map(ws => ws.close()));
  await expect(page.getByText('Bạn đang mất kết nối')).toBeVisible();
  await page.waitForTimeout(23_000); // quá 20 giây vắng mặt thì máy chủ xử thua
  cut = false;
  await expect(page).toHaveURL(/\/arena\/results\//); await expect(page.getByText('Trận đấu đã kết thúc khi bạn mất kết nối')).toBeVisible();
});
