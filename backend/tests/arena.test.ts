import { startApp } from './harness.js';
import assert from 'node:assert/strict';
import { after, before, test } from 'node:test';
import { io, type Socket } from 'socket.io-client';
import { ArenaService } from '../src/arena/arena.service.js';
import { TournamentService } from '../src/tournaments/tournament.service.js';

let t: Awaited<ReturnType<typeof startApp>>;
const sockets: Socket[] = [];
before(async () => {
  t = await startApp();
  t.app.get(ArenaService).timings = { countdownMs: 50, revealMs: 60, reconnectMs: 400, waitingMs: 60_000, questionMs: 1500 };
});
after(async () => { for (const s of sockets) s.disconnect(); await t.app.close(); });

const open = (cookie: string, headers = {}) => { const s = io(t.base, { path: '/api/socket', addTrailingSlash: false, transports: ['websocket'], extraHeaders: { cookie, ...headers }, reconnection: false, forceNew: true }); sockets.push(s); return s; };
async function gamer(name: string) {
  const p = await t.player(name);
  const g = { ...p, api: p, socket: null as unknown as Socket, state: null as any, log: [] as any[],
    async connect() { const s = open(p.cookie); g.socket = s; s.on('arena:state', v => { g.state = v; g.log.push(v); }); await new Promise<void>((ok, no) => { s.once('connect', ok); s.once('connect_error', no); }); },
    emit: (event: string, body?: unknown) => g.socket.timeout(3000).emitWithAck(event, body) as Promise<{ ok: boolean; error?: string; data?: any }>,
    async until(check: (s: any) => unknown, ms = 5000) { const end = Date.now() + ms; while (!(g.state && check(g.state))) { if (Date.now() > end) throw new Error(`${name} chờ quá lâu: ${JSON.stringify(g.state)}`); await new Promise(r => setTimeout(r, 5)); } return g.state; } };
  await g.connect();
  return g;
}
type Gamer = Awaited<ReturnType<typeof gamer>>;
// Tự trả lời mọi câu cho đến khi trận kết thúc.
async function autoplay(g: Gamer, right: boolean | null) {
  for (let last = -1; ;) {
    const s = await g.until(x => x.match && (['ended', 'cancelled'].includes(x.match.phase) || (x.match.phase === 'question' && x.match.index > last)), 8000);
    if (s.match.phase !== 'question') return s.match;
    last = s.match.index;
    if (right !== null) assert.equal((await g.emit('match:answer', { index: last, choice: await t.pick(s.match.question, right) })).ok, true);
  }
}

test('không đăng nhập hoặc từ trang lạ thì không kết nối được', async () => {
  const p = await t.player('ket_noi');
  const outcome = (s: Socket) => new Promise<string>(ok => { s.once('connect_error', () => ok('bị chặn')); s.once('connect', () => ok('kết nối được')); });
  assert.deepEqual(await Promise.all([outcome(open('')), outcome(open(p.cookie, { origin: 'https://trang-la.example' })), outcome(open(p.cookie))]), ['bị chặn', 'bị chặn', 'kết nối được']);
});
test('app điện thoại kết nối đấu trường bằng token, token sai thì bị chặn', async () => {
  const p = await t.player('app_dau'), login = await t.anonymous().call('POST', '/auth/login', { email: 'app_dau@test.local', password: 'mat-khau-test' }, { 'x-client': 'mobile' });
  const outcome = (s: Socket) => new Promise<string>(ok => { s.once('connect_error', () => ok('bị chặn')); s.once('connect', () => ok('kết nối được')); });
  const origin = 'http://192.168.1.5:5173'; // Android tự gắn Origin theo địa chỉ máy chủ
  assert.deepEqual(await Promise.all([outcome(open('', { authorization: `Bearer ${login.body.token}`, origin })), outcome(open(p.cookie, { authorization: 'Bearer sai', origin }))]), ['kết nối được', 'bị chặn']);
});
test('ghép trận xếp hạng: cùng câu hỏi, chấm phía máy chủ, cập nhật điểm hạng', async () => {
  const [a, b] = [await gamer('hang_a'), await gamer('hang_b')];
  await a.emit('queue:join'); assert.ok(a.state.searching);
  await b.emit('queue:join');
  const [ma, mb] = await Promise.all([autoplay(a, true), autoplay(b, false)]);
  assert.equal(ma.phase, 'ended'); assert.equal(ma.id, mb.id);
  const texts = (g: Gamer) => [...new Set(g.log.filter(s => s.match?.question).map(s => s.match.question.text))];
  assert.equal(texts(a).length, 7); assert.deepEqual(texts(a), texts(b));
  // Trước khi công bố, không gói tin nào được chứa đáp án hoặc lựa chọn của đối thủ.
  for (const s of [...a.log, ...b.log].filter(s => s.match?.phase === 'question')) { assert.equal(s.match.reveal, null); assert.equal(s.match.rival.last, null); assert.ok(!JSON.stringify(s).includes('explanation') && !JSON.stringify(s).includes('answerIndex')); }
  const r = (await a.api.get(`/matches/${ma.id}/result`)).body;
  assert.deepEqual([r.me.result, r.rival.result, r.me.correctCount, r.rival.correctCount, r.me.ratingAfter, r.rival.ratingAfter], ['WIN', 'LOSE', 7, 0, 1016, 984]);
  assert.ok(r.unlocked.some((u: any) => u.code === 'wins-1'));
  const board = (await a.api.get('/leaderboard?period=rating')).body; assert.equal(board.entries[0].username, 'hang_a'); assert.equal(board.me.rank, 1);
  const spy = await t.player('ngoai_cuoc'); assert.equal((await spy.get(`/matches/${ma.id}/result`)).status, 404);
  assert.equal((await b.api.get('/history')).body[0].result, 'LOSE');
});
test('phòng riêng bằng mã: vào phòng, chặn người thứ ba, hòa, không đổi điểm hạng', async () => {
  const [a, b, c] = [await gamer('phong_a'), await gamer('phong_b'), await gamer('phong_c')];
  const { code } = (await a.emit('room:create')).data; assert.match(code, /^[A-Z2-9]{6}$/);
  assert.equal((await a.emit('room:create')).ok, false); assert.equal((await b.emit('room:join', { code: 'SAIMA2' })).ok, false);
  assert.equal((await b.emit('room:join', { code: code.toLowerCase() })).ok, true);
  assert.equal((await c.emit('room:join', { code })).ok, false); assert.equal((await b.emit('queue:join')).ok, false);
  const [m] = await Promise.all([autoplay(a, false), autoplay(b, false)]);
  const r = (await a.api.get(`/matches/${m.id}/result`)).body;
  assert.deepEqual([r.type, r.me.result, r.rival.result, r.me.ratingAfter], ['PRIVATE', 'DRAW', 'DRAW', 1000]);
  assert.equal((await t.db.user.findUniqueOrThrow({ where: { id: a.id } })).draws, 0);
  assert.equal((await a.emit('room:create')).ok, true, 'xong trận thì tạo được phòng mới');
  await a.emit('room:leave'); await a.until(s => s.match?.phase === 'cancelled');
});
test('đấu lại: phải cả hai đồng ý, người ngoài không chen vào được', async () => {
  const [a, b, c] = [await gamer('lai_a'), await gamer('lai_b'), await gamer('lai_c')], offers: any[] = [];
  b.socket.on('arena:rematch', o => offers.push(o));
  await b.emit('room:join', { code: (await a.emit('room:create')).data.code });
  const [m] = await Promise.all([autoplay(a, true), autoplay(b, false)]), body = { matchId: m.id };
  assert.equal((await c.emit('match:rematch', body)).ok, false); assert.equal((await a.emit('match:rematch', { matchId: 'x' })).ok, false);
  assert.equal((await a.emit('match:rematch', body)).ok, true); assert.equal((await a.emit('match:rematch', body)).ok, true);
  assert.ok(offers.length >= 1); assert.deepEqual([offers[0].matchId, a.state.match?.phase], [m.id, 'ended'], 'một người bấm thì chưa vào trận');
  assert.equal((await b.emit('match:rematch', body)).ok, true);
  const again = (await a.until(s => s.match?.phase === 'question')).match; assert.notEqual(again.id, m.id); assert.equal((await b.until(s => s.match?.id === again.id)).match.type, 'PRIVATE');
  assert.equal((await b.emit('match:rematch', body)).ok, false, 'mỗi trận chỉ đấu lại một lần từ lời mời đó');
  await a.emit('room:leave'); await b.until(s => s.match?.phase === 'ended');
  a.socket.disconnect(); await new Promise(r => setTimeout(r, 50));
  assert.equal((await b.emit('match:rematch', { matchId: again.id })).error, 'Đối thủ đã rời đi');
});
test('trả lời sai luật bị từ chối, hết giờ thì trận tự đi tiếp', async () => {
  const [a, b] = [await gamer('gio_a'), await gamer('gio_b')];
  t.app.get(ArenaService).timings = { countdownMs: 50, revealMs: 60, reconnectMs: 400, waitingMs: 60_000, questionMs: 200 };
  await b.emit('room:join', { code: (await a.emit('room:create')).data.code });
  const s = await a.until(x => x.match?.phase === 'question'), choice = await t.pick(s.match.question);
  assert.equal((await a.emit('match:answer', { index: 3, choice })).ok, false); assert.equal((await a.emit('match:answer', { index: 0, choice: 99 })).ok, false);
  assert.equal((await a.emit('match:answer', { index: 0, choice })).ok, true); assert.equal((await a.emit('match:answer', { index: 0, choice })).ok, false, 'chỉ trả lời một lần');
  const [ma] = await Promise.all([autoplay(a, null), autoplay(b, null)]);
  const r = (await a.api.get(`/matches/${ma.id}/result`)).body;
  assert.deepEqual([r.me.result, r.me.correctCount, r.answers.length, r.answers[1].choice], ['WIN', 1, 7, null]);
  t.app.get(ArenaService).timings = { countdownMs: 50, revealMs: 60, reconnectMs: 400, waitingMs: 60_000, questionMs: 1500 };
});
test('mất kết nối: quay lại kịp thì chơi tiếp, đi luôn thì xử thua', async () => {
  const [a, b] = [await gamer('mang_a'), await gamer('mang_b')];
  await b.emit('room:join', { code: (await a.emit('room:create')).data.code });
  await a.until(s => s.match?.phase === 'question');
  b.socket.disconnect(); const gone = await a.until(s => s.match?.rival.online === false); assert.ok(gone.match.rival.reconnectMs > 0);
  b.state = null; await b.connect(); await b.until(s => s.match?.id === gone.match.id); await a.until(s => s.match.rival.online);
  b.socket.disconnect();
  const m = (await a.until(s => s.match?.phase === 'ended')).match, r = (await a.api.get(`/matches/${m.id}/result`)).body;
  assert.deepEqual([r.me.result, r.rival.result, r.rival.forfeited, r.rival.xpEarned], ['WIN', 'LOSE', true, 0]);
});
test('bỏ cuộc thì thua, cả hai rời đi thì trận bị hủy', async () => {
  const [a, b] = [await gamer('bo_a'), await gamer('bo_b')];
  await a.emit('queue:join'); await b.emit('queue:join');
  await a.until(s => s.match?.phase === 'question'); await a.emit('room:leave');
  const m = (await b.until(s => s.match?.phase === 'ended')).match;
  const r = (await b.api.get(`/matches/${m.id}/result`)).body; assert.deepEqual([r.me.result, r.rival.forfeited, r.rival.ratingAfter], ['WIN', true, 984]);
  await a.emit('queue:join'); await b.emit('queue:join');
  const m2 = (await a.until(s => s.match?.phase === 'question')).match; a.socket.disconnect(); b.socket.disconnect();
  await new Promise(done => setTimeout(done, 700));
  assert.equal((await t.db.match.findUniqueOrThrow({ where: { id: m2.id } })).status, 'CANCELLED');
  assert.equal(await t.db.match.count({ where: { status: 'ACTIVE' } }), 0);
});
test('giải đấu: đăng ký có giới hạn, đấu loại đến khi có vô địch, người vắng bị loại', async () => {
  const players = [] as Gamer[]; for (const n of ['giai_1', 'giai_2', 'giai_3', 'giai_4']) players.push(await gamer(n));
  const admin = await t.player('giai_admin'), late = await t.player('giai_tre'); await t.db.user.update({ where: { id: admin.id }, data: { role: 'ADMIN' } });
  const startsAt = new Date(Date.now() + 3_600_000).toISOString();
  assert.equal((await late.post('/tournaments', { name: 'Tự tạo', size: 4, startsAt })).status, 403); assert.equal((await admin.post('/tournaments', { name: 'Cúp thử', size: 5, startsAt })).status, 400);
  const cup = (await admin.post('/tournaments', { name: 'Cúp thử', size: 4, startsAt })).body;
  await players[0]!.api.post(`/tournaments/${cup.id}/join`); assert.equal((await players[0]!.api.post(`/tournaments/${cup.id}/leave`)).body.joined, false);
  const joins = await Promise.all([...players.map(p => p.api), late].map(p => p.post(`/tournaments/${cup.id}/join`)));
  assert.deepEqual(joins.map(r => r.status).sort(), [200, 200, 200, 200, 409], 'năm người bấm cùng lúc chỉ nhận bốn');
  const inside = (await t.db.tournamentEntry.findMany({ where: { tournamentId: cup.id } })).map(e => e.userId);
  // Người vào được: ba người chơi đúng hết hoặc sai hết, một người tắt máy.
  const present = players.filter(p => inside.includes(p.id)), star = present[0]!, absent = present.at(-1)!;
  await t.db.user.update({ where: { id: star.id }, data: { rating: 1500 } }); await t.db.user.update({ where: { id: absent.id }, data: { rating: 1400 } });
  absent.socket.disconnect();
  await t.db.tournament.update({ where: { id: cup.id }, data: { startsAt: new Date() } });
  const cups = t.app.get(TournamentService), done = async () => (await t.db.tournament.findUniqueOrThrow({ where: { id: cup.id } })).status === 'FINISHED';
  const seen = new Set<string>();
  const drive = async (g: Gamer) => { while (!await done()) { const m = g.state?.match; if (m?.phase === 'question' && m.myChoice === null && !seen.has(`${g.id}${m.id}${m.index}`)) { seen.add(`${g.id}${m.id}${m.index}`); await g.emit('match:answer', { index: m.index, choice: await t.pick(m.question, g === star) }); } await new Promise(r => setTimeout(r, 15)); } };
  const loop = (async () => { while (!await done()) { await cups.tick(); await new Promise(r => setTimeout(r, 100)); } })();
  await Promise.all([loop, ...present.filter(p => p !== absent).map(drive)]);
  const d = (await star.api.get(`/tournaments/${cup.id}`)).body;
  assert.equal(d.status, 'FINISHED'); assert.equal(d.matches.length, 3); assert.ok(d.matches.every((m: any) => m.winner));
  assert.equal(d.players.find((p: any) => p.place === 1).username, star.state && (await t.db.user.findUniqueOrThrow({ where: { id: star.id } })).username);
  assert.deepEqual(d.players.map((p: any) => p.place).sort(), [1, 2, 3, 3]);
  const u = await t.db.user.findUniqueOrThrow({ where: { id: star.id } }); assert.ok(u.xp >= 500); assert.equal(u.rating, 1500, 'giải đấu không đổi điểm hạng');
});
test('đổi mật khẩu thì các kết nối mở bằng phiên cũ bị ngắt', async () => {
  const g = await gamer('doi_mat_khau'), old = g.api.cookie, stranger = await gamer('khong_lien_quan'), other = open(old);
  await new Promise<void>(ok => other.once('connect', ok));
  const cut = Promise.all([g.socket, other].map(s => new Promise<string>(ok => s.once('disconnect', ok))));
  assert.equal((await g.api.post('/auth/password', { current: 'mat-khau-test', next: 'mat-khau-moi' })).status, 200);
  await cut; assert.equal(stranger.socket.connected, true);
  const again = (cookie: string) => new Promise<string>(ok => { const s = open(cookie); s.once('connect', () => ok('được')); s.once('connect_error', () => ok('bị chặn')); });
  assert.deepEqual([await again(old), await again(g.api.cookie)], ['bị chặn', 'được']);
});
test('rớt mạng đúng lúc vào phòng thì bị xử vắng mặt, đối thủ không phải chờ hết trận', async () => {
  const host = await gamer('chu_phong_cho'), ghost = await t.player('khach_rot_mang'), { data } = await host.emit('room:create');
  await t.app.get(ArenaService).joinRoom(ghost.id, data.code); // người này không còn kết nối nào
  const end = await host.until(s => s.match?.phase === 'ended'), r = (await host.api.get(`/matches/${end.match.id}/result`)).body;
  assert.deepEqual([r.me.result, r.rival.forfeited], ['WIN', true]);
});
