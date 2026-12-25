import { Body, ConflictException, Controller, Get, HttpCode, NotFoundException, Post } from '@nestjs/common';
import { z } from 'zod';
import { Me } from '../auth/auth.guard.js';
import { Db } from '../core/db.service.js';
import { nextDayStart, nextWeekStart } from '../core/time.js';
import { Zod } from '../core/zod.pipe.js';
import { missionsFor } from '../game/missions.js';
import { ProgressService } from '../game/progress.service.js';
import type { User } from '../generated/prisma/client.js';
import { publicMe } from './player.view.js';

const claimBody = z.object({ code: z.string().max(30) });

@Controller('missions')
export class MissionsController {
  constructor(private readonly db: Db, private readonly progress: ProgressService) {}
  @Get()
  async list(@Me() me: User) {
    const now = new Date(), groups = missionsFor(now);
    const rows = await this.db.missionProgress.findMany({ where: { userId: me.id, period: { in: groups.map(g => g.period) } } });
    return groups.map(g => ({ scope: g.scope, resetsAt: g.scope === 'DAILY' ? nextDayStart(now) : nextWeekStart(now), missions: g.missions.map(m => {
      const row = rows.find(r => r.period === g.period && r.code === m.code);
      return { code: m.code, name: m.name, target: m.target, xp: m.xp, progress: row?.progress ?? 0, claimed: !!row?.claimedAt };
    }) }));
  }
  @Post('claim') @HttpCode(200)
  async claim(@Me() me: User, @Body(new Zod(claimBody)) { code }: z.output<typeof claimBody>) {
    const now = new Date(), group = missionsFor(now).find(g => g.missions.some(m => m.code === code)), mission = group?.missions.find(m => m.code === code);
    if (!group || !mission) throw new NotFoundException('Nhiệm vụ này đã hết hạn');
    await this.db.$transaction(async tx => {
      const won = await tx.missionProgress.updateMany({ where: { userId: me.id, period: group.period, code, progress: { gte: mission.target }, claimedAt: null }, data: { claimedAt: now } });
      if (!won.count) throw new ConflictException('Nhiệm vụ chưa xong hoặc bạn đã nhận thưởng rồi');
      await this.progress.grantXp(tx, me.id, mission.xp, now);
    });
    return { xp: mission.xp, user: publicMe(await this.db.user.findUniqueOrThrow({ where: { id: me.id } })) };
  }
}
