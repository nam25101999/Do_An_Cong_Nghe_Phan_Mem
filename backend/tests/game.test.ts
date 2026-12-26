import { startApp } from './harness.js';
import { missionGain, missionsFor } from '../src/game/missions.js';
import { SeasonService } from '../src/seasons/season.service.js';
import assert from 'node:assert/strict';
import { after, before, test } from 'node:test';

let t: Awaited<ReturnType<typeof startApp>>;
before(async () => { t = await startApp(); });
after(async () => { await t.app.close(); });
type Player = Awaited<ReturnType<typeof t.player>>;

// Chơi đến khi hết ván; right quyết định đúng hay sai từng câu.
async function play(p: Player, state: any, right: (i: number) => boolean) {
  while (state.status === 'ACTIVE') {
    if (state.reveal) state = (await p.post(`/games/${state.id}/next`)).body;
    const r = await p.post(`/games/${state.id}/answer`, { index: state.index, choice: await t.pick(state.question, right(state.index)) });
    assert.equal(r.status, 200, JSON.stringify(r.body));
    assert.equal(r.body.reveal.correct, right(state.index));
    state = r.body;
  }
  return state;
}

test('đăng ký, đăng nhập, đăng xuất và kiểm tra dữ liệu', async () => {
  const a = await t.player('auth_user');
  assert.equal((await a.get('/auth/me')).body.user.username, 'auth_user');
  assert.ok(!JSON.stringify((await a.get('/auth/me')).body).includes('passwordHash'));
  const x = t.anonymous();
  assert.equal((await x.get('/auth/me')).body.user, null);
  assert.equal((await x.post('/auth/register', { username: 'A!', displayName: 'Tên', email: 'x@y.vn', password: '12345678' })).status, 400);
  assert.equal((await x.post('/auth/register', { username: 'khac', displayName: 'Tên', email: 'AUTH_USER@test.local', password: '12345678' })).status, 409);
  assert.equal((await x.post('/auth/login', { email: 'auth_user@test.local', password: 'sai-mat-khau' })).status, 401);
  assert.equal((await x.post('/auth/login', { email: 'auth_user@test.local', password: 'mat-khau-test' })).status, 200);
  const old = a.cookie;
  assert.equal((await a.post('/auth/password', { current: 'sai', next: 'mat-khau-moi' })).status, 403);
  assert.equal((await a.post('/auth/password', { current: 'mat-khau-test', next: 'mat-khau-moi' })).status, 200);
  assert.equal((await x.get('/history')).status, 401, 'thiết bị khác bị đăng xuất sau khi đổi mật khẩu');
  assert.notEqual(a.cookie, old); assert.equal((await a.get('/history')).status, 200);
  const kept = a.cookie; await a.post('/auth/logout'); a.cookie = kept;
  assert.equal((await a.get('/history')).status, 401, 'phiên đã đăng xuất không dùng lại được');
});
test('app điện thoại: đăng nhập bằng token, web không bao giờ nhận token', async () => {
  const web = await t.player('dung_app'), x = t.anonymous(), body = { email: 'dung_app@test.local', password: 'mat-khau-test' };
  assert.equal((await x.post('/auth/login', body)).body.token, undefined);
  const app = t.anonymous(), login = await app.call('POST', '/auth/login', body, { 'x-client': 'mobile' }), token = login.body.token as string;
  assert.equal(login.status, 200); assert.ok(token); assert.equal(app.cookie, '', 'app không nhận cookie');
  const as = (value: string, headers = {}) => ({ authorization: `Bearer ${value}`, ...headers });
  assert.equal((await app.call('GET', '/history', undefined, as(token))).status, 200);
  assert.equal((await app.call('POST', '/games', { mode: 'SOLO' }, as(token, { origin: 'http://192.168.1.5:5173' }))).status, 201);
  assert.equal((await web.call('GET', '/history', undefined, as('token-sai'))).status, 401, 'token sai thì không được dùng cookie thay thế');
  assert.equal((await web.call('POST', '/games', { mode: 'SOLO' }, as('sai', { origin: 'https://trang-la.example' }))).status, 401);
  const changed = await app.call('POST', '/auth/password', { current: 'mat-khau-test', next: 'mat-khau-moi' }, as(token, { 'x-client': 'mobile' }));
  assert.equal((await app.call('GET', '/history', undefined, as(token))).status, 401, 'token cũ hết hiệu lực sau khi đổi mật khẩu');
  assert.equal((await app.call('GET', '/history', undefined, as(changed.body.token))).status, 200);
  await app.call('POST', '/auth/logout', {}, as(changed.body.token));
  assert.equal((await app.call('GET', '/history', undefined, as(changed.body.token))).status, 401);
});
test('đoán mật khẩu: bị chặn theo tài khoản dù giả IP khác nhau', async () => {
  await t.player('bi_do'); await t.player('hang_xom');
  const x = t.anonymous(), login = (email: string, password: string, i: number) => x.call('POST', '/auth/login', { email: `${email}@test.local`, password }, { 'x-forwarded-for': `9.9.9.${i}` });
  const tries = await Promise.all(Array.from({ length: 14 }, (_, i) => login('bi_do', 'doan-mo-ne', i)));
  assert.deepEqual([401, 429].map(s => tries.filter(r => r.status === s).length), [10, 4]);
  assert.equal((await login('bi_do', 'mat-khau-test', 99)).status, 429, 'đang bị chặn thì đúng mật khẩu cũng phải chờ');
  assert.equal((await login('hang_xom', 'mat-khau-test', 99)).status, 200, 'tài khoản khác không bị ảnh hưởng');
});
// Quét mọi đường dẫn thật của máy chủ, nên thêm API mới mà quên phân quyền thì test này báo ngay.
test('mọi API đều cần đăng nhập, trừ danh sách công khai; API quản trị chặn người chơi', async () => {
  const stack = t.app.getHttpAdapter().getInstance().router.stack as { route?: { path: string; methods: Record<string, boolean> } }[];
  const routes = stack.flatMap(l => (l.route ? Object.keys(l.route.methods).map(m => ({ method: m.toUpperCase(), path: l.route!.path.replace(/^\/api/, '') })) : [])).filter(r => r.path.startsWith('/') && !r.path.includes('*'));
  assert.ok(routes.length > 50, `chỉ thấy ${routes.length} đường dẫn`);
  const PUBLIC = ['GET /auth/me', 'GET /categories', 'GET /health', 'GET /sample', 'POST /auth/login', 'POST /auth/logout', 'POST /auth/register', 'POST /sample'], ADMIN = ['POST /tournaments', 'DELETE /tournaments/:id'];
  const x = t.anonymous(), p = await t.player('quet_quyen'), open: string[] = [], leaked: string[] = [];
  for (const { method, path } of routes) {
    const name = `${method} ${path}`, url = path.replace(/:\w+/g, '1'), body = method === 'GET' ? undefined : {};
    if (PUBLIC.includes(name)) { open.push(name); continue; }
    const r = await x.call(method, url, body); if (r.status !== 401) leaked.push(`${name} khi chưa đăng nhập: ${r.status}`);
    if (path.startsWith('/admin') || ADMIN.includes(name)) { const q = await p.call(method, url, body); if (q.status !== 403) leaked.push(`${name} với người chơi: ${q.status}`); }
  }
  assert.deepEqual(leaked, []); assert.deepEqual(open.sort(), PUBLIC);
});
test('chặn người lạ, trang web lạ và người không phải quản trị viên', async () => {
  const x = t.anonymous(), p = await t.player('nguoi_thuong');
  for (const path of ['/daily', '/leaderboard', '/achievements', '/history', '/players/me', '/admin/stats']) assert.equal((await x.get(path)).status, 401, path);
  assert.equal((await x.post('/games', { mode: 'SOLO' })).status, 401);
  assert.equal((await p.call('POST', '/games', { mode: 'SOLO' }, { origin: 'https://trang-la.example' })).status, 403);
  for (const path of ['/admin/stats', '/admin/users', '/admin/questions', '/admin/categories']) assert.equal((await p.get(path)).status, 403, path);
  assert.equal((await p.call('PATCH', `/admin/users/${p.id}`, { role: 'ADMIN' })).status, 403);
  await p.call('PATCH', '/players/me', { displayName: 'Tên mới', avatar: 'owl', role: 'ADMIN', xp: 99999 });
  const u = await t.db.user.findUniqueOrThrow({ where: { id: p.id } });
  assert.deepEqual([u.displayName, u.role, u.xp], ['Tên mới', 'USER', 0], 'không tự nâng quyền hay XP qua hồ sơ được');
});
test('chơi đơn: không lộ đáp án, máy chủ tự chấm, cộng XP và mở thành tựu', async () => {
  const p = await t.player('solo_gioi');
  const start = await p.post('/games', { mode: 'SOLO', category: 'toan', difficulty: 'MEDIUM' });
  assert.equal(start.status, 201);
  const s = start.body, row = await t.db.question.findFirstOrThrow({ where: { text: s.question.text } });
  assert.ok(!('answerIndex' in s.question) && !JSON.stringify(s).includes(row.explanation)); assert.equal(s.reveal, null);
  assert.equal((await p.get(`/games/${s.id}/result`)).status, 409, 'chưa xong thì chưa xem được đáp án');
  // Client cố gửi điểm và kết quả tự bịa: bị bỏ qua.
  const cheat = await p.post(`/games/${s.id}/answer`, { index: 0, choice: await t.pick(s.question, false), points: 99999, correct: true, score: 99999 });
  assert.deepEqual([cheat.body.score, cheat.body.reveal.correct], [0, false]);
  assert.equal((await p.post(`/games/${s.id}/answer`, { index: 0, choice: await t.pick(s.question) })).status, 409, 'không được trả lời lại');
  assert.equal((await p.post(`/games/${s.id}/answer`, { index: 5, choice: 0 })).status, 409, 'không được nhảy câu');
  const end = await play(p, cheat.body, () => true);
  assert.equal(end.status, 'FINISHED'); assert.equal(end.correctCount, 9); assert.ok(end.score > 0);
  const result = (await p.get(`/games/${s.id}/result`)).body;
  assert.equal(result.answers.length, 10); assert.equal(result.answers.reduce((n: number, a: any) => n + a.points, 0), result.score);
  assert.equal(result.xpEarned, Math.round(result.score / 10) + 20);
  assert.deepEqual(result.unlocked.map((u: any) => u.code).sort(), ['combo-5', 'first-game']);
  const u = await t.db.user.findUniqueOrThrow({ where: { id: p.id } });
  assert.equal(u.xp, result.xpEarned + 150); assert.equal(u.gamesPlayed, 1); assert.equal(u.streak, 1);
  const other = await t.player('to_mo');
  assert.equal((await other.get(`/games/${s.id}/result`)).status, 404); assert.equal((await other.get(`/games/${s.id}`)).status, 404);
  for (const period of ['all', 'week']) { const b = (await p.get(`/leaderboard?period=${period}`)).body; assert.equal(b.me.score, result.score); assert.equal(b.entries[0].username, 'solo_gioi'); assert.ok(!('email' in b.entries[0])); }
});
test('bấm nhiều lần cùng lúc chỉ được tính một lần', async () => {
  const p = await t.player('bam_nhanh'), s = (await p.post('/games', { mode: 'SOLO' })).body, choice = await t.pick(s.question);
  const all = await Promise.all(Array.from({ length: 8 }, () => p.post(`/games/${s.id}/answer`, { index: 0, choice })));
  assert.equal(all.filter(r => r.status === 200).length, 1); assert.equal(all.filter(r => r.status === 409).length, 7);
  assert.equal(await t.db.gameAnswer.count({ where: { sessionId: s.id } }), 1);
  await Promise.all([1, 2, 3].map(() => p.post(`/games/${s.id}/next`)));
  assert.equal((await p.get(`/games/${s.id}`)).body.index, 1);
});
test('hết giờ thì đáp án đúng cũng không có điểm', async () => {
  const p = await t.player('cham_chap'), s = (await p.post('/games', { mode: 'SOLO' })).body;
  await t.db.gameSession.update({ where: { id: s.id }, data: { questionStartedAt: new Date(Date.now() - 60_000) } });
  assert.equal((await p.get(`/games/${s.id}`)).body.question.remainingMs, 0);
  const r = (await p.post(`/games/${s.id}/answer`, { index: 0, choice: await t.pick(s.question) })).body;
  assert.deepEqual([r.reveal.correct, r.reveal.choice, r.score], [false, null, 0]);
});
test('thử thách ngày: mọi người cùng đề, mỗi người một lượt', async () => {
  const a = await t.player('ngay_a'), b = await t.player('ngay_b');
  const [ga, gb] = (await Promise.all([a, b].map(p => p.post('/games', { mode: 'DAILY' })))).map(r => r.body);
  const rows = await t.db.gameSession.findMany({ where: { id: { in: [ga.id, gb.id] } } });
  assert.deepEqual(rows[0]!.questionIds, rows[1]!.questionIds);
  assert.equal((await a.post('/games', { mode: 'DAILY' })).body.id, ga.id, 'mở lại thì chơi tiếp ván cũ');
  const end = await play(a, ga, () => true);
  assert.equal(end.correctCount, 10);
  assert.equal((await a.post('/games', { mode: 'DAILY' })).status, 409);
  const info = (await a.get('/daily')).body;
  assert.equal(info.players, 1); assert.equal(info.top[0].username, 'ngay_a'); assert.equal(info.mine.status, 'FINISHED');
  const codes = (await a.get(`/games/${ga.id}/result`)).body.unlocked.map((u: any) => u.code);
  for (const c of ['daily-1', 'perfect-1', 'combo-10']) assert.ok(codes.includes(c), c);
});
test('sinh tồn: khó dần, sai ba câu thì dừng', async () => {
  const p = await t.player('ben_bi'), s = (await p.post('/games', { mode: 'ENDLESS' })).body;
  assert.deepEqual([s.lives, s.total, s.question.difficulty], [3, null, 'EASY']);
  const end = await play(p, s, i => i < 12);
  assert.deepEqual([end.status, end.lives, end.correctCount], ['FINISHED', 0, 12]);
  const r = (await p.get(`/games/${s.id}/result`)).body;
  assert.equal(r.total, 15); assert.equal(new Set(r.answers.map((a: any) => a.text)).size, 15); assert.equal(r.answers[12].difficulty, 'HARD');
  assert.equal((await t.db.user.findUniqueOrThrow({ where: { id: p.id } })).bestEndless, 12);
});
test('bỏ ván đơn không được điểm, chuỗi ngày tính đúng', async () => {
  const p = await t.player('chuoi_ngay'), s = (await p.post('/games', { mode: 'SOLO' })).body;
  await p.post(`/games/${s.id}/answer`, { index: 0, choice: await t.pick(s.question) });
  assert.equal((await p.post(`/games/${s.id}/quit`)).body.status, 'ABANDONED');
  let u = await t.db.user.findUniqueOrThrow({ where: { id: p.id } });
  assert.deepEqual([u.xp, u.gamesPlayed], [0, 0]);
  const { dayKey, previousDay } = await import('../src/core/time.js'), yesterday = previousDay(dayKey(new Date()));
  for (const [last, streak, want] of [[yesterday, 2, 3], [previousDay(yesterday), 9, 1]] as const) {
    await t.db.user.update({ where: { id: p.id }, data: { lastPlayedDay: last, streak } });
    const g = (await p.post('/games', { mode: 'ENDLESS' })).body; await play(p, g, () => false);
    u = await t.db.user.findUniqueOrThrow({ where: { id: p.id } }); assert.equal(u.streak, want);
  }
});
test('mở ván rồi dừng ngay không được tính ván, chuỗi ngày hay nhiệm vụ', async () => {
  const p = await t.player('bo_ngay'), me = () => t.db.user.findUniqueOrThrow({ where: { id: p.id } });
  const run = (await p.post('/games', { mode: 'ENDLESS' })).body; assert.equal((await p.post(`/games/${run.id}/quit`)).body.status, 'ABANDONED');
  await p.post('/games', { mode: 'ENDLESS' }); await p.post('/games', { mode: 'ENDLESS' });
  let u = await me(); assert.deepEqual([u.gamesPlayed, u.streak], [0, 0]);
  const day = (await p.post('/games', { mode: 'DAILY' })).body; await p.post(`/games/${day.id}/quit`);
  u = await me(); assert.equal(u.dailyCompleted, 0); assert.equal(await t.db.missionProgress.count({ where: { userId: p.id } }), 0);
  assert.equal((await p.post('/games', { mode: 'DAILY' })).status, 409, 'lượt trong ngày vẫn mất');
});
test('thử thách ngày bỏ dở được chốt điểm vào đúng ngày đã chơi', async () => {
  const { dayKey, previousDay } = await import('../src/core/time.js'), p = await t.player('ngay_do'), today = dayKey(new Date()), yesterday = previousDay(today), at = new Date(Date.now() - 86_400_000);
  const s = (await p.post('/games', { mode: 'DAILY' })).body; await p.post(`/games/${s.id}/answer`, { index: 0, choice: await t.pick(s.question) });
  const { questionIds } = await t.db.dailyChallenge.findUniqueOrThrow({ where: { day: today } }); await t.db.dailyChallenge.createMany({ data: [{ day: yesterday, questionIds }], skipDuplicates: true });
  await t.db.gameSession.update({ where: { id: s.id }, data: { day: yesterday, createdAt: at } }); await t.db.gameAnswer.updateMany({ where: { sessionId: s.id }, data: { createdAt: at } });
  await t.db.user.update({ where: { id: p.id }, data: { lastPlayedDay: today, streak: 4 } });
  const infos = await Promise.all([p.get('/daily'), p.get('/daily')]); assert.deepEqual(infos.map(r => r.body.mine), [null, null]);
  const old = await t.db.gameSession.findUniqueOrThrow({ where: { id: s.id } }), u = await t.db.user.findUniqueOrThrow({ where: { id: p.id } });
  assert.deepEqual([old.status, old.finishedAt?.getTime(), u.gamesPlayed, u.dailyCompleted, u.streak, u.lastPlayedDay], ['FINISHED', at.getTime(), 1, 1, 4, today]); assert.ok(old.score > 0 && u.xp > 0);
});
test('nhiệm vụ: đủ tiến độ mới nhận thưởng, chỉ nhận một lần', async () => {
  const p = await t.player('nhiem_vu'), now = new Date(), [daily] = missionsFor(now), m = daily!.missions[0]!;
  assert.equal((await p.get('/missions')).body.length, 2);
  assert.equal((await p.post('/missions/claim', { code: m.code })).status, 409); assert.equal((await p.post('/missions/claim', { code: 'bia-ra' })).status, 404);
  const s = (await p.post('/games', { mode: 'SOLO' })).body; await play(p, s, () => true);
  const row = async (code: string) => (await p.get('/missions')).body.flatMap((g: any) => g.missions).find((x: any) => x.code === code);
  const result = (await p.get(`/games/${s.id}/result`)).body, game = { mode: 'SOLO' as const, score: result.score, correct: 10, total: 10, maxCombo: 10, at: now };
  for (const x of missionsFor(now).flatMap(g => g.missions)) assert.equal((await row(x.code)).progress, Math.min(x.target, missionGain(x, game)), x.code);
  await t.db.missionProgress.upsert({ where: { userId_period_code: { userId: p.id, period: daily!.period, code: m.code } }, create: { userId: p.id, period: daily!.period, code: m.code, progress: m.target }, update: { progress: m.target } });
  const before = (await t.db.user.findUniqueOrThrow({ where: { id: p.id } })).xp;
  const tries = await Promise.all([1, 2, 3, 4, 5].map(() => p.post('/missions/claim', { code: m.code })));
  assert.equal(tries.filter(r => r.status === 200).length, 1, 'bấm năm lần chỉ nhận một lần'); assert.equal((await t.db.user.findUniqueOrThrow({ where: { id: p.id } })).xp, before + m.xp);
  assert.equal((await row(m.code)).claimed, true);
});
test('mùa giải: chốt đúng một lần, trao thưởng và co điểm hạng', async () => {
  const seasons = t.app.get(SeasonService), [a, b, c] = [await t.player('mua_a'), await t.player('mua_b'), await t.player('mua_c')], at = new Date('2031-03-15T05:00:00Z');
  await t.db.user.update({ where: { id: a.id }, data: { rating: 1300 } }); await t.db.user.update({ where: { id: b.id }, data: { rating: 900 } });
  await t.db.match.create({ data: { type: 'RANKED', status: 'FINISHED', finishedAt: at, questionIds: [], participants: { create: [a, b].map(p => ({ userId: p.id, ratingBefore: 1000 })) } } });
  const april = new Date('2031-04-02T05:00:00Z'), counts = await Promise.all([seasons.closePrevious(april), seasons.closePrevious(april)]);
  assert.deepEqual(counts.sort(), [0, 2]); assert.equal(await seasons.closePrevious(april), 0);
  const users = await Promise.all([a, b, c].map(p => t.db.user.findUniqueOrThrow({ where: { id: p.id } }))); assert.deepEqual(users.map(u => u.rating), [1150, 950, 1000]);
  const past = (await a.get('/season')).body.past; assert.deepEqual(past, [{ key: 'S2031-03', rank: 1, rating: 1300, tier: 'Vàng', xpReward: 350 }]); assert.ok(users[0]!.xp >= 350);
  assert.equal(users[2]!.xp, 0, 'không đấu hạng thì không có thưởng mùa');
});
test('chốt mùa đúng lúc một trận đang lưu thì không mất điểm hạng của trận đó', async () => {
  const seasons = t.app.get(SeasonService), a = await t.player('mua_dua'), at = new Date('2032-03-15T05:00:00Z');
  await t.db.match.create({ data: { type: 'RANKED', status: 'FINISHED', finishedAt: at, questionIds: [], participants: { create: [{ userId: a.id, ratingBefore: 1000 }] } } });
  let locked!: () => void; const ready = new Promise<void>(r => { locked = r; });
  const saving = t.db.$transaction(async tx => { await tx.user.update({ where: { id: a.id }, data: { rating: 1200 } }); locked(); await new Promise(r => setTimeout(r, 400)); });
  await ready; await Promise.all([saving, seasons.closePrevious(new Date('2032-04-02T05:00:00Z'))]);
  assert.equal((await t.db.user.findUniqueOrThrow({ where: { id: a.id } })).rating, 1100);
});
test('báo lỗi câu hỏi và theo dõi hệ thống', async () => {
  const p = await t.player('bao_loi'), admin = await t.player('kiem_duyet'); await t.db.user.update({ where: { id: admin.id }, data: { role: 'ADMIN' } });
  const s = (await p.post('/games', { mode: 'ENDLESS' })).body; await play(p, s, () => false);
  const q = (await p.get(`/games/${s.id}/result`)).body.answers[0], unseen = await t.db.question.findFirstOrThrow({ where: { answers: { none: { userId: p.id } } } });
  assert.equal((await p.post(`/questions/${unseen.id}/report`, { reason: 'TYPO' })).status, 403); assert.equal((await p.post(`/questions/${q.id}/report`, { reason: 'SAI' })).status, 400);
  assert.equal((await p.post(`/questions/${q.id}/report`, { reason: 'TYPO', note: 'Sai dấu' })).status, 200); await p.post(`/questions/${q.id}/report`, { reason: 'UNCLEAR' });
  assert.equal((await p.get('/admin/reports')).status, 403); assert.equal((await p.get('/admin/system')).status, 403);
  const open = (await admin.get('/admin/reports')).body; assert.deepEqual(open.map((r: any) => [r.reason, r.question.id]), [['UNCLEAR', q.id]], 'mỗi người một báo cáo cho mỗi câu');
  assert.equal((await admin.post(`/admin/reports/${open[0].id}/close`, { status: 'RESOLVED' })).status, 200); assert.equal((await admin.get('/admin/reports')).body.length, 0);
  assert.equal((await admin.call('POST', '/admin/questions', undefined, { 'content-type': 'application/json' })).status, 400);
  const sys = (await admin.get('/admin/system')).body; assert.ok(sys.requests > 0 && sys.dbMs >= 0); assert.equal(sys.audit[0].admin, 'Người kiem_duyet'); assert.deepEqual(sys.recentErrors, [], 'không có lỗi 500 nào trong cả bộ test');
});
test('quản trị: câu hỏi, chủ đề, người chơi, thống kê', async () => {
  const admin = await t.player('quan_tri'), victim = await t.player('bi_khoa');
  await t.db.user.update({ where: { id: admin.id }, data: { role: 'ADMIN' } });
  const stats = (await admin.get('/admin/stats')).body;
  assert.equal(stats.questions, t.questionCount); assert.equal(stats.daily.length, 7); assert.ok(stats.daily[6].games > 0);
  const cat = await admin.post('/admin/categories', { name: 'Đố vui dân gian', icon: 'puzzle' });
  assert.deepEqual([cat.status, cat.body.slug], [201, 'do-vui-dan-gian']);
  assert.equal((await admin.post('/admin/categories', { name: 'Đố vui dân gian' })).status, 409);
  const q = { categoryId: cat.body.id, difficulty: 'EASY', text: 'Câu thử?', options: ['Một', 'Hai'], answerIndex: 1, explanation: 'Vì là hai.' };
  assert.equal((await admin.post('/admin/questions', { ...q, answerIndex: 2 })).status, 400); assert.equal((await admin.post('/admin/questions', { ...q, options: ['Một', 'Một'] })).status, 400);
  const made = await admin.post('/admin/questions', q); assert.equal(made.status, 201);
  assert.equal((await admin.call('PUT', `/admin/questions/${made.body.id}`, { ...q, text: 'Đã sửa?' })).body.text, 'Đã sửa?');
  assert.equal((await admin.get('/admin/questions?q=Đã sửa')).body.total, 1);
  assert.equal((await admin.call('DELETE', `/admin/categories/${cat.body.id}`)).status, 409);
  assert.equal((await admin.call('DELETE', `/admin/questions/${made.body.id}`)).body.hidden, false);
  assert.equal((await admin.call('DELETE', `/admin/categories/${cat.body.id}`)).status, 200);
  assert.deepEqual((await t.db.auditLog.findMany({ where: { adminId: admin.id, action: { contains: 'chủ đề' } }, orderBy: { id: 'asc' } })).map(x => x.action), ['Thêm chủ đề “Đố vui dân gian”', 'Xóa chủ đề “Đố vui dân gian”']);
  const used = await t.db.gameAnswer.findFirstOrThrow();
  assert.equal((await admin.call('DELETE', `/admin/questions/${used.questionId}`)).body.hidden, true, 'câu đã dùng chỉ bị ẩn');
  assert.equal((await admin.call('PATCH', `/admin/users/${admin.id}`, { banned: true })).status, 409);
  assert.equal((await admin.call('PATCH', `/admin/users/${victim.id}`, { banned: true })).status, 200);
  assert.equal((await victim.get('/history')).status, 401);
  assert.equal((await victim.post('/auth/login', { email: 'bi_khoa@test.local', password: 'mat-khau-test' })).status, 403);
});
