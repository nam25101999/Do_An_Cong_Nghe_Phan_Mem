import { Controller, Get } from '@nestjs/common';
import { Me } from '../auth/auth.guard.js';
import { Db } from '../core/db.service.js';
import { seasonBounds, seasonKey } from '../core/time.js';
import type { User } from '../generated/prisma/client.js';
import { SEASON_XP } from './season.service.js';

@Controller('season')
export class SeasonController {
  constructor(private readonly db: Db) {}
  @Get()
  async current(@Me() me: User) {
    const key = seasonKey(new Date());
    const past = await this.db.seasonResult.findMany({ where: { userId: me.id }, orderBy: { seasonKey: 'desc' }, take: 6 });
    return { key, endsAt: seasonBounds(key).end, rewards: Object.entries(SEASON_XP).map(([tier, xp]) => ({ tier, xp })), past: past.map(p => ({ key: p.seasonKey, rank: p.rank, rating: p.rating, tier: p.tier, xpReward: p.xpReward })) };
  }
}
