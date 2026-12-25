import { Injectable } from '@nestjs/common';
import type { Tx } from '../core/db.service.js';
import { dayKey, previousDay, weekKey } from '../core/time.js';
import type { GameMode, MatchResult } from '../generated/prisma/client.js';
import { metricValue } from './achievements.js';
import { xpForGame } from './scoring.js';

export interface FinishedGame {
  mode: GameMode | 'RANKED' | 'PRIVATE'; score: number; correct: number; total: number; maxCombo: number; at: Date;
  result?: MatchResult; ratingDelta?: number;
}

// Nơi duy nhất cộng XP, chuỗi ngày, bảng xếp hạng và mở thành tựu. Luôn chạy trong giao dịch của ván đấu.
@Injectable()
export class ProgressService {
  async record(tx: Tx, userId: string, g: FinishedGame): Promise<{ xp: number }> {
    await tx.$queryRaw`SELECT 1 FROM "User" WHERE id = ${userId}::uuid FOR UPDATE`;
    const u = await tx.user.findUniqueOrThrow({ where: { id: userId } });
    const xp = xpForGame(g), today = dayKey(g.at), solo = g.mode === 'SOLO' || g.mode === 'DAILY';
    const streak = u.lastPlayedDay === today ? u.streak : u.lastPlayedDay === previousDay(today) ? u.streak + 1 : 1;
    let user = await tx.user.update({ where: { id: userId }, data: {
      xp: { increment: xp }, gamesPlayed: { increment: 1 }, correctAnswers: { increment: g.correct }, totalAnswers: { increment: g.total },
      bestCombo: Math.max(u.bestCombo, g.maxCombo), streak, longestStreak: Math.max(u.longestStreak, streak), lastPlayedDay: today,
      ...(g.mode === 'ENDLESS' && { bestEndless: Math.max(u.bestEndless, g.correct) }),
      ...(solo && g.total > 0 && g.correct === g.total && { perfectGames: { increment: 1 } }),
      ...(g.mode === 'DAILY' && { dailyCompleted: { increment: 1 } }),
      ...(g.mode === 'RANKED' && g.result && { [{ WIN: 'wins', LOSE: 'losses', DRAW: 'draws' }[g.result]]: { increment: 1 }, rating: Math.max(0, u.rating + (g.ratingDelta ?? 0)) }),
    } });
    // Phòng riêng không tính bảng xếp hạng, tránh hai tài khoản tự cày điểm cho nhau.
    if (g.mode !== 'PRIVATE' && g.score > 0)
      for (const period of ['ALL', weekKey(g.at)])
        await tx.ranking.upsert({ where: { userId_period: { userId, period } }, create: { userId, period, score: g.score }, update: { score: { increment: g.score } } });

    const locked = await tx.achievement.findMany({ where: { users: { none: { userId } } } });
    for (let again = true; again;) {
      // Thưởng XP có thể làm lên cấp và mở thêm thành tựu khác, nên lặp đến khi hết.
      const won = locked.filter(a => metricValue(a.metric, user) >= a.threshold);
      again = won.length > 0;
      if (!again) break;
      await tx.userAchievement.createMany({ data: won.map(a => ({ userId, code: a.code, unlockedAt: g.at })) });
      user = await tx.user.update({ where: { id: userId }, data: { xp: { increment: won.reduce((s, a) => s + a.xpReward, 0) } } });
      for (const a of won) locked.splice(locked.indexOf(a), 1);
    }
    return { xp };
  }
}
