import type { INestApplication } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import type { NestExpressApplication } from '@nestjs/platform-express';
import { IoAdapter } from '@nestjs/platform-socket.io';
import helmet from 'helmet';
import type { ServerOptions } from 'socket.io';
import { AppModule } from './app.module.js';
import { readBearer } from './auth/auth.service.js';
import { config } from './core/config.js';

class ArenaIoAdapter extends IoAdapter {
  constructor(app: INestApplication) { super(app); }
  override createIOServer(port: number, options?: ServerOptions) {
    return super.createIOServer(port, {
      ...options, path: '/api/socket', addTrailingSlash: false, cors: { origin: config.WEB_ORIGIN, credentials: true }, maxHttpBufferSize: 10_000, pingInterval: 10_000, pingTimeout: 8_000,
      // CORS không chặn WebSocket, nên phải tự kiểm tra nguồn để trang lạ không mượn được phiên đăng nhập.
      allowRequest: (req: { headers: { origin?: string; authorization?: string } }, done: (err: string | null, ok: boolean) => void) => done(null, readBearer(req.headers.authorization) !== undefined || !req.headers.origin || config.WEB_ORIGIN.includes(req.headers.origin)),
    } as ServerOptions);
  }
}
export async function createApp() {
  const app = await NestFactory.create<NestExpressApplication>(AppModule, { logger: config.NODE_ENV === 'test' ? ['error'] : ['error', 'warn', 'log'] });
  app.setGlobalPrefix('api');
  app.set('trust proxy', config.TRUST_PROXY);
  app.use(helmet());
  app.use((_req: unknown, res: { setHeader(k: string, v: string): void }, next: () => void) => { res.setHeader('Cache-Control', 'no-store'); next(); });
  app.useBodyParser('json', { limit: '50kb' });
  app.useWebSocketAdapter(new ArenaIoAdapter(app));
  app.enableShutdownHooks();
  return app;
}
