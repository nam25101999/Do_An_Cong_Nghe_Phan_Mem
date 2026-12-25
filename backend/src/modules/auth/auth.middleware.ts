import type { Request, RequestHandler } from 'express';
import { HttpError } from '../../utils/http-error.js';
import type { AuthService, PublicUser } from './auth.service.js';

declare global {
  namespace Express {
    interface Request { user?: PublicUser }
  }
}

export const COOKIE = 'sid';

export const readToken = (req: Request): string | null =>
  /(?:^|;\s*)sid=([\w-]+)/.exec(req.headers.cookie ?? '')?.[1] ?? null;

export const requireUser = (service: AuthService): RequestHandler => async (req, _res, next) => {
  const token = readToken(req);
  const user = token && await service.getUser(token);
  if (!user) throw new HttpError(401, 'Bạn cần đăng nhập');
  req.user = user;
  next();
};

// Dùng trong các route đã đi qua requireUser.
export function userId(req: Request): string {
  if (!req.user) throw new HttpError(401, 'Bạn cần đăng nhập');
  return req.user.id;
}
