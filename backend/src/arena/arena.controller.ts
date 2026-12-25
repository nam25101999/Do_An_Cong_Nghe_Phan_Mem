import { Controller, Get, NotFoundException, Param, ParseUUIDPipe } from '@nestjs/common';
import { Me } from '../auth/auth.guard.js';
import { Db } from '../core/db.service.js';
import type { User } from '../generated/prisma/client.js';
import { reviewView } from '../game/question.view.js';
import { publicPlayer } from '../players/player.view.js';

@Controller('matches')
export class ArenaController {
  constructor(private readonly db: Db) {}
  // Chỉ hai người trong trận xem được kết quả chi tiết.
  @Get(':id/result')
  async result(@Me() me: User, @Param('id', ParseUUIDPipe) id: string) {
    const m = await this.db.match.findFirst({ where: { id, status: 'FINISHED', participants: { some: { userId: me.id } } }, include: { participants: { include: { user: true } } } });
    if (!m) throw new NotFoundException('Không tìm thấy kết quả trận đấu');
    const [answers, unlocked] = await Promise.all([
      this.db.gameAnswer.findMany({ where: { matchId: id, userId: me.id }, orderBy: { orderIndex: 'asc' }, include: { question: { include: { category: true } } } }),
      this.db.userAchievement.findMany({ where: { userId: me.id, unlockedAt: m.finishedAt! }, include: { achievement: true } }),
    ]);
    const side = (mine: boolean) => {
      const p = m.participants.find(x => (x.userId === me.id) === mine)!;
      return { player: publicPlayer(p.user), score: p.score, correctCount: p.correctCount, maxCombo: p.maxCombo, result: p.result, forfeited: p.forfeited, ratingBefore: p.ratingBefore, ratingAfter: p.ratingAfter, xpEarned: p.xpEarned };
    };
    return {
      id, type: m.type, finishedAt: m.finishedAt, total: m.questionIds.length, me: side(true), rival: side(false),
      unlocked: unlocked.map(u => ({ code: u.code, name: u.achievement.name, description: u.achievement.description, icon: u.achievement.icon, xpReward: u.achievement.xpReward })),
      answers: answers.map(a => reviewView(a.question, a)),
    };
  }
}
