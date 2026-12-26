import { startApp } from './harness.js';
import { QuestionService } from '../src/game/question.service.js';
import assert from 'node:assert/strict';
import { after, before, test } from 'node:test';
import { io, type Socket } from 'socket.io-client';
import { ArenaService } from '../src/arena/arena.service.js';
import { TournamentService } from '../src/tournaments/tournament.service.js';

let t: Awaited<ReturnType<typeof startApp>>;
const sockets: Socket[] = [];
before(async () => { t = await startApp(); t.app.get(ArenaService).timings = { countdownMs: 50, revealMs: 60, reconnectMs: 400, waitingMs: 60_000, questionMs: 600 }; });
after(async () => { for (const s of sockets) s.disconnect(); await t.app.close(); });
const admin = async (name: string) => { const a = await t.player(name); await t.db.user.update({ where: { id: a.id }, data: { role: 'ADMIN' } }); return a; };
async function online(cookie: string) {
  const s = io(t.base, { path: '/api/socket', addTrailingSlash: false, transports: ['websocket'], extraHeaders: { cookie }, reconnection: false, forceNew: true }); sockets.push(s);
  await new Promise<void>((ok, no) => { s.once('connect', ok); s.once('connect_error', no); });
  return s;
}

test('luyện tập với máy: có kết quả, không đổi điểm hạng, máy không lên bảng', async () => {
  const p = await t.player('tap_luyen'), s = await online(p.cookie), other = await online((await t.player('xem_ho')).cookie);
  const end = new Promise<any>(ok => s.on('arena:state', async ({ match: m }) => {
    if (m?.phase === 'question' && m.myChoice === null) await s.emitWithAck('match:answer', { index: m.index, choice: await t.pick(m.question) }).catch(() => {});
    if (m?.phase === 'ended' || m?.phase === 'cancelled') ok(m);
  }));
  assert.equal((await s.emitWithAck('practice:start', { level: 'SAI' })).ok, false);
  assert.deepEqual(await s.emitWithAck('practice:start', { level: 'EASY' }), { ok: true });
  assert.equal((await s.emitWithAck('queue:join')).ok, false, 'đang luyện tập thì không vào hàng chờ');
  const m = await end; assert.equal(m.phase, 'ended'); assert.equal(m.type, 'PRACTICE'); assert.equal(m.rival.displayName, 'Máy luyện tập');
  const r = (await p.get(`/matches/${m.id}/result`)).body; assert.equal(r.type, 'PRACTICE'); assert.equal(r.answers.length, 7); assert.equal(r.rival.xpEarned, 0);
  const u = await t.db.user.findUniqueOrThrow({ where: { id: p.id } }), bot = await t.db.user.findUniqueOrThrow({ where: { username: 'may.luyen.tap' } });
  assert.deepEqual([u.rating, u.wins, u.losses, u.draws, u.gamesPlayed], [1000, 0, 0, 0, 1]); assert.ok(u.xp > 0);
  assert.deepEqual([bot.xp, bot.gamesPlayed, await t.db.gameAnswer.count({ where: { userId: bot.id } }), await t.db.ranking.count()], [0, 0, 0, 0]);
  const boss = await admin('quan_ly'); assert.ok(!(await boss.get('/admin/users')).body.rows.some((x: any) => x.username.includes('.')));
  assert.equal((await boss.call('PATCH', `/admin/users/${bot.id}`, { banned: false })).status, 404); assert.equal((await p.get('/players/may.luyen.tap')).status, 404);
  assert.equal((await boss.post(`/admin/users/${bot.id}/password`)).status, 404);
  assert.equal((await other.emitWithAck('practice:start', {})).ok, true, 'hai người luyện tập cùng lúc được'); await other.emitWithAck('room:leave');
});
test('ván dở: vào lại được, mở ván khác thì lượt sinh tồn được chốt điểm', async () => {
  const p = await t.player('choi_do'); assert.equal((await p.get('/games/unfinished')).body.game, null);
  const run = (await p.post('/games', { mode: 'ENDLESS' })).body, a = (await p.post(`/games/${run.id}/answer`, { index: 0, choice: await t.pick(run.question) })).body;
  const open = (await p.get('/games/unfinished')).body.game; assert.deepEqual([open.id, open.mode, open.score], [run.id, 'ENDLESS', a.score]);
  const solo = (await p.post('/games', { mode: 'SOLO' })).body;
  const done = await t.db.gameSession.findUniqueOrThrow({ where: { id: run.id } }); assert.deepEqual([done.status, done.score], ['FINISHED', a.score]); assert.ok(done.xpEarned > 0);
  assert.equal((await p.get('/games/unfinished')).body.game.id, solo.id);
  await p.post('/games', { mode: 'SOLO' }); assert.equal((await t.db.gameSession.findUniqueOrThrow({ where: { id: solo.id } })).status, 'ABANDONED');
});
test('biểu đồ và thông báo lấy từ dữ liệu thật', async () => {
  const p = await t.player('so_lieu'); assert.deepEqual((await p.get('/notifications')).body, []);
  const s = (await p.post('/games', { mode: 'ENDLESS' })).body; await p.post(`/games/${s.id}/answer`, { index: 0, choice: await t.pick(s.question) }); await p.post(`/games/${s.id}/quit`);
  const { days } = (await p.get('/analytics')).body, u = await t.db.gameSession.findUniqueOrThrow({ where: { id: s.id } });
  assert.equal(days.length, 14); assert.deepEqual({ ...days.at(-1), day: '' }, { day: '', xp: u.xpEarned, games: 1, answers: 1, correct: 1 }); assert.ok(days.slice(0, 13).every((d: any) => d.xp === 0 && d.answers === 0));
  assert.ok((await p.get('/notifications')).body.some((n: any) => n.kind === 'achievement'));
  assert.equal((await t.anonymous().get('/analytics')).status, 401);
});
test('quên mật khẩu: quản trị viên cấp mật khẩu tạm, phiên cũ mất hiệu lực', async () => {
  const boss = await admin('cap_lai'), p = await t.player('hay_quen'), x = t.anonymous();
  assert.equal((await p.post(`/admin/users/${p.id}/password`)).status, 403); assert.equal((await boss.post(`/admin/users/${boss.id}/password`)).status, 409);
  const { password } = (await boss.post(`/admin/users/${p.id}/password`)).body; assert.ok(password.length >= 12);
  assert.equal((await p.get('/history')).status, 401); assert.equal((await x.post('/auth/login', { email: 'hay_quen@test.local', password: 'mat-khau-test' })).status, 401);
  assert.equal((await x.post('/auth/login', { email: 'hay_quen@test.local', password })).status, 200);
  assert.ok((await t.db.auditLog.findMany()).every(a => !a.action.includes(password)), 'nhật ký không ghi mật khẩu');
});
test('xóa tài khoản: hết thông tin cá nhân, email dùng lại được', async () => {
  const boss = await admin('khong_xoa'), p = await t.player('muon_di'); assert.equal((await boss.post('/auth/delete', { password: 'mat-khau-test' })).status, 403);
  const cookie = p.cookie; assert.equal((await p.post('/auth/delete', { password: 'sai' })).status, 403); assert.equal((await p.post('/auth/delete', { password: 'mat-khau-test' })).status, 200);
  p.cookie = cookie; assert.equal((await p.get('/history')).status, 401);
  assert.ok(!JSON.stringify(await t.db.user.findUniqueOrThrow({ where: { id: p.id } })).includes('muon_di'));
  assert.equal((await t.anonymous().post('/auth/login', { email: 'muon_di@test.local', password: 'mat-khau-test' })).status, 401);
  assert.notEqual((await t.player('muon_di')).id, p.id);
});
test('rút tên đúng lúc giải bắt đầu không làm hỏng nhánh đấu', async () => {
  const boss = await admin('ban_to_chuc'), players = await Promise.all(['cup_a', 'cup_b', 'cup_c', 'cup_d'].map(n => t.player(n)));
  const cup = (await boss.post('/tournaments', { name: 'Cúp rút tên', size: 4, startsAt: new Date(Date.now() + 3_600_000).toISOString() })).body;
  for (const p of players) await p.post(`/tournaments/${cup.id}/join`);
  await t.db.tournament.update({ where: { id: cup.id }, data: { startsAt: new Date(Date.now() - 1) } });
  const [left] = await Promise.all([players[0]!.post(`/tournaments/${cup.id}/leave`), t.app.get(TournamentService).tick()]); assert.equal(left.status, 409);
  const entries = await t.db.tournamentEntry.count({ where: { tournamentId: cup.id } }); assert.equal(entries, 4);
});
test('danh sách giải: sắp mở lên trước, giải đã hủy chỉ hiện với quản trị viên và người đã đăng ký', async () => {
  const boss = await admin('xep_giai'), fan = await t.player('fan_giai'), other = await t.player('khach_giai');
  const open = async (name: string, hours: number) => (await boss.post('/tournaments', { name, size: 4, startsAt: new Date(Date.now() + hours * 3_600_000).toISOString() })).body.id as string;
  const far = await open('Cúp xa', 48), near = await open('Cúp gần', 2), gone = await open('Cúp hủy', 1);
  await fan.post(`/tournaments/${gone}/join`); assert.equal((await boss.call('DELETE', `/tournaments/${gone}`)).status, 200);
  const ids = async (c: typeof boss | typeof fan) => ((await c.get('/tournaments')).body as { id: string }[]).map(x => x.id);
  const seen = await ids(other); assert.ok(seen.indexOf(near) >= 0 && seen.indexOf(near) < seen.indexOf(far)); assert.ok(!seen.includes(gone));
  for (const c of [boss, fan]) { const list = await ids(c); assert.ok(list.indexOf(gone) > list.indexOf(far)); }
});
test('ẩn câu hỏi thì ván mới không dùng nữa, dù danh sách câu được giữ trong bộ nhớ', async () => {
  const boss = await admin('an_cau'), bank = t.app.get(QuestionService), [first] = await bank.pool();
  const q = await t.db.question.findUniqueOrThrow({ where: { id: first!.id } }), { id } = q;
  assert.equal((await boss.call('PUT', `/admin/questions/${id}`, { ...q, active: false })).status, 200);
  assert.ok(!(await bank.pool()).some(x => x.id === id));
  assert.equal((await boss.call('PUT', `/admin/questions/${id}`, { ...q, active: true })).status, 200);
  assert.ok((await bank.pool()).some(x => x.id === id));
  const iq = await bank.pool('iq'); assert.ok(iq.length > 0 && iq.length < (await bank.pool()).length);
});
test('bấm bắt đầu nhiều lần cùng lúc vẫn chỉ có một ván đang chạy', async () => {
  const p = await t.player('bam_nhanh');
  const all = await Promise.all(Array.from({ length: 6 }, (_, i) => p.post('/games', { mode: i % 2 ? 'SOLO' : 'ENDLESS' })));
  assert.ok(all.every(r => r.status < 300), JSON.stringify(all.map(r => r.status)));
  assert.equal(await t.db.gameSession.count({ where: { userId: p.id, status: 'ACTIVE' } }), 1);
});
