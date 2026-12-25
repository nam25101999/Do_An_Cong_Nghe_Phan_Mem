import { Body, Controller, Delete, Get, HttpCode, NotFoundException, Param, ParseUUIDPipe, Post } from '@nestjs/common';
import { z } from 'zod';
import { AdminOnly, Me } from '../auth/auth.guard.js';
import { Zod } from '../core/zod.pipe.js';
import type { User } from '../generated/prisma/client.js';
import { AuditService } from '../system/audit.service.js';
import { TournamentService } from './tournament.service.js';

const body = z.object({ name: z.string().trim().min(3, 'Tên giải cần ít nhất 3 ký tự').max(60, 'Tên giải quá dài'), size: z.union([z.literal(4), z.literal(8), z.literal(16)], 'Số người phải là 4, 8 hoặc 16'), startsAt: z.iso.datetime({ offset: true, error: 'Giờ bắt đầu không hợp lệ' }).transform(v => new Date(v)) });
const Id = () => Param('id', new ParseUUIDPipe({ exceptionFactory: () => new NotFoundException('Không tìm thấy giải đấu') }));

@Controller('tournaments')
export class TournamentController {
  constructor(private readonly tournaments: TournamentService, private readonly audit: AuditService) {}
  @Get() list(@Me() me: User) { return this.tournaments.list(me); }
  @Get(':id') detail(@Me() me: User, @Id() id: string) { return this.tournaments.detail(me, id); }
  @Post(':id/join') @HttpCode(200) join(@Me() me: User, @Id() id: string) { return this.tournaments.join(me, id); }
  @Post(':id/leave') @HttpCode(200) leave(@Me() me: User, @Id() id: string) { return this.tournaments.leave(me, id); }
  @AdminOnly() @Post()
  async create(@Me() me: User, @Body(new Zod(body)) data: z.output<typeof body>) { const t = await this.tournaments.create(data); await this.audit.log(me, `Tạo giải đấu “${t.name}”`); return t; }
  @AdminOnly() @Delete(':id')
  async cancel(@Me() me: User, @Id() id: string) { const t = await this.tournaments.cancel(id); await this.audit.log(me, `Hủy giải đấu “${t.name}”`); return { ok: true }; }
}
