import { Injectable, Logger, type OnModuleDestroy } from '@nestjs/common';
import { Redis } from 'ioredis';
import { config } from './config.js';

// Bộ nhớ đệm ngắn hạn. Có Redis thì dùng Redis; không có hoặc Redis hỏng thì dùng bộ nhớ trong.
@Injectable()
export class Cache implements OnModuleDestroy {
  private readonly log = new Logger('Cache');
  private readonly local = new Map<string, { value: string; until: number }>();
  private readonly redis = config.REDIS_URL ? new Redis(config.REDIS_URL, { maxRetriesPerRequest: 1, enableOfflineQueue: false }) : null;
  private warned = false;

  constructor() {
    this.redis?.on('error', (e: Error) => { if (!this.warned) this.log.warn(`Không dùng được Redis, chuyển sang bộ nhớ trong: ${e.message}`); this.warned = true; });
    this.redis?.on('ready', () => { this.warned = false; });
  }
  get usingRedis() { return this.redis?.status === 'ready'; }

  async remember<T>(key: string, seconds: number, load: () => Promise<T>): Promise<T> {
    const hit = await this.read(key);
    if (hit) return JSON.parse(hit) as T;
    const value = await load();
    await this.write(key, JSON.stringify(value), seconds);
    return value;
  }
  private async read(key: string): Promise<string | null> {
    if (this.usingRedis) try { return await this.redis!.get(`ba:${key}`); } catch { /* đọc bộ nhớ trong */ }
    const hit = this.local.get(key);
    return hit && hit.until > Date.now() ? hit.value : null;
  }
  private async write(key: string, value: string, seconds: number) {
    if (this.usingRedis) try { await this.redis!.set(`ba:${key}`, value, 'EX', seconds); return; } catch { /* ghi bộ nhớ trong */ }
    if (this.local.size > 500) this.local.clear();
    this.local.set(key, { value, until: Date.now() + seconds * 1000 });
  }
  onModuleDestroy() { this.redis?.disconnect(); }
}
