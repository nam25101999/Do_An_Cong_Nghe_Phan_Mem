import { Injectable, NotFoundException, ServiceUnavailableException } from '@nestjs/common';
import { Db } from '../core/db.service.js';
import type { Difficulty } from '../generated/prisma/client.js';
import type { FullQuestion } from './question.view.js';
import { kindOf, pickQuestions, type PoolItem } from './selection.js';

const POOL_MS = 60_000;

@Injectable()
export class QuestionService {
  constructor(private readonly db: Db) {}
  // Danh sách câu đang dùng được giữ trong bộ nhớ, vì ván nào mở cũng cần. Quản trị sửa câu hỏi thì gọi changed().
  private active: { until: number; items: Promise<(PoolItem & { slug: string })[]> } | null = null;
  changed() { this.active = null; }
  private async loadActive() {
    const rows = await this.db.question.findMany({ where: { active: true }, select: { id: true, difficulty: true, text: true, memorizeMs: true, category: { select: { slug: true } } } });
    return rows.map(({ text, category, memorizeMs, ...q }) => ({ ...q, memory: !!memorizeMs, slug: category.slug, kind: kindOf(text) }));
  }
  async pool(categorySlug?: string | null): Promise<PoolItem[]> {
    if (!this.active || this.active.until < Date.now()) {
      const items = this.loadActive(); this.active = { until: Date.now() + POOL_MS, items };
      items.catch(() => { if (this.active?.items === items) this.active = null; });
    }
    const all = await this.active.items;
    return categorySlug ? all.filter(q => q.slug === categorySlug) : all;
  }
  async recentIds(userIds: string[]) {
    const rows = await this.db.gameAnswer.findMany({ where: { userId: { in: userIds } }, orderBy: { id: 'desc' }, take: 200 * userIds.length, select: { questionId: true } });
    return new Set(rows.map(r => r.questionId));
  }
  async choose(count: number, o: { categorySlug?: string | null; difficulty?: Difficulty | null; userIds?: string[]; noMemory?: boolean } = {}) {
    if (o.categorySlug && !await this.db.category.findUnique({ where: { slug: o.categorySlug } })) throw new NotFoundException('Không có chủ đề này');
    const ids = pickQuestions((await this.pool(o.categorySlug)).filter(q => !o.noMemory || !q.memory), count, o.difficulty, o.userIds ? await this.recentIds(o.userIds) : undefined);
    if (ids.length < count) throw new ServiceUnavailableException(`Chủ đề này chưa đủ ${count} câu hỏi`);
    return ids;
  }
  async get(id: number): Promise<FullQuestion> { return this.db.question.findUniqueOrThrow({ where: { id }, include: { category: true } }); }
  async getMany(ids: number[]): Promise<FullQuestion[]> {
    const rows = new Map((await this.db.question.findMany({ where: { id: { in: ids } }, include: { category: true } })).map(q => [q.id, q]));
    return ids.map(id => rows.get(id)!);
  }
}
