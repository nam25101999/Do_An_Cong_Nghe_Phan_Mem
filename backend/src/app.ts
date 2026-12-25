import { existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import express from 'express';
import helmet from 'helmet';
import { env } from './config/env.js';
import type { Db } from './lib/prisma.js';
import { errorHandler, notFound } from './middleware/error-handler.js';
import { requireUser } from './modules/auth/auth.middleware.js';
import { authRoutes } from './modules/auth/auth.routes.js';
import { createAuthService } from './modules/auth/auth.service.js';
import { designsRoutes } from './modules/designs/designs.routes.js';
import { createDesignsService } from './modules/designs/designs.service.js';

// Nhận db từ ngoài để test dùng được cơ sở dữ liệu riêng.
export function createApp(db: Db, { authLimit = 30 } = {}) {
  const auth = createAuthService(db);

  const app = express();
  app.set('trust proxy', env.TRUST_PROXY);
  // Mẫu 3D (.glb) giải nén ảnh bề mặt qua địa chỉ blob: ngay trong trình duyệt.
  app.use(helmet({ contentSecurityPolicy: { directives: { 'img-src': ["'self'", 'data:', 'blob:'], 'connect-src': ["'self'", 'blob:'] } } }));

  const api = express.Router();
  api.use((_req, res, next) => { res.set('Cache-Control', 'no-store'); next(); });
  api.use(express.json({ limit: '2mb' }));
  api.get('/health', (_req, res) => { res.json({ ok: true }); });
  api.use('/auth', authRoutes(auth, { authLimit }));
  api.use('/designs', requireUser(auth), designsRoutes(createDesignsService(db)));
  api.use(notFound);
  app.use('/api', api);

  // Khi chạy thật, backend phục vụ luôn bản frontend đã build.
  const frontend = fileURLToPath(new URL('../../frontend/dist', import.meta.url));
  if (existsSync(frontend)) app.use(express.static(frontend));
  app.use(notFound);
  app.use(errorHandler);
  return app;
}
