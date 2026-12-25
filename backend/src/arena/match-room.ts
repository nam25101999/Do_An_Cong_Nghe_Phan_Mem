import type { MatchResult, MatchType } from '../generated/prisma/client.js';
import { askView, revealView, toOriginal, toShown, type FullQuestion } from '../game/question.view.js';
import { scoreAnswer, TIME_LIMIT_MS } from '../game/scoring.js';

export interface Timings { countdownMs: number; revealMs: number; reconnectMs: number; waitingMs: number; questionMs?: number }
export const TIMINGS: Timings = { countdownMs: 4000, revealMs: 4500, reconnectMs: 20_000, waitingMs: 10 * 60_000 };
export interface PlayerCard { userId: string; username: string; displayName: string; avatar: string; level: number; rating: number; tier: string }
interface Answer { choice: number | null; correct: boolean; points: number; timeMs: number }
export interface RoomPlayer { card: PlayerCard; score: number; correct: number; combo: number; maxCombo: number; answers: Answer[]; pending: Answer | null; online: boolean; leaveAt: number | null; leaveTimer?: NodeJS.Timeout }
export type Phase = 'waiting' | 'countdown' | 'question' | 'reveal' | 'saving' | 'ended' | 'cancelled';
export interface Outcome { results: Map<string, MatchResult>; forfeitedBy: string | null }
export interface RoomHooks {
  changed(room: MatchRoom): void;
  // Bắt đầu: lấy câu hỏi và ghi trận vào database.
  start(room: MatchRoom): Promise<FullQuestion[]>;
  finish(room: MatchRoom, outcome: Outcome): Promise<void>;
  closed(room: MatchRoom): void;
}

// Một trận đấu hai người. Mọi điểm số và đồng hồ nằm ở đây, trình duyệt chỉ gửi lựa chọn lên.
export class MatchRoom {
  phase: Phase = 'waiting';
  readonly players = new Map<string, RoomPlayer>();
  questions: FullQuestion[] = [];
  index = -1;
  note: string | null = null;
  private startedAt = 0;
  private endsAt = 0;
  private timer?: NodeJS.Timeout;

  constructor(readonly id: string, readonly type: MatchType, readonly code: string | null, private readonly hooks: RoomHooks, private readonly t: Timings = TIMINGS) {
    if (type === 'PRIVATE' && code) this.after(t.waitingMs, () => this.cancel('Phòng đã đóng vì chờ quá lâu'));
  }
  private after(ms: number, run: () => void) {
    clearTimeout(this.timer);
    this.endsAt = Date.now() + ms;
    this.timer = setTimeout(run, ms);
  }
  get over() { return ['saving', 'ended', 'cancelled'].includes(this.phase); }
  private rival(userId: string) { return [...this.players.values()].find(p => p.card.userId !== userId); }

  join(card: PlayerCard) {
    if (this.phase !== 'waiting' || this.players.size >= 2) return false;
    this.players.set(card.userId, { card, score: 0, correct: 0, combo: 0, maxCombo: 0, answers: [], pending: null, online: true, leaveAt: null });
    if (this.players.size === 2) void this.begin(); else this.hooks.changed(this);
    return true;
  }
  private async begin() {
    this.phase = 'countdown';
    clearTimeout(this.timer);
    try { this.questions = await this.hooks.start(this); }
    catch { return this.cancel('Không tạo được trận đấu, bạn thử lại nhé'); }
    if (this.over) return this.hooks.closed(this); // bị hủy trong lúc đang tạo trận
    this.after(this.t.countdownMs, () => this.ask(0));
    this.hooks.changed(this);
  }
  get limitMs() { return this.limit(this.questions[this.index]!); }
  private limit(q: FullQuestion) { return this.t.questionMs ?? TIME_LIMIT_MS[q.difficulty]; }
  private ask(index: number) {
    const memorize = this.questions[index]!.memorizeMs ?? 0; // câu trí nhớ: cả hai xem hình trước, đồng hồ chạy sau
    this.index = index; this.phase = 'question'; this.startedAt = Date.now() + memorize;
    for (const p of this.players.values()) p.pending = null;
    this.after(memorize + this.limit(this.questions[index]!), () => this.reveal());
    this.hooks.changed(this);
  }
  answer(userId: string, index: number, shown: number): boolean {
    const p = this.players.get(userId), q = this.questions[index];
    if (this.phase !== 'question' || index !== this.index || !p || !q || p.pending || Date.now() < this.startedAt) return false;
    const choice = toOriginal(this.id, q, shown);
    if (choice === null) return false;
    const timeMs = Date.now() - this.startedAt, correct = choice === q.answerIndex;
    p.pending = { choice, correct, timeMs, points: scoreAnswer({ difficulty: q.difficulty, correct, timeMs, combo: p.combo }).points };
    if ([...this.players.values()].every(x => x.pending)) this.reveal(); else this.hooks.changed(this);
    return true;
  }
  private reveal() {
    this.phase = 'reveal';
    const limit = this.limit(this.questions[this.index]!);
    for (const p of this.players.values()) {
      p.pending ??= { choice: null, correct: false, points: 0, timeMs: limit };
      p.answers.push(p.pending);
      p.score += p.pending.points; p.correct += Number(p.pending.correct);
      p.combo = p.pending.correct ? p.combo + 1 : 0; p.maxCombo = Math.max(p.maxCombo, p.combo);
    }
    const last = this.index + 1 >= this.questions.length;
    this.after(this.t.revealMs, () => (last ? void this.finish(null) : this.ask(this.index + 1)));
    this.hooks.changed(this);
  }

  // Mất kết nối: trận vẫn chạy, quá hạn mà chưa quay lại thì xử thua.
  disconnect(userId: string) {
    const p = this.players.get(userId);
    if (!p || this.over || !p.online) return;
    p.online = false; p.leaveAt = Date.now() + this.t.reconnectMs;
    p.leaveTimer = setTimeout(() => {
      if (this.phase === 'waiting') return this.cancel('Chủ phòng đã rời đi');
      if (this.rival(userId)?.online) void this.finish(userId);
      // Giải đấu cần người đi tiếp: cả hai vắng mặt thì hạt giống cao hơn (vào phòng trước) đi tiếp.
      else if (this.type === 'TOURNAMENT') void this.finish([...this.players.keys()][1]!);
      else this.cancel('Cả hai người chơi đều mất kết nối');
    }, this.t.reconnectMs);
    this.hooks.changed(this);
  }
  reconnect(userId: string) {
    const p = this.players.get(userId);
    if (!p) return;
    clearTimeout(p.leaveTimer);
    if (!p.online) { p.online = true; p.leaveAt = null; this.hooks.changed(this); }
  }
  leave(userId: string) {
    if (this.over || !this.players.has(userId)) return;
    if (this.phase === 'waiting') this.cancel('Phòng đã đóng'); else void this.finish(userId);
  }

  private stopTimers() { clearTimeout(this.timer); for (const p of this.players.values()) clearTimeout(p.leaveTimer); }
  private async finish(forfeitedBy: string | null) {
    if (this.over) return;
    this.stopTimers(); this.phase = 'saving';
    this.hooks.changed(this);
    const [a, b] = [...this.players.values()] as [RoomPlayer, RoomPlayer], results = new Map<string, MatchResult>();
    const time = (p: RoomPlayer) => p.answers.reduce((s, x) => s + x.timeMs, 0);
    // Bằng điểm là hòa. Riêng giải đấu phải có người thắng: ai trả lời nhanh hơn, rồi đến hạt giống cao hơn.
    const winner = forfeitedBy ? this.rival(forfeitedBy)! : a.score !== b.score ? (a.score > b.score ? a : b) : this.type !== 'TOURNAMENT' ? null : time(b) < time(a) ? b : a;
    for (const p of [a, b]) results.set(p.card.userId, !winner ? 'DRAW' : p === winner ? 'WIN' : 'LOSE');
    try { await this.hooks.finish(this, { results, forfeitedBy }); this.phase = 'ended'; }
    catch { this.phase = 'cancelled'; this.note = 'Máy chủ không lưu được kết quả nên trận này không được tính'; }
    this.hooks.changed(this);
    this.hooks.closed(this);
  }
  cancel(note: string) {
    if (this.over) return;
    this.stopTimers(); this.phase = 'cancelled'; this.note = note;
    this.hooks.changed(this);
    this.hooks.closed(this);
  }
  dispose() { this.stopTimers(); }

  // Trạng thái đầy đủ theo góc nhìn của một người chơi; vào lại trang chỉ cần nhận lại gói này.
  viewFor(userId: string) {
    const q = this.questions[this.index], now = Date.now(), me = this.players.get(userId)!, reveal = this.phase === 'reveal';
    const timed = ['countdown', 'question', 'reveal'].includes(this.phase);
    const card = (p: RoomPlayer) => ({
      ...p.card, score: p.score, correct: p.correct, combo: p.combo, answered: !!p.pending, online: p.online, reconnectMs: p.leaveAt ? Math.max(0, p.leaveAt - now) : null,
      // Lựa chọn của đối thủ chỉ lộ ra khi công bố đáp án.
      last: reveal && q && p.pending ? { choice: toShown(this.id, q, p.pending.choice), correct: p.pending.correct, points: p.pending.points } : null,
    });
    const rival = this.rival(userId);
    return {
      id: this.id, type: this.type, code: this.code, phase: this.phase, note: this.note, index: this.index, total: this.questions.length,
      remainingMs: timed ? Math.max(0, this.endsAt - now) : null,
      question: q && ['question', 'reveal'].includes(this.phase) ? { ...askView(this.id, q, this.startedAt - now), ...(reveal && { figure: q.figure }), limitMs: this.limit(q) } : null,
      myChoice: q && me.pending ? toShown(this.id, q, me.pending.choice) : null,
      reveal: reveal && q ? revealView(this.id, q) : null,
      me: card(me), rival: rival ? card(rival) : null,
    };
  }
}
