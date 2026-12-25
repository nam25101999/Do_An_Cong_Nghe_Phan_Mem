import { Catch, HttpException, Injectable, Logger, type ArgumentsHost, type CallHandler, type ExecutionContext, type NestInterceptor } from '@nestjs/common';
import { BaseExceptionFilter, HttpAdapterHost } from '@nestjs/core';
import type { Request } from 'express';
import { tap } from 'rxjs';
import { Db } from '../core/db.service.js';

export const SLOW_MS = 500, KEEP_DAYS = 14;

// Số liệu vận hành của tiến trình hiện tại, đặt lại khi khởi động lại.
@Injectable()
export class Monitor {
  readonly startedAt = Date.now();
  requests = 0; errors = 0; slow = 0;
  private readonly times: number[] = [];
  readonly slowest = new Map<string, { count: number; maxMs: number }>();
  record(route: string, ms: number) {
    this.requests++;
    this.times.push(ms); if (this.times.length > 500) this.times.shift();
    if (ms < SLOW_MS) return;
    this.slow++;
    const s = this.slowest.get(route) ?? { count: 0, maxMs: 0 };
    this.slowest.set(route, { count: s.count + 1, maxMs: Math.max(s.maxMs, Math.round(ms)) });
  }
  percentile(p: number) { const s = [...this.times].sort((a, b) => a - b); return s.length ? Math.round(s[Math.min(s.length - 1, Math.floor(s.length * p))]!) : 0; }
}

@Injectable()
export class TimingInterceptor implements NestInterceptor {
  constructor(private readonly monitor: Monitor) {}
  intercept(ctx: ExecutionContext, next: CallHandler) {
    if (ctx.getType() !== 'http') return next.handle();
    const start = performance.now(), req = ctx.switchToHttp().getRequest<Request>(), done = () => this.monitor.record(`${req.method} ${(req.route as { path?: string } | undefined)?.path ?? 'không rõ'}`, performance.now() - start);
    return next.handle().pipe(tap({ complete: done, error: done }));
  }
}

// Lỗi ngoài dự kiến được ghi lại cho quản trị viên; người dùng chỉ thấy câu báo chung. Không ghi nội dung yêu cầu vì có thể chứa mật khẩu.
@Catch()
export class ErrorFilter extends BaseExceptionFilter {
  private readonly log = new Logger('Error');
  constructor(host: HttpAdapterHost, private readonly db: Db, private readonly monitor: Monitor) { super(host.httpAdapter); }
  override catch(error: unknown, host: ArgumentsHost) {
    // Lỗi của tầng đọc dữ liệu (JSON hỏng, quá lớn) có mã 4xx: là lỗi của bên gửi, không phải của máy chủ.
    const status = error instanceof HttpException ? error.getStatus() : (error as { status?: number })?.status ?? 500;
    if (status >= 500) {
      const req = host.switchToHttp().getRequest<Request>(), e = error instanceof Error ? error : new Error(String(error));
      this.monitor.errors++;
      this.db.errorLog.create({ data: { source: `${req.method} ${(req.route as { path?: string } | undefined)?.path ?? req.path}`.slice(0, 120), message: e.message.slice(0, 500), stack: (e.stack ?? '').slice(0, 2000) } }).catch(() => this.log.error('Không ghi được nhật ký lỗi'));
    }
    super.catch(error, host);
  }
}
