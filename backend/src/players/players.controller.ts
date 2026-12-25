import { Body, ConflictException, Controller, Get, NotFoundException, Param, Patch, Query } from '@nestjs/common';
import { z } from 'zod';
import { displayName } from '../auth/auth.controller.js';
import { Me } from '../auth/auth.guard.js';
import { Cache } from '../core/cache.service.js';
import { Db } from '../core/db.service.js';
import { seasonKey, weekKey } from '../core/time.js';
import { Zod } from '../core/zod.pipe.js';
import { FriendsService } from '../friends/friends.service.js';
import { metricValue } from '../game/achievements.js';
import { tierOf } from '../game/scoring.js';
import type { User } from '../generated/prisma/client.js';
import { FRAME_CODES, framesFor } from './frames.js';
import { publicMe, publicPlayer } from './player.view.js';

export const AVATARS = ['fox', 'owl', 'tiger', 'panda', 'whale', 'dragon', 'cat', 'robot', 'lion', 'wolf', 'unicorn', 'octopus', 'eagle', 'shark', 'turtle', 'bee'] as const;
const profileBody = z.object({ displayName, avatar: z.enum(AVATARS), frame: z.enum(FRAME_CODES).optional() });
const boardQuery = z.object({ period: z.enum(['all', 'week', 'season', 'rating']).default('all'), friends: z.enum(['0', '1']).default('0').transform(v => v === '1') });
const TOP = 50;
const ranked = <T extends { score: number }>(rows: T[]) => rows.map(r => ({ rank: 1 + rows.findIndex(x => x.score === r.score), ...r }));

@Controller()
export class PlayersController {
  constructor(private readonly db: Db, private readonly cache: Cache, private readonly friends: FriendsService) {}

  @Get('frames') frames(@Me() me: User) { return framesFor(me); }

  // friends=1: chỉ xếp hạng mình với bạn bè. Bằng điểm thì đồng hạng, giống cách tính hạng của riêng mình.
  @Get('leaderboard')
  async leaderboard(@Me() me: User, @Query(new Zod(boardQuery)) { period, friends }: z.output<typeof boardQuery>) {
    const ids = friends ? [me.id, ...await this.friends.ids(me.id)] : null;
    const load = <T>(key: string, run: () => Promise<T>) => (ids ? run() : this.cache.remember(`board:${key}`, 10, run)); // bảng riêng của từng người thì không lưu đệm
    if (period === 'rating') {
      const played = { banned: false, OR: [{ wins: { gt: 0 } }, { losses: { gt: 0 } }, { draws: { gt: 0 } }], ...(ids && { id: { in: ids } }) };
      const entries = await load('rating', async () =>
        ranked((await this.db.user.findMany({ where: played, orderBy: [{ rating: 'desc' }, { wins: 'desc' }, { id: 'asc' }], take: TOP })).map(u => ({ ...publicPlayer(u), score: u.rating }))));
      const fought = me.wins + me.losses + me.draws > 0;
      return { entries, me: fought ? { rank: 1 + await this.db.user.count({ where: { ...played, rating: { gt: me.rating } } }), score: me.rating } : null };
    }
    const key = period === 'week' ? weekKey(new Date()) : period === 'season' ? seasonKey(new Date()) : 'ALL', where = { period: key, user: { banned: false }, ...(ids && { userId: { in: ids } }) };
    const [entries, mine] = await Promise.all([
      load(key, async () => ranked((await this.db.ranking.findMany({ where, orderBy: [{ score: 'desc' }, { userId: 'asc' }], take: TOP, include: { user: true } })).map(r => ({ ...publicPlayer(r.user), score: r.score })))),
      this.db.ranking.findUnique({ where: { userId_period: { userId: me.id, period: key } } }),
    ]);
    return { entries, me: mine && { rank: 1 + await this.db.ranking.count({ where: { ...where, score: { gt: mine.score } } }), score: mine.score } };
  }

  @Get('achievements')
  async achievements(@Me() me: User) {
    const rows = await this.db.achievement.findMany({ orderBy: { sortOrder: 'asc' }, include: { users: { where: { userId: me.id } } } });
    return rows.map(a => ({ code: a.code, name: a.name, description: a.description, icon: a.icon, threshold: a.threshold, xpReward: a.xpReward,
      progress: Math.min(a.threshold, metricValue(a.metric, me)), unlockedAt: a.users[0]?.unlockedAt ?? null }));
  }

  @Get('history')
  async history(@Me() me: User) {
    const [games, matches] = await Promise.all([
      this.db.gameSession.findMany({ where: { userId: me.id, status: 'FINISHED' }, orderBy: { finishedAt: 'desc' }, take: 20 }),
      this.db.matchParticipant.findMany({ where: { userId: me.id, match: { status: 'FINISHED' } }, orderBy: { match: { finishedAt: 'desc' } }, take: 20, include: { match: { include: { participants: { include: { user: true } } } } } }),
    ]);
    return [
      ...games.map(g => ({ kind: 'game' as const, id: g.id, mode: g.mode as string, score: g.score, correctCount: g.correctCount, xpEarned: g.xpEarned, at: g.finishedAt!, result: null, rival: null })),
      ...matches.map(p => ({ kind: 'match' as const, id: p.matchId, mode: p.match.type as string, score: p.score, correctCount: p.correctCount, xpEarned: p.xpEarned, at: p.match.finishedAt!, result: p.result, rival: p.match.participants.find(x => x.userId !== me.id)?.user.displayName ?? null })),
    ].sort((a, b) => b.at.getTime() - a.at.getTime()).slice(0, 20);
  }

  @Get('players/:username')
  async profile(@Me() me: User, @Param('username') username: string) {
    const u = username === 'me' ? me : await this.db.user.findFirst({ where: { username: username.toLowerCase().slice(0, 20), banned: false } });
    if (!u) throw new NotFoundException('Không tìm thấy người chơi này');
    const [unlocked, relation, byCategory] = await Promise.all([
      this.db.userAchievement.findMany({ where: { userId: u.id }, orderBy: { unlockedAt: 'desc' }, include: { achievement: true } }),
      this.friends.relation(me.id, u.id),
      this.db.$queryRaw<{ name: string; total: number; correct: number }[]>`
        SELECT c.name, count(a.id)::int AS total, count(a.id) FILTER (WHERE a.correct)::int AS correct
        FROM "Category" c JOIN "Question" q ON q."categoryId" = c.id JOIN "GameAnswer" a ON a."questionId" = q.id
          LEFT JOIN "GameSession" s ON s.id = a."sessionId"
        WHERE a."userId" = ${u.id}::uuid AND (s.id IS NULL OR s.status = 'FINISHED') GROUP BY c.id ORDER BY c.id`,
    ]);
    return {
      ...publicPlayer(u), isMe: u.id === me.id, relation, joinedAt: u.createdAt, xp: u.xp, tierInfo: tierOf(u.rating), byCategory,
      stats: { gamesPlayed: u.gamesPlayed, correctAnswers: u.correctAnswers, totalAnswers: u.totalAnswers, bestCombo: u.bestCombo, bestEndless: u.bestEndless, perfectGames: u.perfectGames, dailyCompleted: u.dailyCompleted, wins: u.wins, losses: u.losses, draws: u.draws, streak: u.streak, longestStreak: u.longestStreak },
      achievements: unlocked.map(a => ({ code: a.code, name: a.achievement.name, icon: a.achievement.icon, unlockedAt: a.unlockedAt })),
    };
  }
  @Patch('players/me')
  async update(@Me() me: User, @Body(new Zod(profileBody)) data: z.output<typeof profileBody>) {
    if (data.frame && !framesFor(me).find(f => f.code === data.frame)!.unlocked) throw new ConflictException('Bạn chưa mở khung này');
    return { user: publicMe(await this.db.user.update({ where: { id: me.id }, data })) };
  }
}
