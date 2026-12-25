import { Injectable } from '@nestjs/common';
import type { Tx } from '../core/db.service.js';
import { dayKey, previousDay, seasonKey, weekKey } from '../core/time.js';
import type { GameMode, MatchResult, MatchType, User } from '../generated/prisma/client.js';
import { metricValue } from './achievements.js';
import { missionGain, missionsFor } from './missions.js';
import { xpForGame } from './scoring.js';

export interface FinishedGame {
  mode: GameMode | MatchType; score: number; correct: number; total: number; maxCombo: number; at: Date;
  result?: MatchResult; ratingDelta?: number;
}

// Nơi duy nhất cộng XP, chuỗi ngày, bảng xếp hạng và mở thành tựu. Luôn chạy trong giao dịch của ván đấu.
@Injectable()
export class ProgressService {
  async record(tx: Tx, userId: string, g: FinishedGame): Promise<{ xp: number; ratingBefore: number; ratingAfter: number }> {
    await tx.$queryRaw`SELECT 1 FROM "User" WHERE id = ${userId}::uuid FOR UPDATE`;
    const u = await tx.user.findUniqueOrThrow({ where: { id: userId } });
    const xp = xpForGame(g), today = dayKey(g.at), solo = g.mode === 'SOLO' || g.mode === 'DAILY';
    // Ván được chốt muộn cho một ngày đã qua thì không kéo lùi chuỗi ngày hiện tại.
    const late = !!u.lastPlayedDay && u.lastPlayedDay > today, streak = late || u.lastPlayedDay === today ? u.streak : u.lastPlayedDay === previousDay(today) ? u.streak + 1 : 1;
    const user = await tx.user.update({ where: { id: userId }, data: {
      xp: { increment: xp }, gamesPlayed: { increment: 1 }, correctAnswers: { increment: g.correct }, totalAnswers: { increment: g.total },
      bestCombo: Math.max(u.bestCombo, g.maxCombo), streak, longestStreak: Math.max(u.longestStreak, streak), lastPlayedDay: late ? u.lastPlayedDay : today,
      ...(g.mode === 'ENDLESS' && { bestEndless: Math.max(u.bestEndless, g.correct) }),
      ...(solo && g.total > 0 && g.correct === g.total && { perfectGames: { increment: 1 } }),
      ...(g.mode === 'DAILY' && g.correct > 0 && { dailyCompleted: { increment: 1 } }),
      ...(g.mode === 'RANKED' && g.result && { [{ WIN: 'wins', LOSE: 'losses', DRAW: 'draws' }[g.result]]: { increment: 1 }, rating: Math.max(0, u.rating + (g.ratingDelta ?? 0)) }),
    } });
    // Phòng riêng và trận với máy không tính bảng xếp hạng, tránh tự cày điểm.
    if (g.mode !== 'PRIVATE' && g.mode !== 'PRACTICE' && g.score > 0)
      for (const period of ['ALL', weekKey(g.at), seasonKey(g.at)])
        await tx.ranking.upsert({ where: { userId_period: { userId, period } }, create: { userId, period, score: g.score }, update: { score: { increment: g.score } } });

    await this.advanceMissions(tx, userId, g);
    await this.unlock(tx, user, g.at);
    return { xp, ratingBefore: u.rating, ratingAfter: user.rating };
  }
  private async advanceMissions(tx: Tx, userId: string, g: FinishedGame) {
    for (const { period, missions } of missionsFor(g.at)) for (const m of missions) {
      const gain = missionGain(m, g);
      if (gain <= 0) continue;
      // best: lấy thành tích cao nhất trong một ván; các loại khác thì cộng dồn.
      await tx.$executeRaw`INSERT INTO "MissionProgress" ("userId", period, code, progress) VALUES (${userId}::uuid, ${period}, ${m.code}, ${Math.min(gain, m.target)})
        ON CONFLICT ("userId", period, code) DO UPDATE SET progress = LEAST(${m.target}, CASE WHEN ${!!m.best} THEN GREATEST("MissionProgress".progress, ${gain}) ELSE "MissionProgress".progress + ${gain} END)`;
    }
  }
  // Cộng XP ngoài ván đấu: nhiệm vụ, giải đấu, mùa giải.
  async grantXp(tx: Tx, userId: string, xp: number, at = new Date()) {
    await this.unlock(tx, await tx.user.update({ where: { id: userId }, data: { xp: { increment: xp } } }), at);
  }
  private async unlock(tx: Tx, user: User, at: Date) {
    const userId = user.id;
    const locked = await tx.achievement.findMany({ where: { users: { none: { userId } } } });
    for (let again = true; again;) {
      // Thưởng XP có thể làm lên cấp và mở thêm thành tựu khác, nên lặp đến khi hết.
      const won = locked.filter(a => metricValue(a.metric, user) >= a.threshold);
      again = won.length > 0;
      if (!again) break;
      await tx.userAchievement.createMany({ data: won.map(a => ({ userId, code: a.code, unlockedAt: at })) });
      user = await tx.user.update({ where: { id: userId }, data: { xp: { increment: won.reduce((s, a) => s + a.xpReward, 0) } } });
      for (const a of won) locked.splice(locked.indexOf(a), 1);
    }
  }
}
