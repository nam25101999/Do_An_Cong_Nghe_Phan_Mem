import { ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { Db, type Tx } from '../core/db.service.js';
import { dayKey, nextDayStart } from '../core/time.js';
import type { Difficulty, GameSession } from '../generated/prisma/client.js';
import { ProgressService } from './progress.service.js';
import { QuestionService } from './question.service.js';
import { askView, revealView, reviewView, toOriginal, toShown } from './question.view.js';
import { scoreAnswer, TIME_LIMIT_MS } from './scoring.js';
import { endlessDifficulty, pickOne, pickQuestions } from './selection.js';

export const GAME_LENGTH = 10, ENDLESS_LIVES = 3;
const NETWORK_GRACE_MS = 1500; // bù độ trễ mạng khi người chơi bấm sát giờ

@Injectable()
export class GameService {
  constructor(private readonly db: Db, private readonly questions: QuestionService, private readonly progress: ProgressService) {}

  async startSolo(userId: string, categorySlug: string | null, difficulty: Difficulty | null) {
    const questionIds = await this.questions.choose(GAME_LENGTH, { categorySlug, difficulty, userIds: [userId] });
    return this.open(userId, { mode: 'SOLO', categorySlug, difficulty, questionIds });
  }
  async startEndless(userId: string) {
    return this.open(userId, { mode: 'ENDLESS', lives: ENDLESS_LIVES, questionIds: await this.questions.choose(1, { difficulty: 'EASY', userIds: [userId] }) });
  }
  // Đồng hồ của câu bắt đầu chạy sau khi hết thời gian ghi nhớ, nên với câu trí nhớ mốc này nằm ở tương lai.
  private async memorizeMs(questionId: number) { return (await this.questions.get(questionId)).memorizeMs ?? 0; }
  private async startsAt(questionId: number) { return new Date(Date.now() + await this.memorizeMs(questionId)); }
  private async open(userId: string, data: Pick<GameSession, 'mode' | 'questionIds'> & Partial<GameSession>) {
    // Mỗi người chỉ có một ván đang chạy. Lượt sinh tồn dở được chốt điểm, ván chơi đơn dở thì bỏ.
    const memorizeMs = await this.memorizeMs(data.questionIds[0]!);
    return this.view(await this.db.$transaction(async tx => {
      // Bấm bắt đầu nhiều lần cùng lúc thì xếp hàng theo từng người, để lần sau thấy được ván của lần trước.
      await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtextextended(${userId}, 0))`;
      for (const run of await tx.gameSession.findMany({ where: { userId, status: 'ACTIVE', mode: 'ENDLESS' } })) await this.closeIn(tx, run.id, await this.endStatus(tx, run), new Date());
      await tx.gameSession.updateMany({ where: { userId, status: 'ACTIVE', mode: { not: 'DAILY' } }, data: { status: 'ABANDONED', questionStartedAt: null } });
      return tx.gameSession.create({ data: { ...data, userId, questionStartedAt: new Date(Date.now() + memorizeMs) } });
    }));
  }

  // Ván chơi đơn hoặc sinh tồn đang dở, để người chơi vào lại được.
  async unfinished(userId: string) {
    const s = await this.db.gameSession.findFirst({ where: { userId, status: 'ACTIVE', mode: { not: 'DAILY' } }, orderBy: { createdAt: 'desc' } });
    return { game: s && { id: s.id, mode: s.mode, score: s.score, index: s.currentIndex, total: s.mode === 'ENDLESS' ? null : s.questionIds.length, lives: s.lives, startedAt: s.createdAt } };
  }

  // Bộ câu hỏi của ngày được tạo khi có người đầu tiên cần đến; mọi người dùng chung.
  private async today(now = new Date()) {
    const day = dayKey(now), existing = await this.db.dailyChallenge.findUnique({ where: { day } });
    if (existing) return existing;
    const past = await this.db.dailyChallenge.findMany({ orderBy: { day: 'desc' }, take: 5 });
    const questionIds = pickQuestions(await this.questions.pool(), GAME_LENGTH, null, new Set(past.flatMap(d => d.questionIds)));
    if (questionIds.length < GAME_LENGTH) throw new ConflictException('Chưa đủ câu hỏi để tạo thử thách hôm nay');
    await this.db.dailyChallenge.createMany({ data: [{ day, questionIds }], skipDuplicates: true });
    return this.db.dailyChallenge.findUniqueOrThrow({ where: { day } });
  }
  // Thử thách của ngày trước mà bỏ dở: chốt số điểm đang có, tính vào ngày đã chơi. Chừa 30 phút cho người chơi vắt qua nửa đêm.
  private async closeOldDaily(userId: string, now: Date) {
    const old = await this.db.gameSession.findMany({ where: { userId, status: 'ACTIVE', mode: 'DAILY', day: { not: dayKey(now) }, createdAt: { lt: new Date(now.getTime() - 30 * 60_000) } }, select: { id: true, createdAt: true } });
    for (const s of old) {
      const last = await this.db.gameAnswer.findFirst({ where: { sessionId: s.id }, orderBy: { orderIndex: 'desc' }, select: { createdAt: true } });
      await this.close(s.id, last ? 'FINISHED' : 'ABANDONED', last?.createdAt ?? s.createdAt);
    }
  }
  async dailyInfo(userId: string) {
    const now = new Date(), { day } = await this.today(now);
    await this.closeOldDaily(userId, now);
    const [mine, top, players] = await Promise.all([
      this.db.gameSession.findUnique({ where: { userId_day: { userId, day } } }),
      this.db.gameSession.findMany({ where: { day, status: 'FINISHED', user: { banned: false } }, orderBy: [{ score: 'desc' }, { finishedAt: 'asc' }], take: 10, include: { user: true } }),
      this.db.gameSession.count({ where: { day, status: 'FINISHED' } }),
    ]);
    return {
      day, total: GAME_LENGTH, players, nextAt: nextDayStart(now).toISOString(),
      mine: mine && { id: mine.id, status: mine.status, score: mine.score, correctCount: mine.correctCount },
      top: top.map((s, i) => ({ rank: i + 1, username: s.user.username, displayName: s.user.displayName, avatar: s.user.avatar, score: s.score, correctCount: s.correctCount })),
    };
  }
  async startDaily(userId: string) {
    const daily = await this.today();
    await this.db.gameSession.createMany({ data: [{ userId, mode: 'DAILY', day: daily.day, questionIds: daily.questionIds, questionStartedAt: await this.startsAt(daily.questionIds[0]!) }], skipDuplicates: true });
    const session = await this.db.gameSession.findUniqueOrThrow({ where: { userId_day: { userId, day: daily.day } } });
    if (session.status !== 'ACTIVE') throw new ConflictException('Bạn đã chơi thử thách hôm nay rồi, hẹn bạn ngày mai');
    return this.view(session);
  }

  private async own(userId: string, id: string) {
    const session = await this.db.gameSession.findFirst({ where: { id, userId } });
    if (!session) throw new NotFoundException('Không tìm thấy ván chơi');
    return session;
  }
  async state(userId: string, id: string) { return this.view(await this.own(userId, id)); }

  async answer(userId: string, id: string, index: number, shown: number | null) {
    const s = await this.own(userId, id), now = new Date();
    if (s.status !== 'ACTIVE' || s.currentIndex !== index || !s.questionStartedAt) throw new ConflictException('Câu này đã được trả lời');
    const q = await this.questions.get(s.questionIds[index]!), limit = TIME_LIMIT_MS[q.difficulty], elapsed = now.getTime() - s.questionStartedAt.getTime();
    if (elapsed < 0) throw new ConflictException('Bạn ghi nhớ hình xong rồi mới trả lời được');
    const choice = elapsed > limit + NETWORK_GRACE_MS ? null : toOriginal(s.id, q, shown);
    const correct = choice === q.answerIndex, timeMs = Math.min(elapsed, limit);
    const { points, combo } = scoreAnswer({ difficulty: q.difficulty, correct, timeMs, combo: s.combo });
    const lives = s.mode === 'ENDLESS' && !correct ? s.lives - 1 : s.lives;
    const over = s.mode === 'ENDLESS' ? lives <= 0 : index + 1 >= s.questionIds.length;

    const next = await this.db.$transaction(async tx => {
      // Chỉ yêu cầu đầu tiên giành được câu này; bấm hai lần hay mở hai tab cũng chỉ tính một.
      const claimed = await tx.gameSession.updateMany({
        where: { id, status: 'ACTIVE', currentIndex: index, questionStartedAt: { not: null } },
        data: { questionStartedAt: null, score: { increment: points }, correctCount: { increment: Number(correct) }, combo, maxCombo: Math.max(s.maxCombo, combo), lives },
      });
      if (!claimed.count) throw new ConflictException('Câu này đã được trả lời');
      await tx.gameAnswer.create({ data: { userId, sessionId: id, orderIndex: index, questionId: q.id, choice, correct, points, timeMs } });
      const updated = await tx.gameSession.findUniqueOrThrow({ where: { id } });
      return over ? this.finish(tx, updated, now) : updated;
    });
    return this.view(next);
  }
  private async finish(tx: Tx, s: GameSession, at: Date) {
    const total = await tx.gameAnswer.count({ where: { sessionId: s.id } });
    const { xp } = await this.progress.record(tx, s.userId, { mode: s.mode, score: s.score, correct: s.correctCount, total: s.mode === 'ENDLESS' ? total : s.questionIds.length, maxCombo: s.maxCombo, at });
    return tx.gameSession.update({ where: { id: s.id }, data: { status: 'FINISHED', finishedAt: at, xpEarned: xp, questionStartedAt: null } });
  }

  async next(userId: string, id: string) {
    const s = await this.own(userId, id);
    if (s.status !== 'ACTIVE') throw new ConflictException('Ván chơi đã kết thúc');
    if (s.questionStartedAt) return this.view(s); // đã sang câu mới, ví dụ do mở hai tab
    const questionIds = [...s.questionIds], index = s.currentIndex + 1;
    if (s.mode === 'ENDLESS' && !questionIds[index]) {
      const pool = await this.questions.pool(), last = new Set(questionIds.slice(-6)), kinds = new Set(pool.filter(q => last.has(q.id)).map(q => q.kind)), recent = await this.questions.recentIds([userId]), want = endlessDifficulty(index);
      // Hết ngân hàng câu hỏi thì cho lặp lại, trừ các câu vừa gặp.
      const q = pickOne(pool, want, new Set(questionIds), recent, Math.random, kinds) ?? pickOne(pool, want, new Set(questionIds.slice(-20)), recent) ?? pool[0];
      if (!q) throw new ConflictException('Ngân hàng câu hỏi đang trống');
      questionIds.push(q.id);
    }
    await this.db.gameSession.updateMany({ where: { id, status: 'ACTIVE', currentIndex: s.currentIndex, questionStartedAt: null }, data: { questionIds, currentIndex: index, questionStartedAt: await this.startsAt(questionIds[index]!) } });
    return this.state(userId, id);
  }
  private close(id: string, status: 'ABANDONED' | 'FINISHED', at: Date) { return this.db.$transaction(tx => this.closeIn(tx, id, status, at)); }
  private async closeIn(tx: Tx, id: string, status: 'ABANDONED' | 'FINISHED', at: Date) {
    const claimed = await tx.gameSession.updateMany({ where: { id, status: 'ACTIVE' }, data: { status, questionStartedAt: null } });
    const fresh = await tx.gameSession.findUniqueOrThrow({ where: { id } });
    return claimed.count && status === 'FINISHED' ? this.finish(tx, fresh, at) : fresh;
  }
  // Chơi đơn: bỏ ván, không tính điểm. Sinh tồn và thử thách ngày: chốt điểm hiện có.
  // Lượt sinh tồn chưa trả lời câu nào thì coi như bỏ, để không mở rồi dừng liên tục mà vẫn được tính ván.
  private async endStatus(tx: Tx, s: GameSession) {
    return s.mode === 'SOLO' || (s.mode === 'ENDLESS' && !await tx.gameAnswer.count({ where: { sessionId: s.id } })) ? 'ABANDONED' as const : 'FINISHED' as const;
  }
  async quit(userId: string, id: string) {
    const s = await this.own(userId, id);
    if (s.status !== 'ACTIVE') return this.view(s);
    return this.view(await this.close(id, await this.endStatus(this.db, s), new Date()));
  }

  private async view(s: GameSession) {
    const base = {
      id: s.id, mode: s.mode, status: s.status, index: s.currentIndex, total: s.mode === 'ENDLESS' ? null : s.questionIds.length,
      score: s.score, combo: s.combo, lives: s.lives, correctCount: s.correctCount,
    };
    const q = await this.questions.get(s.questionIds[s.currentIndex]!);
    if (s.questionStartedAt) {
      const memorizeMs = s.questionStartedAt.getTime() - Date.now(), ask = askView(s.id, q, memorizeMs), remainingMs = Math.max(0, memorizeMs + ask.limitMs);
      return { ...base, question: { ...ask, remainingMs }, reveal: null };
    }
    const last = await this.db.gameAnswer.findUnique({ where: { sessionId_orderIndex: { sessionId: s.id, orderIndex: s.currentIndex } } });
    if (!last) return { ...base, question: null, reveal: null };
    return { ...base, question: { ...askView(s.id, q), figure: q.figure, remainingMs: 0 }, reveal: { ...revealView(s.id, q), choice: toShown(s.id, q, last.choice), correct: last.correct, points: last.points } };
  }

  async result(userId: string, id: string) {
    const s = await this.own(userId, id);
    if (s.status !== 'FINISHED') throw new ConflictException('Ván chơi chưa kết thúc');
    const [answers, unlocked] = await Promise.all([
      this.db.gameAnswer.findMany({ where: { sessionId: id }, orderBy: { orderIndex: 'asc' }, include: { question: { include: { category: true } } } }),
      this.db.userAchievement.findMany({ where: { userId, unlockedAt: s.finishedAt! }, include: { achievement: true } }),
    ]);
    return {
      id, mode: s.mode, score: s.score, correctCount: s.correctCount, total: s.mode === 'ENDLESS' ? answers.length : s.questionIds.length, maxCombo: s.maxCombo, xpEarned: s.xpEarned, finishedAt: s.finishedAt,
      unlocked: unlocked.map(u => ({ code: u.code, name: u.achievement.name, description: u.achievement.description, icon: u.achievement.icon, xpReward: u.achievement.xpReward })),
      answers: answers.map(a => reviewView(a.question, a)),
    };
  }
}
