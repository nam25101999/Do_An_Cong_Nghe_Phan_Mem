import { startApp } from './harness.js';
import assert from 'node:assert/strict';
import { after, before, test } from 'node:test';
import { io, type Socket } from 'socket.io-client';
import { ArenaService } from '../src/arena/arena.service.js';
import { Cache } from '../src/core/cache.service.js';
import { QuestionService } from '../src/game/question.service.js';

let t: Awaited<ReturnType<typeof startApp>>;
const sockets: Socket[] = [];
before(async () => { t = await startApp(); t.app.get(ArenaService).timings = { countdownMs: 50, revealMs: 60, reconnectMs: 400, waitingMs: 60_000, questionMs: 600 }; });
after(async () => { for (const s of sockets) s.disconnect(); await t.app.close(); });
async function online(cookie: string) {
  const s = io(t.base, { path: '/api/socket', addTrailingSlash: false, transports: ['websocket'], extraHeaders: { cookie }, reconnection: false, forceNew: true }); sockets.push(s);
  await new Promise<void>((ok, no) => { s.once('connect', ok); s.once('connect_error', no); });
  return s;
}
const names = (l: any[]) => l.map(x => x.username);

test('kết bạn: mời, chấp nhận, từ chối, hai bên mời nhau cùng lúc', async () => {
  const [a, b, c] = [await t.player('ban_a'), await t.player('ban_b'), await t.player('ban_c')];
  assert.equal((await a.post('/friends', { username: 'ban_a' })).status, 400); assert.equal((await a.post('/friends', { username: 'khong_co' })).status, 404); assert.equal((await a.post('/friends', { username: '' })).status, 400);
  assert.deepEqual((await a.post('/friends', { username: '@Ban_B' })).body, { relation: 'sent' }); assert.deepEqual((await a.post('/friends', { username: 'ban_b' })).body, { relation: 'sent' }, 'mời lại không tạo thêm');
  assert.equal((await a.post('/friends/ban_b/accept')).status, 404, 'người mời không tự chấp nhận thay được');
  const inbox = (await b.get('/friends')).body; assert.deepEqual([names(inbox.friends), names(inbox.incoming), names(inbox.outgoing)], [[], ['ban_a'], []]);
  assert.ok((await b.get('/notifications')).body.some((n: any) => n.kind === 'friend')); assert.equal((await b.get('/players/ban_a')).body.relation, 'received');
  assert.equal((await b.post('/friends/ban_a/accept')).status, 200); assert.deepEqual(names((await a.get('/friends')).body.friends), ['ban_b']); assert.equal((await a.get('/players/ban_b')).body.relation, 'friends');
  await Promise.all([a.post('/friends', { username: 'ban_c' }), c.post('/friends', { username: 'ban_a' })]);
  assert.equal(await t.db.friendship.count(), 2); assert.ok(names((await c.get('/friends')).body.friends).includes('ban_a'), 'mời nhau cùng lúc thì thành bạn');
  await a.call('DELETE', '/friends/ban_c'); assert.deepEqual((await c.get('/friends')).body.friends, []);
  assert.ok(!JSON.stringify((await a.get('/friends')).body).includes('@test.local'), 'không lộ email'); assert.equal((await t.anonymous().get('/friends')).status, 401);
});
test('hoạt động: chỉ bạn bè mới thấy, xóa tài khoản thì mất', async () => {
  const [a, b, x] = [await t.player('hd_a'), await t.player('hd_b'), await t.player('hd_la')];
  const g = (await b.post('/games', { mode: 'ENDLESS' })).body; await b.post(`/games/${g.id}/answer`, { index: 0, choice: await t.pick(g.question) }); await b.post(`/games/${g.id}/quit`);
  await a.post('/friends', { username: 'hd_b' }); assert.deepEqual((await a.get('/friends/activity')).body, [], 'lời mời đang chờ thì chưa thấy gì');
  await b.post('/friends/hd_a/accept'); const feed = (await a.get('/friends/activity')).body;
  assert.ok(feed.some((f: any) => f.kind === 'game' && f.mode === 'ENDLESS' && f.player.username === 'hd_b')); assert.ok(feed.some((f: any) => f.kind === 'achievement'));
  assert.deepEqual((await x.get('/friends/activity')).body, []);
  await b.post('/auth/delete', { password: 'mat-khau-test' }); assert.deepEqual([(await a.get('/friends')).body.friends, (await a.get('/friends/activity')).body], [[], []]);
});
test('mời bạn vào phòng: phải là bạn, đang trực tuyến và mình đã tạo phòng', async () => {
  const [a, b, x] = [await t.player('moi_a'), await t.player('moi_b'), await t.player('moi_la')], [sa, sb] = [await online(a.cookie), await online(b.cookie)]; await online(x.cookie);
  const invite = async (username: string) => { await new Promise(r => setTimeout(r, 3050)); return sa.emitWithAck('room:invite', { username }); };
  await a.post('/friends', { username: 'moi_b' }); await b.post('/friends/moi_a/accept');
  assert.equal((await sa.emitWithAck('room:invite', { username: 'moi_b' })).ok, false, 'chưa có phòng');
  const { code } = (await sa.emitWithAck('room:create')).data, got = new Promise<any>(ok => sb.once('arena:invite', ok));
  assert.equal((await invite('moi_la')).ok, false, 'người lạ thì không mời được'); assert.equal((await invite('moi_b')).ok, true);
  assert.equal((await sa.emitWithAck('room:invite', { username: 'moi_b' })).ok, false, 'mời dồn dập bị chặn');
  assert.deepEqual(await got, { code, from: 'Người moi_a' }); assert.equal((await sb.emitWithAck('room:join', { code })).ok, true); await sa.emitWithAck('room:leave');
});
test('hai người mời nhau cùng lúc: nhận lời thì phòng của mình tự đóng', async () => {
  const [a, b] = [await t.player('cheo_a'), await t.player('cheo_b')], [sa, sb] = [await online(a.cookie), await online(b.cookie)];
  const mine = (await sa.emitWithAck('room:create')).data.code, theirs = (await sb.emitWithAck('room:create')).data.code;
  assert.equal((await sb.emitWithAck('room:join', { code: 'KHONG1' })).ok, false); assert.equal((await sa.emitWithAck('room:join', { code: theirs })).ok, true, 'mã sai không làm mất phòng của b');
  assert.equal((await sb.emitWithAck('room:join', { code: mine })).ok, false, 'phòng cũ của a đã đóng');
  assert.equal((await sa.emitWithAck('room:create')).ok, false, 'đang trong trận thì không rời đi bằng cách mở phòng khác'); await sa.emitWithAck('room:leave');
});
test('bảng xếp hạng bạn bè: chỉ có mình và bạn, bằng điểm thì đồng hạng', async () => {
  const [a, b, c, x] = [await t.player('bxh_a'), await t.player('bxh_b'), await t.player('bxh_c'), await t.player('bxh_la')];
  for (const f of [b, c]) { await a.post('/friends', { username: f === b ? 'bxh_b' : 'bxh_c' }); await f.post('/friends/bxh_a/accept'); }
  await t.db.ranking.createMany({ data: [[a, 500], [b, 900], [c, 500], [x, 9000]].map(([p, score]) => ({ userId: (p as typeof a).id, period: 'ALL', score: score as number })) });
  const board = (await a.get('/leaderboard?period=all&friends=1')).body;
  assert.deepEqual(board.entries.map((e: any) => [e.username, e.rank]).sort(), [['bxh_a', 2], ['bxh_b', 1], ['bxh_c', 2]]); assert.deepEqual(board.me, { rank: 2, score: 500 });
  assert.ok(names((await a.get('/leaderboard?period=all')).body.entries).includes('bxh_la')); assert.deepEqual((await a.get('/leaderboard?period=rating&friends=1')).body, { entries: [], me: null });
});
test('khung avatar: chỉ dùng được khung đã mở', async () => {
  const p = await t.player('khung'), save = (frame: string) => p.call('PATCH', '/players/me', { displayName: 'Khung', avatar: 'bee', frame });
  assert.deepEqual((await p.get('/frames')).body.filter((f: any) => f.unlocked).map((f: any) => f.code), ['rank']);
  assert.equal((await save('crown')).status, 409); assert.equal((await save('vang')).status, 400);
  await t.db.user.update({ where: { id: p.id }, data: { wins: 20 } }); assert.equal((await save('crown')).body.user.frame, 'crown');
  assert.equal((await p.call('PATCH', '/players/me', { displayName: 'Khung', avatar: 'bee' })).body.user.frame, 'crown', 'không gửi khung thì giữ nguyên'); assert.equal((await p.get('/players/khung')).body.frame, 'crown');
});
test('câu trí nhớ: hình bị giấu đúng lúc, trả lời sớm bị từ chối, không mất thời gian trả lời', async () => {
  const p = await t.player('tri_nho'), q = await t.db.question.findFirstOrThrow({ where: { category: { slug: 'tri-nho' }, difficulty: 'EASY' } });
  await t.db.question.update({ where: { id: q.id }, data: { memorizeMs: 700 } }); t.app.get(QuestionService).changed(); // sửa thẳng database nên phải tự xóa bộ nhớ đệm
  const s = (await p.post('/games', { mode: 'SOLO', category: 'tri-nho' })).body; await t.db.gameSession.update({ where: { id: s.id }, data: { questionIds: [q.id, ...Array(9).fill(q.id)], questionStartedAt: new Date(Date.now() + 700) } });
  const early = (await p.get(`/games/${s.id}`)).body.question; assert.ok(early.memory && early.memorizeMs > 0 && early.memorizeMs <= 700 && early.figure === q.figure && early.remainingMs > early.limitMs);
  assert.equal((await p.post(`/games/${s.id}/answer`, { index: 0, choice: 0 })).status, 409);
  await new Promise(r => setTimeout(r, 750)); const later = (await p.get(`/games/${s.id}`)).body.question; assert.deepEqual([later.figure, later.memorizeMs], [null, 0]);
  const done = (await p.post(`/games/${s.id}/answer`, { index: 0, choice: await t.pick(later) })).body; assert.equal(done.reveal.correct, true); assert.equal(done.question.figure, q.figure, 'công bố đáp án thì hiện lại hình');
  assert.ok((await t.db.gameAnswer.findFirstOrThrow({ where: { sessionId: s.id } })).timeMs < 500, 'thời gian ghi nhớ không tính vào thời gian trả lời');
  const next = (await p.post(`/games/${s.id}/next`)).body.question; assert.ok(next.memorizeMs > 0, 'câu sau cũng có thời gian ghi nhớ');
  for (let i = 0; i < 30; i++) { const [id] = await t.app.get(QuestionService).choose(1, { difficulty: 'EASY', noMemory: true }); assert.notEqual(id, q.id); }
  await t.db.question.update({ where: { id: q.id }, data: { memorizeMs: null } });
});
test('câu trí nhớ trong trận 1v1: chỉ nhận đáp án sau khi hình bị giấu', async () => {
  const p = await t.player('nho_dau'), s = await online(p.cookie); await t.db.question.updateMany({ data: { memorizeMs: 300 } });
  const early: any[] = [], end = new Promise<any>(ok => s.on('arena:state', async ({ match: m }) => {
    if (m?.phase === 'question' && m.index === 0 && m.myChoice === null && !early.length) { early.push(m, await s.emitWithAck('match:answer', { index: 0, choice: 0 })); setTimeout(async () => { early.push(await s.emitWithAck('match:answer', { index: 0, choice: 0 })); ok(m); }, 350); }
  }));
  await s.emitWithAck('practice:start', { level: 'EASY' }); await end; await t.db.question.updateMany({ data: { memorizeMs: null } });
  assert.ok(early[0].question.memorizeMs > 0 && early[0].remainingMs > 600); assert.deepEqual([early[1].ok, early[2].ok], [false, true]); await s.emitWithAck('room:leave');
});
test('dấu hiệu gian lận: trả lời đúng nhanh bất thường và nhường điểm', async () => {
  const boss = await t.player('soi'), fast = await t.player('sieu_nhanh'), slow = await t.player('binh_thuong'), q = await t.db.question.findFirstOrThrow(); await t.db.user.update({ where: { id: boss.id }, data: { role: 'ADMIN' } });
  for (const [p, timeMs] of [[fast, 400], [slow, 6000]] as const) await t.db.gameAnswer.createMany({ data: Array.from({ length: 35 }, (_, orderIndex) => ({ userId: p.id, orderIndex, questionId: q.id, choice: 0, correct: true, points: 100, timeMs })) });
  for (let i = 0; i < 6; i++) await t.db.match.create({ data: { type: 'RANKED', status: 'FINISHED', finishedAt: new Date(), questionIds: [], participants: { create: [{ userId: fast.id, ratingBefore: 1000, result: 'WIN' }, { userId: slow.id, ratingBefore: 1000, result: 'LOSE', forfeited: true }] } } });
  assert.equal((await fast.get('/admin/suspects')).status, 403);
  const r = (await boss.get('/admin/suspects')).body; assert.deepEqual(names(r.fast), ['sieu_nhanh']); assert.equal(r.fast[0].medianMs, 400);
  assert.deepEqual(r.pairs, [{ winner: 'sieu_nhanh', loser: 'binh_thuong', matches: 6, wins: 6, forfeits: 6 }]); assert.ok(t.app.get(Cache));
});
test('số liệu nhất quán giữa hồ sơ, bảng xếp hạng, lịch sử và thống kê', async () => {
  const p = await t.player('nhat_quan');
  for (let n = 0; n < 2; n++) { let s = (await p.post('/games', { mode: 'SOLO' })).body; while (s.status === 'ACTIVE') { if (s.reveal) s = (await p.post(`/games/${s.id}/next`)).body; s = (await p.post(`/games/${s.id}/answer`, { index: s.index, choice: await t.pick(s.question, s.index % 3 > 0) })).body; } }
  const part = (await p.post('/games', { mode: 'SOLO' })).body; await p.post(`/games/${part.id}/answer`, { index: 0, choice: 0 }); // ván dở không được lẫn vào số liệu
  const [me, profile, history, board, days] = [(await p.get('/auth/me')).body.user, (await p.get('/players/me')).body, (await p.get('/history')).body, (await p.get('/leaderboard?period=all')).body, (await p.get('/analytics')).body.days];
  const sum = (k: string) => history.reduce((s: number, h: any) => s + h[k], 0), cat = (k: string) => profile.byCategory.reduce((s: number, c: any) => s + c[k], 0);
  assert.deepEqual([profile.xp, profile.rating, profile.level, profile.tier], [me.xp, me.rating, me.level, me.tier]);
  assert.deepEqual([profile.stats.gamesPlayed, profile.stats.correctAnswers, profile.stats.totalAnswers], [history.length, sum('correctCount'), 20]); assert.deepEqual([cat('correct'), cat('total')], [profile.stats.correctAnswers, 20]);
  assert.equal(board.me.score, sum('score')); assert.deepEqual([days.at(-1).games, days.at(-1).xp, days.at(-1).correct, days.at(-1).answers], [2, sum('xpEarned'), sum('correctCount'), 20]);
  const bonus = await t.db.userAchievement.findMany({ where: { userId: p.id }, include: { achievement: true } }); assert.equal(me.xp, sum('xpEarned') + bonus.reduce((s, b) => s + b.achievement.xpReward, 0), 'XP bằng tổng các ván cộng thưởng thành tựu');
});
