import { ConflictException, ForbiddenException, Injectable, UnauthorizedException } from '@nestjs/common';
import { createHash, randomBytes } from 'node:crypto';
import { Db } from '../core/db.service.js';
import type { User } from '../generated/prisma/client.js';
import { hashPassword, verifyPassword } from './password.js';

export const COOKIE = 'ba_session', SESSION_MS = 30 * 86_400_000;
const hashToken = (token: string) => createHash('sha256').update(token).digest('hex');
export function readCookie(header: string | undefined): string | undefined {
  return header?.split(';').map(s => s.trim()).find(s => s.startsWith(`${COOKIE}=`))?.slice(COOKIE.length + 1);
}

@Injectable()
export class AuthService {
  // Email không tồn tại vẫn phải tốn thời gian băm như thật, để không dò được email nào đã đăng ký.
  private readonly decoy = hashPassword(randomBytes(16).toString('hex'));
  constructor(private readonly db: Db) {}

  async register(input: { email: string; username: string; displayName: string; password: string }) {
    const taken = await this.db.user.findFirst({ where: { OR: [{ email: input.email }, { username: input.username }] } });
    if (taken) throw new ConflictException(taken.email === input.email ? 'Email này đã được đăng ký' : 'Tên đăng nhập này đã có người dùng');
    const { password, ...data } = input;
    try {
      return await this.db.user.create({ data: { ...data, passwordHash: await hashPassword(password) } });
    } catch (e) {
      if ((e as { code?: string }).code === 'P2002') throw new ConflictException('Email hoặc tên đăng nhập đã có người dùng');
      throw e;
    }
  }
  async login(email: string, password: string) {
    const user = await this.db.user.findUnique({ where: { email } });
    const ok = await verifyPassword(password, user?.passwordHash ?? await this.decoy);
    if (!user || !ok) throw new UnauthorizedException('Email hoặc mật khẩu không đúng');
    if (user.banned) throw new ForbiddenException('Tài khoản này đang bị khóa');
    return user;
  }
  async openSession(userId: string) {
    const token = randomBytes(32).toString('base64url');
    await this.db.loginSession.deleteMany({ where: { userId, expiresAt: { lt: new Date() } } });
    await this.db.loginSession.create({ data: { tokenHash: hashToken(token), userId, expiresAt: new Date(Date.now() + SESSION_MS) } });
    return token;
  }
  async closeSession(token: string | undefined) {
    if (token) await this.db.loginSession.deleteMany({ where: { tokenHash: hashToken(token) } });
  }
  async userFrom(token: string | undefined): Promise<User | null> {
    if (!token) return null;
    const session = await this.db.loginSession.findUnique({ where: { tokenHash: hashToken(token) }, include: { user: true } });
    return session && session.expiresAt > new Date() && !session.user.banned ? session.user : null;
  }
  async changePassword(user: User, current: string, next: string) {
    if (!await verifyPassword(current, user.passwordHash)) throw new ForbiddenException('Mật khẩu hiện tại không đúng');
    await this.db.$transaction([
      this.db.user.update({ where: { id: user.id }, data: { passwordHash: await hashPassword(next) } }),
      this.db.loginSession.deleteMany({ where: { userId: user.id } }),
    ]);
  }
}
