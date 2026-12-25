import { startApp } from './harness.js';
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
test('quản trị: câu hỏi, chủ đề, người chơi, thống kê', async () => {
  const admin = await t.player('quan_tri'), victim = await t.player('bi_khoa');
  await t.db.user.update({ where: { id: admin.id }, data: { role: 'ADMIN' } });
  const stats = (await admin.get('/admin/stats')).body;
  assert.equal(stats.questions, 120); assert.equal(stats.daily.length, 7); assert.ok(stats.daily[6].games > 0);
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
  const used = await t.db.gameAnswer.findFirstOrThrow();
  assert.equal((await admin.call('DELETE', `/admin/questions/${used.questionId}`)).body.hidden, true, 'câu đã dùng chỉ bị ẩn');
  assert.equal((await admin.call('PATCH', `/admin/users/${admin.id}`, { banned: true })).status, 409);
  assert.equal((await admin.call('PATCH', `/admin/users/${victim.id}`, { banned: true })).status, 200);
  assert.equal((await victim.get('/history')).status, 401);
  assert.equal((await victim.post('/auth/login', { email: 'bi_khoa@test.local', password: 'mat-khau-test' })).status, 403);
});
