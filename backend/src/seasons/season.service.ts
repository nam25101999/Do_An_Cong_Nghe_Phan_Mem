import { Injectable, Logger, type OnModuleDestroy, type OnModuleInit } from '@nestjs/common';
import { Db } from '../core/db.service.js';
import { previousSeason, seasonBounds, seasonKey } from '../core/time.js';
import { ProgressService } from '../game/progress.service.js';
import { tierOf } from '../game/scoring.js';

export const SEASON_XP: Record<string, number> = { 'Đồng': 100, 'Bạc': 200, 'Vàng': 350, 'Bạch Kim': 500, 'Kim Cương': 750, 'Cao Thủ': 1000 };
// Sang mùa mới, điểm hạng co về mốc 1000 một nửa: người giỏi vẫn có lợi thế nhưng phải leo lại.
export const softReset = (rating: number) => Math.round(1000 + (rating - 1000) / 2);

@Injectable()
export class SeasonService implements OnModuleInit, OnModuleDestroy {
  private readonly log = new Logger('Season');
  private timer?: NodeJS.Timeout;
  constructor(private readonly db: Db, private readonly progress: ProgressService) {}
  async onModuleInit() {
    const run = () => this.closePrevious().catch(e => this.log.error(e));
    await run();
    this.timer = setInterval(run, 60_000);
  }
  onModuleDestroy() { clearInterval(this.timer); }

  // Chốt mùa vừa qua đúng một lần: ghi hạng, trao XP, co điểm hạng. Trả về số người được xếp hạng.
  async closePrevious(now = new Date()): Promise<number> {
    const key = previousSeason(seasonKey(now)), { start, end } = seasonBounds(key);
    if (await this.db.season.findUnique({ where: { key } })) return 0;
    return this.db.$transaction(async tx => {
      const claimed = await tx.season.createMany({ data: [{ key, closedAt: now }], skipDuplicates: true });
      if (!claimed.count) return 0;
      // Khóa mọi người chơi trước khi đọc điểm hạng, để trận đang lưu cùng lúc không bị ghi đè. Thứ tự khóa giống lúc lưu trận.
      await tx.$queryRaw`SELECT 1 FROM "User" ORDER BY id FOR UPDATE`;
      const played = await tx.user.findMany({
        where: { banned: false, matches: { some: { match: { type: 'RANKED', status: 'FINISHED', finishedAt: { gte: start, lt: end } } } } },
        orderBy: [{ rating: 'desc' }, { wins: 'desc' }, { id: 'asc' }], select: { id: true, rating: true },
      });
      await tx.seasonResult.createMany({ data: played.map((u, i) => { const tier = tierOf(u.rating).name; return { seasonKey: key, userId: u.id, rank: i + 1, rating: u.rating, tier, xpReward: SEASON_XP[tier]! }; }) });
      for (const u of played) {
        await this.progress.grantXp(tx, u.id, SEASON_XP[tierOf(u.rating).name]!, now);
        await tx.user.update({ where: { id: u.id }, data: { rating: softReset(u.rating) } });
      }
      return played.length;
    }, { timeout: 60_000 });
  }
}
