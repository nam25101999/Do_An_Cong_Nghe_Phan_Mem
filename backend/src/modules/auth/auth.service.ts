import { createHash, randomBytes } from 'node:crypto';
import type { Db } from '../../lib/prisma.js';
import { HttpError } from '../../utils/http-error.js';
import { hashPassword, verifyPassword } from '../../utils/password.js';
import type { LoginInput, RegisterInput } from './auth.schema.js';

export interface PublicUser { id: string; email: string; name: string }

export const SESSION_MS = 30 * 24 * 60 * 60 * 1000;
const publicFields = { id: true, email: true, name: true } as const;
// Cơ sở dữ liệu chỉ giữ bản băm, lộ dữ liệu cũng không dùng lại được phiên.
const hashToken = (token: string) => createHash('sha256').update(token).digest('hex');
const isDuplicate = (err: unknown) => (err as { code?: string } | null)?.code === 'P2002';

export function createAuthService(db: Db) {
  // Email không tồn tại vẫn băm một lần, để thời gian phản hồi không tiết lộ email nào đã đăng ký.
  const dummyHash = hashPassword(randomBytes(16).toString('hex'));

  async function startSession(user: PublicUser) {
    const token = randomBytes(32).toString('base64url');
    await db.session.deleteMany({ where: { userId: user.id, expiresAt: { lte: new Date() } } });
    await db.session.create({ data: { tokenHash: hashToken(token), userId: user.id, expiresAt: new Date(Date.now() + SESSION_MS) } });
    return { token, user };
  }

  return {
    async register({ email, name, password }: RegisterInput) {
      const passwordHash = await hashPassword(password);
      const user = await db.user.create({ data: { email, name, passwordHash }, select: publicFields }).catch((err: unknown) => {
        throw isDuplicate(err) ? new HttpError(409, 'Email này đã được đăng ký') : err;
      });
      return startSession(user);
    },
    async login({ email, password }: LoginInput) {
      const user = await db.user.findUnique({ where: { email } });
      const ok = await verifyPassword(password, user?.passwordHash ?? await dummyHash);
      if (!user || !ok) throw new HttpError(401, 'Email hoặc mật khẩu không đúng');
      return startSession({ id: user.id, email: user.email, name: user.name });
    },
    async logout(token: string) {
      await db.session.deleteMany({ where: { tokenHash: hashToken(token) } });
    },
    async getUser(token: string): Promise<PublicUser | null> {
      const session = await db.session.findUnique({
        where: { tokenHash: hashToken(token), expiresAt: { gt: new Date() } },
        select: { user: { select: publicFields } },
      });
      return session?.user ?? null;
    },
  };
}
export type AuthService = ReturnType<typeof createAuthService>;
