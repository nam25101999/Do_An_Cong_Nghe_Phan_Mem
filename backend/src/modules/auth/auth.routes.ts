import { Router, type CookieOptions, type Response } from 'express';
import { rateLimit } from 'express-rate-limit';
import { isProduction } from '../../config/env.js';
import { validate } from '../../middleware/validate.js';
import { COOKIE, readToken } from './auth.middleware.js';
import { loginSchema, registerSchema } from './auth.schema.js';
import { SESSION_MS, type AuthService, type PublicUser } from './auth.service.js';

const cookieOptions: CookieOptions = { httpOnly: true, sameSite: 'lax', secure: isProduction, path: '/' };

export function authRoutes(service: AuthService, { authLimit }: { authLimit: number }) {
  const router = Router();
  const limiter = rateLimit({
    windowMs: 15 * 60 * 1000, limit: authLimit, standardHeaders: 'draft-8', legacyHeaders: false,
    message: { error: 'Bạn thử quá nhiều lần, vui lòng đợi 15 phút' },
  });
  const respond = (res: Response, status: number, { token, user }: { token: string; user: PublicUser }) =>
    res.status(status).cookie(COOKIE, token, { ...cookieOptions, maxAge: SESSION_MS }).json({ user });

  router.post('/register', limiter, validate(registerSchema), async (req, res) => { respond(res, 201, await service.register(req.body)); });
  router.post('/login', limiter, validate(loginSchema), async (req, res) => { respond(res, 200, await service.login(req.body)); });
  router.post('/logout', async (req, res) => {
    const token = readToken(req);
    if (token) await service.logout(token);
    res.clearCookie(COOKIE, cookieOptions).status(204).end();
  });
  // Khách chưa đăng nhập là trạng thái bình thường, không phải lỗi.
  router.get('/me', async (req, res) => {
    const token = readToken(req);
    res.json({ user: token ? await service.getUser(token) : null });
  });
  return router;
}
