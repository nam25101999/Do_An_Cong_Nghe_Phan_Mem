import { Controller, Get } from '@nestjs/common';
import { Me } from '../auth/auth.guard.js';
import { Db } from '../core/db.service.js';
import { missionsFor } from '../game/missions.js';
import type { User } from '../generated/prisma/client.js';

export const CHART_DAYS = 14;
const WEEK = 7 * 86_400_000;

// Số liệu tổng hợp cho trang tổng quan và chuông thông báo, đều tính từ dữ liệu có sẵn.
@Controller()
export class InsightsController {
  constructor(private readonly db: Db) {}

  // XP kiếm được từ các ván và độ chính xác, theo từng ngày giờ Việt Nam; ngày không chơi là 0.
  @Get('analytics')
  async analytics(@Me() me: User) {
    const days = await this.db.$queryRaw<{ day: string; xp: number; games: number; answers: number; correct: number }[]>`
      WITH days AS (SELECT generate_series((now() AT TIME ZONE 'Asia/Ho_Chi_Minh')::date - ${CHART_DAYS - 1}::int, (now() AT TIME ZONE 'Asia/Ho_Chi_Minh')::date, interval '1 day')::date AS d),
      since AS (SELECT ((min(d)::timestamp AT TIME ZONE 'Asia/Ho_Chi_Minh') AT TIME ZONE 'UTC') AS t FROM days),
      played AS (
        SELECT "finishedAt" AS at, "xpEarned" AS xp FROM "GameSession" WHERE "userId" = ${me.id}::uuid AND status = 'FINISHED' AND "finishedAt" >= (SELECT t FROM since)
        UNION ALL SELECT m."finishedAt", p."xpEarned" FROM "MatchParticipant" p JOIN "Match" m ON m.id = p."matchId" WHERE p."userId" = ${me.id}::uuid AND m.status = 'FINISHED' AND m."finishedAt" >= (SELECT t FROM since)),
      p AS (SELECT ((at AT TIME ZONE 'UTC') AT TIME ZONE 'Asia/Ho_Chi_Minh')::date AS d, sum(xp)::int AS xp, count(*)::int AS games FROM played GROUP BY 1),
      a AS (SELECT (("createdAt" AT TIME ZONE 'UTC') AT TIME ZONE 'Asia/Ho_Chi_Minh')::date AS d, count(*)::int AS answers, count(*) FILTER (WHERE correct)::int AS correct FROM "GameAnswer" WHERE "userId" = ${me.id}::uuid AND "createdAt" >= (SELECT t FROM since) GROUP BY 1)
      SELECT to_char(days.d, 'YYYY-MM-DD') AS day, coalesce(p.xp, 0) AS xp, coalesce(p.games, 0) AS games, coalesce(a.answers, 0) AS answers, coalesce(a.correct, 0) AS correct
      FROM days LEFT JOIN p ON p.d = days.d LEFT JOIN a ON a.d = days.d ORDER BY days.d`;
    return { days };
  }

  @Get('notifications')
  async notifications(@Me() me: User) {
    const now = new Date(), since = new Date(now.getTime() - WEEK), groups = missionsFor(now);
    const [progress, unlocked, seasons, cups] = await Promise.all([
      this.db.missionProgress.findMany({ where: { userId: me.id, claimedAt: null, period: { in: groups.map(g => g.period) } } }),
      this.db.userAchievement.findMany({ where: { userId: me.id, unlockedAt: { gte: since } }, include: { achievement: true }, orderBy: { unlockedAt: 'desc' }, take: 10 }),
      this.db.seasonResult.findMany({ where: { userId: me.id, season: { closedAt: { gte: since } } }, include: { season: true } }),
      this.db.tournamentEntry.findMany({ where: { userId: me.id, tournament: { OR: [{ status: { in: ['OPEN', 'RUNNING'] } }, { status: 'FINISHED', finishedAt: { gte: since } }] } }, include: { tournament: true }, take: 10 }),
    ]);
    const claimable = groups.flatMap(g => g.missions.filter(m => progress.some(p => p.period === g.period && p.code === m.code && p.progress >= m.target)).map(m => ({
      id: `mission:${g.period}:${m.code}`, kind: 'mission' as const, title: 'Nhiệm vụ đã xong, nhận thưởng nhé', text: `${m.name}: +${m.xp} XP`, href: '/dashboard#nhiem-vu', at: null })));
    const dated = [
      ...unlocked.map(u => ({ id: `achievement:${u.code}`, kind: 'achievement' as const, title: 'Mở được thành tựu', text: u.achievement.name, href: '/achievements', at: u.unlockedAt })),
      ...seasons.map(s => ({ id: `season:${s.seasonKey}`, kind: 'season' as const, title: 'Mùa giải đã kết thúc', text: `Hạng ${s.rank}, bậc ${s.tier}: +${s.xpReward} XP`, href: '/leaderboard?tab=rating', at: s.season.closedAt })),
      ...cups.map(({ tournament: t, place }) => ({ id: `cup:${t.id}:${t.status}`, kind: 'tournament' as const, href: `/tournaments/${t.id}`, text: t.name,
        title: t.status === 'OPEN' ? 'Giải đấu sắp bắt đầu' : t.status === 'RUNNING' ? 'Giải đấu đang diễn ra' : place === 1 ? 'Bạn đã vô địch' : `Giải kết thúc${place ? `, bạn đứng hạng ${place}` : ''}`, at: t.finishedAt ?? (t.status === 'OPEN' ? t.createdAt : t.startsAt) })),
    ].sort((a, b) => b.at.getTime() - a.at.getTime());
    return [...claimable, ...dated].slice(0, 20);
  }
}
