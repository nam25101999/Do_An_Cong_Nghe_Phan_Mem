import { Body, Controller, Get, HttpCode, NotFoundException, Param, ParseUUIDPipe, Post } from '@nestjs/common';
import { z } from 'zod';
import { Me, Public } from '../auth/auth.guard.js';
import { Cache } from '../core/cache.service.js';
import { Db } from '../core/db.service.js';
import { dayKey } from '../core/time.js';
import { Zod } from '../core/zod.pipe.js';
import type { User } from '../generated/prisma/client.js';
import { REAL_USER } from '../players/system-user.js';
import { GameService } from './game.service.js';
import { QuestionService } from './question.service.js';
import { askView, revealView } from './question.view.js';

const startBody = z.object({
  mode: z.enum(['SOLO', 'ENDLESS', 'DAILY']), category: z.string().max(30).nullish().transform(v => v || null),
  difficulty: z.enum(['EASY', 'MEDIUM', 'HARD', 'EXPERT']).nullish().transform(v => v ?? null),
});
const answerBody = z.object({ index: z.number().int().min(0), choice: z.number().int().min(0).max(5).nullable() });
const sampleBody = z.object({ choice: z.number().int().min(0).max(5) });
const Id = () => Param('id', new ParseUUIDPipe({ exceptionFactory: () => new NotFoundException('Không tìm thấy ván chơi') }));

@Controller()
export class GameController {
  constructor(private readonly games: GameService, private readonly questions: QuestionService, private readonly db: Db, private readonly cache: Cache) {}

  @Public() @Get('categories')
  async categories() {
    const rows = await this.db.category.findMany({ orderBy: { id: 'asc' }, include: { _count: { select: { questions: { where: { active: true } } } } } });
    return rows.map(c => ({ slug: c.slug, name: c.name, description: c.description, icon: c.icon, questions: c._count.questions }));
  }
  // Câu hỏi dùng thử ở trang chủ, đổi mỗi ngày.
  private sample() {
    return this.cache.remember(`sample:${dayKey(new Date())}`, 3600, async () => (await this.questions.choose(1, { difficulty: 'EASY', noMemory: true }))[0]!);
  }
  @Public() @Get('sample')
  async getSample() {
    const [id, stats] = await Promise.all([this.sample(), this.cache.remember('home:stats', 60, async () => {
      const [questions, players, games] = await Promise.all([this.db.question.count({ where: { active: true } }), this.db.user.count({ where: REAL_USER }), this.db.gameSession.count({ where: { status: 'FINISHED' } })]);
      return { questions, players, games };
    })]);
    return { question: askView('sample', await this.questions.get(id)), stats };
  }
  @Public() @Post('sample') @HttpCode(200)
  async checkSample(@Body(new Zod(sampleBody)) body: z.output<typeof sampleBody>) {
    const reveal = revealView('sample', await this.questions.get(await this.sample()));
    return { ...reveal, correct: reveal.correctChoice === body.choice };
  }

  @Get('daily') daily(@Me() me: User) { return this.games.dailyInfo(me.id); }
  @Post('games')
  start(@Me() me: User, @Body(new Zod(startBody)) b: z.output<typeof startBody>) {
    return b.mode === 'DAILY' ? this.games.startDaily(me.id) : b.mode === 'ENDLESS' ? this.games.startEndless(me.id) : this.games.startSolo(me.id, b.category, b.difficulty);
  }
  @Get('games/unfinished') unfinished(@Me() me: User) { return this.games.unfinished(me.id); }
  @Get('games/:id') state(@Me() me: User, @Id() id: string) { return this.games.state(me.id, id); }
  @Post('games/:id/answer') @HttpCode(200)
  answer(@Me() me: User, @Id() id: string, @Body(new Zod(answerBody)) b: z.output<typeof answerBody>) { return this.games.answer(me.id, id, b.index, b.choice); }
  @Post('games/:id/next') @HttpCode(200) next(@Me() me: User, @Id() id: string) { return this.games.next(me.id, id); }
  @Post('games/:id/quit') @HttpCode(200) quit(@Me() me: User, @Id() id: string) { return this.games.quit(me.id, id); }
  @Get('games/:id/result') result(@Me() me: User, @Id() id: string) { return this.games.result(me.id, id); }
}
