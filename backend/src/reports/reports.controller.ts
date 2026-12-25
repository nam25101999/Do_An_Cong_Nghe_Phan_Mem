import { Body, Controller, ForbiddenException, Get, HttpCode, NotFoundException, Param, ParseIntPipe, Post, Query } from '@nestjs/common';
import { z } from 'zod';
import { AdminOnly, Me } from '../auth/auth.guard.js';
import { Db } from '../core/db.service.js';
import { Zod } from '../core/zod.pipe.js';
import type { User } from '../generated/prisma/client.js';
import { AuditService } from '../system/audit.service.js';

const reportBody = z.object({ reason: z.enum(['WRONG_ANSWER', 'UNCLEAR', 'TYPO', 'OFFENSIVE'], 'Bạn chưa chọn lý do'), note: z.string().trim().max(300, 'Ghi chú tối đa 300 ký tự').default('') });
const closeBody = z.object({ status: z.enum(['RESOLVED', 'DISMISSED']) });
const listQuery = z.object({ status: z.enum(['OPEN', 'CLOSED']).default('OPEN') });

@Controller()
export class ReportsController {
  constructor(private readonly db: Db, private readonly audit: AuditService) {}
  @Post('questions/:id/report') @HttpCode(200)
  async report(@Me() me: User, @Param('id', ParseIntPipe) questionId: number, @Body(new Zod(reportBody)) data: z.output<typeof reportBody>) {
    // Chỉ người đã gặp câu này mới báo được, để tránh báo hàng loạt.
    if (!await this.db.gameAnswer.findFirst({ where: { questionId, userId: me.id } })) throw new ForbiddenException('Bạn chỉ báo được câu mình đã gặp');
    await this.db.questionReport.upsert({ where: { questionId_userId: { questionId, userId: me.id } }, create: { ...data, questionId, userId: me.id }, update: { ...data, status: 'OPEN', createdAt: new Date(), closedAt: null } });
    return { ok: true };
  }
  @AdminOnly() @Get('admin/reports')
  async list(@Query(new Zod(listQuery)) { status }: z.output<typeof listQuery>) {
    const rows = await this.db.questionReport.findMany({ where: { status: status === 'OPEN' ? 'OPEN' : { not: 'OPEN' } }, orderBy: { createdAt: 'desc' }, take: 100, include: { question: { include: { category: true } }, user: { select: { username: true, displayName: true } } } });
    return rows.map(r => ({ id: r.id, reason: r.reason, note: r.note, status: r.status, createdAt: r.createdAt, user: r.user, question: r.question }));
  }
  @AdminOnly() @Post('admin/reports/:id/close') @HttpCode(200)
  async close(@Me() me: User, @Param('id', ParseIntPipe) id: number, @Body(new Zod(closeBody)) { status }: z.output<typeof closeBody>) {
    const done = await this.db.questionReport.updateMany({ where: { id }, data: { status, closedAt: new Date() } });
    if (!done.count) throw new NotFoundException('Không tìm thấy báo cáo này');
    await this.audit.log(me, `${status === 'RESOLVED' ? 'Đã xử lý' : 'Bỏ qua'} báo cáo số ${id}`);
    return { ok: true };
  }
}
