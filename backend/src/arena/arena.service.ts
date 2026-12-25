import { Injectable, Logger, type OnModuleDestroy, type OnModuleInit } from '@nestjs/common';
import { randomInt, randomUUID } from 'node:crypto';
import { Db } from '../core/db.service.js';
import { ProgressService } from '../game/progress.service.js';
import { QuestionService } from '../game/question.service.js';
import type { MatchType } from '../generated/prisma/client.js';
import { eloDelta } from '../game/scoring.js';
import { publicPlayer } from '../players/player.view.js';
import { BOT_USERNAME } from '../players/system-user.js';
import { botMove, type BotLevel } from './bot.js';
import { MatchRoom, TIMINGS, type Outcome, type PlayerCard, type RoomHooks, type Timings } from './match-room.js';
import { Matchmaker } from './matchmaker.js';

export const MATCH_LENGTH = 7;
const CODE_CHARS = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789'; // bỏ các ký tự dễ nhầm
const REMATCH_MS = 2 * 60_000, ASK_MS = 30_000; // thời gian còn mời đấu lại được, và thời hạn của một lời mời
export class ArenaError extends Error {}

// Trận đang diễn ra nằm trong bộ nhớ của tiến trình này; kết quả được ghi vào database khi kết thúc.
@Injectable()
export class ArenaService implements OnModuleInit, OnModuleDestroy {
  timings: Timings = TIMINGS;
  send: (userId: string, event: string, payload: unknown) => void = () => {};
  isOnline: (userId: string) => boolean = () => true;
  onlineCount: () => number = () => 0;
  // Giải đấu đăng ký để biết ai đi tiếp; chạy sau khi kết quả đã được lưu.
  onTournamentResult: (matchId: string, winnerId: string) => void = () => {};
  private readonly log = new Logger('Arena');
  private readonly queue = new Matchmaker();
  private readonly rooms = new Map<string, MatchRoom>();
  private readonly byUser = new Map<string, MatchRoom>();
  private readonly bots = new Map<string, { userId: string; level: BotLevel; asked: number; choice: number }>(); // theo mã phòng
  private readonly rematches = new Map<string, { users: string[]; asked: Map<string, number>; timer: NodeJS.Timeout }>(); // theo mã trận phòng riêng vừa xong
  private ticker?: NodeJS.Timeout;

  constructor(private readonly db: Db, private readonly questions: QuestionService, private readonly progress: ProgressService) {}
  async onModuleInit() {
    // Máy chủ khởi động lại thì các trận dở dang không thể tiếp tục.
    await this.db.match.updateMany({ where: { status: { in: ['WAITING', 'ACTIVE'] } }, data: { status: 'CANCELLED', finishedAt: new Date() } });
    this.ticker = setInterval(() => { this.pair().catch(e => this.log.error(e)); }, 1000);
  }
  onModuleDestroy() { clearInterval(this.ticker); for (const r of this.rematches.values()) clearTimeout(r.timer); for (const r of this.rooms.values()) r.dispose(); }

  private async card(userId: string, allowBanned = false): Promise<PlayerCard> {
    const u = await this.db.user.findUniqueOrThrow({ where: { id: userId } });
    if (u.banned && !allowBanned) throw new ArenaError('Tài khoản này đang bị khóa');
    return { userId, ...publicPlayer(u) };
  }
  private assertFree(userId: string) { if (this.byUser.has(userId)) throw new ArenaError('Bạn đang ở trong một trận hoặc một phòng khác'); }

  async joinQueue(userId: string) {
    this.assertFree(userId);
    const { rating } = await this.card(userId);
    this.assertFree(userId);
    this.queue.add(userId, rating);
    this.sync(userId);
  }
  leaveQueue(userId: string) { this.queue.remove(userId); this.sync(userId); }
  private async pair() {
    for (const [a, b] of this.queue.takePairs()) {
      const ready = [a, b].filter(w => this.isOnline(w.userId) && !this.byUser.has(w.userId));
      if (ready.length < 2) { for (const w of ready) this.queue.add(w.userId, w.rating, w.since); continue; }
      const room = this.open('RANKED', null);
      // Giữ chỗ ngay để không ai vào được phòng khác trong lúc đọc dữ liệu.
      this.byUser.set(a.userId, room); this.byUser.set(b.userId, room);
      try { const cards = [await this.card(a.userId), await this.card(b.userId)]; for (const c of cards) room.join(c); }
      catch (e) { this.log.error(e); this.close(room); for (const w of [a, b]) this.sync(w.userId); }
      for (const w of [a, b]) if (!this.isOnline(w.userId)) room.disconnect(w.userId);
    }
  }
  async createRoom(userId: string) {
    this.assertFree(userId); this.queue.remove(userId);
    const card = await this.card(userId);
    this.assertFree(userId);
    let code: string;
    do code = Array.from({ length: 6 }, () => CODE_CHARS[randomInt(CODE_CHARS.length)]).join(''); while ([...this.rooms.values()].some(r => r.code === code));
    const room = this.open('PRIVATE', code);
    this.byUser.set(userId, room);
    room.join(card);
    if (!this.isOnline(userId)) room.disconnect(userId); // rớt mạng trong lúc đọc dữ liệu
    return { code };
  }
  // Mời một người bạn đang trực tuyến vào phòng riêng của mình.
  async invite(userId: string, username: string) {
    const room = this.byUser.get(userId);
    if (!room?.code || room.phase !== 'waiting') throw new ArenaError('Bạn cần tạo phòng trước khi mời');
    const me = await this.card(userId), friend = await this.db.user.findFirst({ where: { username, banned: false, OR: [
      { friendsA: { some: { userBId: userId, acceptedAt: { not: null } } } }, { friendsB: { some: { userAId: userId, acceptedAt: { not: null } } } }] } });
    if (!friend) throw new ArenaError('Người này không có trong danh sách bạn bè');
    if (!this.isOnline(friend.id)) throw new ArenaError(`${friend.displayName} không trực tuyến`);
    const r = this.byUser.get(friend.id);
    if (r && r.phase !== 'waiting') throw new ArenaError(`${friend.displayName} đang trong trận khác`);
    this.send(friend.id, 'arena:invite', { code: room.code, from: me.displayName });
  }
  async joinRoom(userId: string, code: string) {
    const card = await this.card(userId), room = [...this.rooms.values()].find(r => r.code === code.trim().toUpperCase());
    if (!room || room.over) throw new ArenaError('Không tìm thấy phòng này, bạn kiểm tra lại mã nhé');
    const own = this.byUser.get(userId);
    if (own === room) return this.sync(userId);
    if (room.phase !== 'waiting' || room.players.size >= 2) throw new ArenaError('Phòng này đã đủ người');
    // Đang ngồi một mình trong phòng của mình mà nhận lời mời thì đóng phòng đó, để hai người mời nhau cùng lúc không bị kẹt.
    if (own?.code && own.phase === 'waiting' && own.players.size === 1) this.close(own);
    this.assertFree(userId);
    this.queue.remove(userId);
    this.byUser.set(userId, room);
    room.join(card);
    if (!this.isOnline(userId)) room.disconnect(userId);
  }
  // Đấu lại sau trận phòng riêng: người đầu bấm là lời mời, người kia cũng bấm thì vào trận mới.
  async rematch(userId: string, matchId: string) {
    const r = this.rematches.get(matchId), rivalId = r?.users.find(id => id !== userId);
    if (!r || !rivalId || !r.users.includes(userId)) throw new ArenaError('Lời mời đã hết hạn, bạn tạo phòng mới nhé');
    this.assertFree(userId);
    if (!this.isOnline(rivalId)) throw new ArenaError('Đối thủ đã rời đi');
    if (this.byUser.has(rivalId)) throw new ArenaError('Đối thủ đang ở một trận khác');
    if (Date.now() - (r.asked.get(rivalId) ?? 0) > ASK_MS) {
      r.asked.set(userId, Date.now());
      this.send(rivalId, 'arena:rematch', { matchId, from: (await this.card(userId)).displayName });
      return;
    }
    clearTimeout(r.timer); this.rematches.delete(matchId);
    const room = this.open('PRIVATE', null);
    for (const id of r.users) { this.queue.remove(id); this.byUser.set(id, room); }
    try { const cards = [await this.card(rivalId), await this.card(userId)]; for (const c of cards) room.join(c); }
    catch (e) { this.close(room); for (const id of r.users) this.sync(id); throw e; }
    for (const id of r.users) if (!this.isOnline(id)) room.disconnect(id);
  }
  // Luyện tập với máy: đối thủ được ghi rõ là máy, không tính điểm hạng.
  async startPractice(userId: string, level: BotLevel) {
    this.assertFree(userId); this.queue.remove(userId);
    const [card, bot] = [await this.card(userId), await this.bot()];
    this.assertFree(userId);
    const room = this.open('PRACTICE', null);
    this.byUser.set(userId, room);
    this.bots.set(room.id, { userId: bot.id, level, asked: -1, choice: 0 });
    room.join(card);
    room.join({ userId: bot.id, ...publicPlayer(bot) });
    if (!this.isOnline(userId)) room.disconnect(userId);
  }
  private bot() {
    return this.db.user.upsert({ where: { username: BOT_USERNAME }, update: {}, create: { username: BOT_USERNAME, email: `${BOT_USERNAME}@may.invalid`, displayName: 'Máy luyện tập', avatar: 'robot', passwordHash: '!', banned: true } });
  }
  private playBot(room: MatchRoom) {
    const bot = this.bots.get(room.id), index = room.index;
    if (!bot || room.phase !== 'question' || bot.asked === index) return;
    const { choice, afterMs } = botMove(bot.level, room.id, room.questions[index]!, room.limitMs);
    bot.asked = index; bot.choice = choice;
    setTimeout(() => room.answer(bot.userId, index, choice), afterMs + (room.questions[index]!.memorizeMs ?? 0)).unref();
  }
  // Mở trận của giải đấu. Trả về null nếu một trong hai người còn đang đấu trận khác.
  async openTournamentRoom(userIds: [string, string]): Promise<string | null> {
    const cards = [await this.card(userIds[0], true), await this.card(userIds[1], true)];
    for (const id of userIds) { const r = this.byUser.get(id); if (r?.phase === 'waiting') r.cancel('Phòng đã đóng vì trận giải đấu của bạn bắt đầu'); }
    if (userIds.some(id => this.byUser.has(id))) return null;
    const room = this.open('TOURNAMENT', null);
    for (const id of userIds) { this.queue.remove(id); this.byUser.set(id, room); }
    for (const c of cards) room.join(c);
    for (const id of userIds) if (!this.isOnline(id)) room.disconnect(id);
    return room.id;
  }
  get status() { return { online: this.onlineCount(), searching: this.queue.size, rooms: this.rooms.size }; }
  isLive(matchId: string) { return this.rooms.has(matchId); }
  private open(type: MatchType, code: string | null) {
    const timings = type === 'TOURNAMENT' ? { ...this.timings, reconnectMs: this.timings.reconnectMs * 3 } : this.timings; // giải đấu chờ người vắng lâu hơn
    const room = new MatchRoom(randomUUID(), type, code, this.hooks, timings);
    this.rooms.set(room.id, room);
    return room;
  }
  private close(room: MatchRoom) {
    room.dispose();
    this.rooms.delete(room.id); this.bots.delete(room.id);
    for (const [userId, r] of this.byUser) if (r === room) this.byUser.delete(userId);
  }

  answer(userId: string, index: number, choice: number) {
    const room = this.byUser.get(userId);
    if (!room?.answer(userId, index, choice)) throw new ArenaError('Câu này đã đóng');
    // Người chơi đã trả lời thì máy chốt đáp án sớm, không bắt họ ngồi chờ hết thời gian suy nghĩ của máy.
    const bot = this.bots.get(room.id);
    if (bot?.asked === index) { const { choice } = bot; setTimeout(() => room.answer(bot.userId, index, choice), 700 + Math.random() * 1100).unref(); }
  }
  leaveRoom(userId: string) { this.byUser.get(userId)?.leave(userId); }
  connected(userId: string) { this.byUser.get(userId)?.reconnect(userId); this.sync(userId); }
  disconnected(userId: string) { this.queue.remove(userId); this.byUser.get(userId)?.disconnect(userId); }

  sync(userId: string) {
    const room = this.byUser.get(userId), waiting = this.queue.get(userId);
    this.send(userId, 'arena:state', {
      searching: waiting ? { waitedMs: Date.now() - waiting.since, players: this.queue.size } : null,
      match: room?.players.has(userId) ? room.viewFor(userId) : null,
    });
  }

  private readonly hooks: RoomHooks = {
    changed: room => { this.playBot(room); for (const id of room.players.keys()) this.send(id, 'arena:state', { searching: null, match: room.viewFor(id) }); },
    closed: room => {
      this.close(room);
      // Trận hủy giữa chừng không tính điểm; đóng luôn bản ghi nếu đã tạo.
      if (room.phase === 'cancelled') this.db.match.updateMany({ where: { id: room.id, status: 'ACTIVE' }, data: { status: 'CANCELLED', finishedAt: new Date() } }).catch(e => this.log.error(e));
    },
    start: async room => {
      const bot = this.bots.get(room.id)?.userId, ids = await this.questions.choose(MATCH_LENGTH, { userIds: [...room.players.keys()].filter(id => id !== bot) });
      await this.db.match.create({ data: { id: room.id, type: room.type, status: 'ACTIVE', code: room.code, questionIds: ids,
        participants: { create: [...room.players.values()].map(p => ({ userId: p.card.userId, ratingBefore: p.card.rating })) } } });
      return this.questions.getMany(ids);
    },
    finish: async (room, o) => {
      await this.save(room, o);
      if (room.type === 'PRIVATE') this.rematches.set(room.id, { users: [...room.players.keys()], asked: new Map(), timer: setTimeout(() => this.rematches.delete(room.id), REMATCH_MS).unref() });
      if (room.type === 'TOURNAMENT') this.onTournamentResult(room.id, [...o.results].find(([, r]) => r === 'WIN')![0]);
    },
  };
  private async save(room: MatchRoom, { results, forfeitedBy }: Outcome) {
    const at = new Date(), players = [...room.players.values()].sort((a, b) => (a.card.userId < b.card.userId ? -1 : 1)); // khóa theo thứ tự cố định để hai trận không chờ nhau
    const bot = this.bots.get(room.id)?.userId;
    await this.db.$transaction(async tx => {
      const claimed = await tx.match.updateMany({ where: { id: room.id, status: 'ACTIVE' }, data: { status: 'FINISHED', finishedAt: at } });
      if (!claimed.count) throw new Error('Trận đấu đã được đóng trước đó');
      await tx.gameAnswer.createMany({ data: players.filter(p => p.card.userId !== bot).flatMap(p => p.answers.map((a, orderIndex) => ({ ...a, orderIndex, userId: p.card.userId, matchId: room.id, questionId: room.questions[orderIndex]!.id }))) });
      for (const p of players) {
        const id = p.card.userId, result = results.get(id)!, rival = players.find(x => x !== p)!;
        const ratingDelta = room.type === 'RANKED' ? eloDelta(p.card.rating, rival.card.rating, result) : 0;
        // Bỏ cuộc thì không được cộng điểm hay XP.
        const quit = forfeitedBy === id, score = quit ? 0 : p.score;
        // Thắng máy không được thưởng XP thắng trận; máy thì không có tiến độ.
        const { xp, ...rating } = id === bot ? { xp: 0, ratingBefore: p.card.rating, ratingAfter: p.card.rating } : await this.progress.record(tx, id, { mode: room.type, score, correct: quit ? 0 : p.correct, total: p.answers.length, maxCombo: p.maxCombo, at, ratingDelta, ...(!bot && { result }) });
        await tx.matchParticipant.update({ where: { matchId_userId: { matchId: room.id, userId: id } }, data: {
          score: p.score, correctCount: p.correct, maxCombo: p.maxCombo, result, forfeited: quit, ...rating, xpEarned: xp } });
      }
    });
  }
}
