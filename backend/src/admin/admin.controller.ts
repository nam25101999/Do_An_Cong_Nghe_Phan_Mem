import { BadRequestException, Body, ConflictException, Controller, Delete, Get, HttpCode, NotFoundException, Param, ParseIntPipe, ParseUUIDPipe, Patch, Post, Put, Query } from '@nestjs/common';
import { z } from 'zod';
import { ArenaGateway } from '../arena/arena.gateway.js';
import { AdminOnly, Me } from '../auth/auth.guard.js';
import { AuthService } from '../auth/auth.service.js';
import { Cache } from '../core/cache.service.js';
import { Db } from '../core/db.service.js';
import { Zod } from '../core/zod.pipe.js';
import { QuestionService } from '../game/question.service.js';
import { loadSuspects } from './suspects.js';
import { AuditService } from '../system/audit.service.js';
import type { User } from '../generated/prisma/client.js';
import { publicPlayer } from '../players/player.view.js';
import { REAL_USER } from '../players/system-user.js';

const PAGE = 20;
const page = z.coerce.number().int().min(1).max(10_000).default(1), text = (max: number, label: string) => z.string().trim().min(1, `Bạn chưa nhập ${label}`).max(max, `${label} quá dài`);
const difficulty = z.enum(['EASY', 'MEDIUM', 'HARD', 'EXPERT']);
const userQuery = z.object({ page, q: z.string().trim().max(60).default('') });
const userBody = z.object({ role: z.enum(['USER', 'ADMIN']).optional(), banned: z.boolean().optional() });
const questionQuery = z.object({ page, q: z.string().trim().max(100).default(''), category: z.coerce.number().int().optional(), difficulty: difficulty.optional(), active: z.enum(['true', 'false']).optional() });
const questionBody = z.object({
  categoryId: z.number().int(), difficulty, text: text(500, 'đề bài'), figure: z.string().trim().max(300).nullish().transform(v => v || null),
  options: z.array(text(120, 'đáp án')).min(2, 'Cần ít nhất 2 đáp án').max(6, 'Tối đa 6 đáp án'), answerIndex: z.number().int().min(0), explanation: text(600, 'giải thích'), memorizeMs: z.number().int().min(2000, 'Thời gian ghi nhớ từ 2 đến 30 giây').max(30_000, 'Thời gian ghi nhớ từ 2 đến 30 giây').nullish(), active: z.boolean().default(true),
}).refine(q => q.answerIndex < q.options.length, 'Bạn chưa chọn đáp án đúng').refine(q => new Set(q.options).size === q.options.length, 'Các đáp án không được trùng nhau').refine(q => !q.memorizeMs || q.figure, 'Câu trí nhớ cần có hình để ghi nhớ');
const categoryBody = z.object({ name: text(50, 'tên chủ đề'), description: z.string().trim().max(200).default(''), icon: z.enum(['brain', 'puzzle', 'calculator', 'eye', 'book', 'memory']).default('brain') });
const slugify = (s: string) => s.toLowerCase().replaceAll('đ', 'd').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 30);
const duplicate = (message: string) => (e: { code?: string }): never => {
  if (e.code === 'P2002') throw new ConflictException(message);
  if (e.code === 'P2003') throw new BadRequestException('Chủ đề không tồn tại');
  if (e.code === 'P2025') throw new NotFoundException('Mục này không còn tồn tại');
  throw e;
};

@AdminOnly()
@Controller('admin')
export class AdminController {
  constructor(private readonly db: Db, private readonly cache: Cache, private readonly gateway: ArenaGateway, private readonly audit: AuditService, private readonly auth: AuthService, private readonly bank: QuestionService) {}

  @Get('stats')
  stats() { return this.cache.remember('admin:stats', 30, () => this.loadStats()); }

  private async loadStats() {
    const week = new Date(Date.now() - 7 * 86_400_000);
    const [users, newUsers, questions, games, matches, answers, correct, daily, hardest] = await Promise.all([
      this.db.user.count({ where: REAL_USER }), this.db.user.count({ where: { ...REAL_USER, createdAt: { gte: week } } }), this.db.question.count({ where: { active: true } }),
      this.db.gameSession.count({ where: { status: 'FINISHED' } }), this.db.match.count({ where: { status: 'FINISHED', type: { not: 'PRACTICE' } } }), this.db.gameAnswer.count(), this.db.gameAnswer.count({ where: { correct: true } }),
      this.db.$queryRaw<{ day: string; games: number; matches: number }[]>`
        SELECT to_char(d, 'DD/MM') AS day,
          (SELECT count(*)::int FROM "GameSession" g WHERE g.status = 'FINISHED' AND ((g."finishedAt" AT TIME ZONE 'UTC') AT TIME ZONE 'Asia/Ho_Chi_Minh')::date = d::date) AS games,
          (SELECT count(*)::int FROM "Match" m WHERE m.status = 'FINISHED' AND m.type::text <> 'PRACTICE' AND ((m."finishedAt" AT TIME ZONE 'UTC') AT TIME ZONE 'Asia/Ho_Chi_Minh')::date = d::date) AS matches
        FROM generate_series((now() AT TIME ZONE 'Asia/Ho_Chi_Minh')::date - 6, (now() AT TIME ZONE 'Asia/Ho_Chi_Minh')::date, interval '1 day') d ORDER BY d`,
      this.db.$queryRaw<{ id: number; text: string; total: number; correct: number }[]>`
        SELECT q.id, q.text, count(*)::int AS total, count(*) FILTER (WHERE a.correct)::int AS correct FROM "GameAnswer" a JOIN "Question" q ON q.id = a."questionId"
        GROUP BY q.id HAVING count(*) >= 3 ORDER BY count(*) FILTER (WHERE a.correct)::float / count(*), count(*) DESC LIMIT 5`,
    ]);
    return { users, newUsers, questions, games, matches, answers, accuracy: answers ? correct / answers : null, daily, hardest };
  }

  @Get('users')
  async users(@Query(new Zod(userQuery)) { page, q }: z.output<typeof userQuery>) {
    const where = { ...REAL_USER, ...(q && { OR: (['username', 'displayName', 'email'] as const).map(f => ({ [f]: { contains: q, mode: 'insensitive' as const } })) }) };
    const [total, rows] = await Promise.all([this.db.user.count({ where }), this.db.user.findMany({ where, orderBy: [{ createdAt: 'desc' }, { id: 'asc' }], skip: (page - 1) * PAGE, take: PAGE })]);
    return { total, pages: Math.max(1, Math.ceil(total / PAGE)), rows: rows.map(u => ({ id: u.id, email: u.email, role: u.role, banned: u.banned, gamesPlayed: u.gamesPlayed, createdAt: u.createdAt, ...publicPlayer(u) })) };
  }
  @Patch('users/:id')
  async updateUser(@Me() me: User, @Param('id', ParseUUIDPipe) id: string, @Body(new Zod(userBody)) data: z.output<typeof userBody>) {
    if (id === me.id) throw new ConflictException('Bạn không thể tự đổi quyền hoặc khóa tài khoản của mình');
    const u = await this.db.user.update({ where: { id, ...REAL_USER }, data }).catch(duplicate(''));
    if (data.banned) { await this.db.loginSession.deleteMany({ where: { userId: id } }); this.gateway.kick(id); }
    await this.audit.log(me, `Cập nhật @${u.username}: ${data.role ? `quyền ${data.role}` : ''}${data.banned === undefined ? '' : data.banned ? 'khóa tài khoản' : 'mở khóa'}`);
    return { id: u.id, role: u.role, banned: u.banned };
  }

  @Get('suspects') suspects() { return this.cache.remember('admin:suspects', 60, () => loadSuspects(this.db)); }

  // Người chơi quên mật khẩu: cấp mật khẩu tạm, chỉ hiện một lần. Không dùng được với quản trị viên khác.
  @Post('users/:id/password') @HttpCode(200)
  async resetPassword(@Me() me: User, @Param('id', ParseUUIDPipe) id: string) {
    const u = await this.db.user.findFirst({ where: { id, ...REAL_USER } });
    if (!u) throw new NotFoundException('Không tìm thấy người chơi này');
    if (u.role === 'ADMIN') throw new ConflictException('Không đặt lại được mật khẩu của quản trị viên');
    const password = await this.auth.resetPassword(id);
    await this.audit.log(me, `Đặt lại mật khẩu của @${u.username}`);
    return { password };
  }

  // Câu có tỉ lệ đúng thực tế lệch hẳn với độ khó đang ghi, để quản trị viên xem lại.
  @Get('questions/misfit')
  misfit() {
    return this.cache.remember('admin:misfit', 60, () => this.db.$queryRaw<{ id: number; text: string; difficulty: string; category: string; total: number; correct: number }[]>`
      WITH s AS (SELECT q.id, q.text, q.difficulty::text AS difficulty, c.name AS category, count(*)::int AS total, count(*) FILTER (WHERE a.correct)::int AS correct,
        CASE q.difficulty WHEN 'EASY' THEN 0.8 WHEN 'MEDIUM' THEN 0.62 WHEN 'HARD' THEN 0.45 ELSE 0.32 END AS expected
        FROM "GameAnswer" a JOIN "Question" q ON q.id = a."questionId" JOIN "Category" c ON c.id = q."categoryId" WHERE q.active GROUP BY q.id, c.name HAVING count(*) >= 10)
      SELECT id, text, difficulty, category, total, correct FROM s WHERE abs(correct::float / total - expected) > 0.3 ORDER BY abs(correct::float / total - expected) DESC, id LIMIT 20`);
  }

  @Get('questions')
  async questions(@Query(new Zod(questionQuery)) f: z.output<typeof questionQuery>) {
    const where = { ...(f.q && { text: { contains: f.q, mode: 'insensitive' as const } }), ...(f.category && { categoryId: f.category }), ...(f.difficulty && { difficulty: f.difficulty }), ...(f.active && { active: f.active === 'true' }) };
    const [total, rows] = await Promise.all([this.db.question.count({ where }), this.db.question.findMany({ where, orderBy: { id: 'desc' }, skip: (f.page - 1) * PAGE, take: PAGE, include: { category: true } })]);
    return { total, pages: Math.max(1, Math.ceil(total / PAGE)), rows };
  }
  @Post('questions')
  async createQuestion(@Me() me: User, @Body(new Zod(questionBody)) data: z.output<typeof questionBody>) {
    const q = await this.db.question.create({ data }).catch(duplicate('Chủ đề này đã có câu hỏi giống hệt'));
    this.bank.changed();
    await this.audit.log(me, `Thêm câu hỏi số ${q.id}`);
    return q;
  }
  @Put('questions/:id')
  async updateQuestion(@Me() me: User, @Param('id', ParseIntPipe) id: number, @Body(new Zod(questionBody)) data: z.output<typeof questionBody>) {
    const q = await this.db.question.update({ where: { id }, data }).catch(duplicate('Chủ đề này đã có câu hỏi giống hệt'));
    this.bank.changed();
    await this.audit.log(me, `Sửa câu hỏi số ${id}`);
    return q;
  }
  // Câu đã có người trả lời thì chỉ ẩn đi, để lịch sử các ván cũ không bị hỏng.
  @Delete('questions/:id')
  async deleteQuestion(@Me() me: User, @Param('id', ParseIntPipe) id: number) {
    const used = await this.db.gameAnswer.count({ where: { questionId: id } }) + await this.db.gameSession.count({ where: { questionIds: { has: id } } }) + await this.db.dailyChallenge.count({ where: { questionIds: { has: id } } }) + await this.db.match.count({ where: { questionIds: { has: id } } });
    if (used) await this.db.question.update({ where: { id }, data: { active: false } }).catch(duplicate(''));
    else await this.db.question.delete({ where: { id } }).catch(duplicate(''));
    this.bank.changed();
    await this.audit.log(me, `${used ? 'Ẩn' : 'Xóa'} câu hỏi số ${id}`);
    return { hidden: used > 0 };
  }

  @Get('categories')
  async categories() {
    const rows = await this.db.category.findMany({ orderBy: { id: 'asc' }, include: { _count: { select: { questions: true } } } });
    return rows.map(({ _count, ...c }) => ({ ...c, questions: _count.questions }));
  }
  @Post('categories')
  async createCategory(@Me() me: User, @Body(new Zod(categoryBody)) data: z.output<typeof categoryBody>) {
    const slug = slugify(data.name);
    if (!slug) throw new BadRequestException('Tên chủ đề cần có chữ hoặc số');
    const c = await this.db.category.create({ data: { ...data, slug } }).catch(duplicate('Đã có chủ đề trùng tên'));
    await this.audit.log(me, `Thêm chủ đề “${c.name}”`);
    return c;
  }
  @Put('categories/:id')
  async updateCategory(@Me() me: User, @Param('id', ParseIntPipe) id: number, @Body(new Zod(categoryBody)) data: z.output<typeof categoryBody>) {
    const c = await this.db.category.update({ where: { id }, data }).catch(duplicate('Đã có chủ đề trùng tên'));
    await this.audit.log(me, `Sửa chủ đề “${c.name}”`);
    return c;
  }
  @Delete('categories/:id')
  async deleteCategory(@Me() me: User, @Param('id', ParseIntPipe) id: number) {
    if (await this.db.question.count({ where: { categoryId: id } })) throw new ConflictException('Chủ đề này còn câu hỏi, hãy chuyển hoặc xóa câu hỏi trước');
    const c = await this.db.category.delete({ where: { id } }).catch(duplicate(''));
    await this.audit.log(me, `Xóa chủ đề “${c.name}”`);
    return { ok: true };
  }
}
