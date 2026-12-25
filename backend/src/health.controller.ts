import { Controller, Get, ServiceUnavailableException } from '@nestjs/common';
import { Public } from './auth/auth.guard.js';
import { Cache } from './core/cache.service.js';
import { Db } from './core/db.service.js';

@Controller('health')
export class HealthController {
  constructor(private readonly db: Db, private readonly cache: Cache) {}
  @Public() @Get()
  async health() {
    try { await this.db.$queryRaw`SELECT 1`; } catch { throw new ServiceUnavailableException('Không kết nối được database'); }
    return { ok: true, cache: this.cache.usingRedis ? 'redis' : 'memory' };
  }
}
