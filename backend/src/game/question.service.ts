import { Injectable, NotFoundException, ServiceUnavailableException } from '@nestjs/common';
import { Db } from '../core/db.service.js';
import type { Difficulty } from '../generated/prisma/client.js';
import type { FullQuestion } from './question.view.js';
import { kindOf, pickQuestions, type PoolItem } from './selection.js';

@Injectable()
export class QuestionService {
  constructor(private readonly db: Db) {}
  async pool(categorySlug?: string | null): Promise<PoolItem[]> {
    const rows = await this.db.question.findMany({ where: { active: true, ...(categorySlug && { category: { slug: categorySlug } }) }, select: { id: true, difficulty: true, text: true } });
    return rows.map(({ text, ...q }) => ({ ...q, kind: kindOf(text) }));
  }
  async recentIds(userIds: string[]) {
    const rows = await this.db.gameAnswer.findMany({ where: { userId: { in: userIds } }, orderBy: { id: 'desc' }, take: 200 * userIds.length, select: { questionId: true } });
    return new Set(rows.map(r => r.questionId));
  }
  async choose(count: number, o: { categorySlug?: string | null; difficulty?: Difficulty | null; userIds?: string[] } = {}) {
    if (o.categorySlug && !await this.db.category.findUnique({ where: { slug: o.categorySlug } })) throw new NotFoundException('Không có chủ đề này');
    const ids = pickQuestions(await this.pool(o.categorySlug), count, o.difficulty, o.userIds ? await this.recentIds(o.userIds) : undefined);
    if (ids.length < count) throw new ServiceUnavailableException(`Chủ đề này chưa đủ ${count} câu hỏi`);
    return ids;
  }
  async get(id: number): Promise<FullQuestion> { return this.db.question.findUniqueOrThrow({ where: { id }, include: { category: true } }); }
  async getMany(ids: number[]): Promise<FullQuestion[]> {
    const rows = new Map((await this.db.question.findMany({ where: { id: { in: ids } }, include: { category: true } })).map(q => [q.id, q]));
    return ids.map(id => rows.get(id)!);
  }
}
