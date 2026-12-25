import { Controller, Get, type OnModuleInit } from '@nestjs/common';
import { ArenaService } from '../arena/arena.service.js';
import { AdminOnly } from '../auth/auth.guard.js';
import { Cache } from '../core/cache.service.js';
import { Db } from '../core/db.service.js';
import { KEEP_DAYS, Monitor } from './monitor.js';

@AdminOnly()
@Controller('admin/system')
export class SystemController implements OnModuleInit {
  constructor(private readonly db: Db, private readonly cache: Cache, private readonly arena: ArenaService, private readonly monitor: Monitor) {}
  async onModuleInit() { await this.db.errorLog.deleteMany({ where: { createdAt: { lt: new Date(Date.now() - KEEP_DAYS * 86_400_000) } } }); }
  @Get()
  async status() {
    const start = performance.now(); await this.db.$queryRaw`SELECT 1`; const dbMs = Math.round(performance.now() - start);
    const [errors, audit] = await Promise.all([
      this.db.errorLog.findMany({ orderBy: { id: 'desc' }, take: 20, select: { id: true, source: true, message: true, stack: true, createdAt: true } }),
      this.db.auditLog.findMany({ orderBy: { id: 'desc' }, take: 20, include: { admin: { select: { displayName: true } } } }),
    ]);
    const m = this.monitor;
    return {
      uptimeMs: Date.now() - m.startedAt, memoryMb: Math.round(process.memoryUsage().rss / 1048576), dbMs, cache: this.cache.usingRedis ? 'redis' : 'memory', ...this.arena.status,
      requests: m.requests, errors: m.errors, slow: m.slow, p50: m.percentile(0.5), p95: m.percentile(0.95), slowest: [...m.slowest].map(([route, s]) => ({ route, ...s })).sort((a, b) => b.count - a.count).slice(0, 5),
      recentErrors: errors, audit: audit.map(a => ({ id: a.id, action: a.action, admin: a.admin?.displayName ?? 'Tài khoản đã xóa', createdAt: a.createdAt })),
    };
  }
}
