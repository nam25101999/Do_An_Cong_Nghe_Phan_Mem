import { ConflictException, ForbiddenException, Injectable, UnauthorizedException } from '@nestjs/common';
import { createHash, randomBytes } from 'node:crypto';
import { Db } from '../core/db.service.js';
import type { User } from '../generated/prisma/client.js';
import { deletedUsername } from '../players/system-user.js';
import { Attempts } from './attempts.js';
import { hashPassword, verifyPassword } from './password.js';

export const COOKIE = 'ba_session', SESSION_MS = 30 * 86_400_000;
const TRIES = 10, TRY_WINDOW = 10 * 60_000, REGISTER_PER_MINUTE = 60;
const hashToken = (token: string) => createHash('sha256').update(token).digest('hex');
export function readCookie(header: string | undefined): string | undefined {
  return header?.split(';').map(s => s.trim()).find(s => s.startsWith(`${COOKIE}=`))?.slice(COOKIE.length + 1);
}
// App điện thoại gửi token qua Authorization. Đã có header này thì bỏ qua cookie, nên trang lạ không mượn được phiên của trình duyệt.
export const readBearer = (header: string | undefined) => (header?.startsWith('Bearer ') ? header.slice(7).trim() : undefined);
export const readToken = (headers: { authorization?: string; cookie?: string }) => readBearer(headers.authorization) ?? readCookie(headers.cookie);

@Injectable()
export class AuthService {
  // Email không tồn tại vẫn phải tốn thời gian băm như thật, để không dò được email nào đã đăng ký.
  private readonly decoy = hashPassword(randomBytes(16).toString('hex'));
  // Đấu trường gắn hàm vào đây để ngắt các kết nối thời gian thực đang mở bằng phiên cũ.
  onRevoked: (userId: string) => void = () => {};
  constructor(private readonly db: Db, private readonly attempts: Attempts) {}

  async register(input: { email: string; username: string; displayName: string; password: string }) {
    this.attempts.take('register', REGISTER_PER_MINUTE, 60_000);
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
    const key = `login:${email}`;
    this.attempts.take(key, TRIES, TRY_WINDOW);
    const user = await this.db.user.findUnique({ where: { email } });
    const ok = await verifyPassword(password, user?.passwordHash ?? await this.decoy);
    if (!user || !ok) throw new UnauthorizedException('Email hoặc mật khẩu không đúng');
    this.attempts.clear(key);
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
  // Quản trị viên cấp mật khẩu tạm khi người chơi quên; các thiết bị cũ bị đăng xuất.
  async resetPassword(userId: string) {
    const password = randomBytes(9).toString('base64url');
    await this.db.$transaction([
      this.db.user.update({ where: { id: userId }, data: { passwordHash: await hashPassword(password) } }),
      this.db.loginSession.deleteMany({ where: { userId } }),
    ]);
    this.onRevoked(userId);
    return password;
  }
  // Xóa thông tin cá nhân nhưng giữ lại bản ghi vô danh, để lịch sử đấu của đối thủ không bị hỏng.
  async deleteAccount(user: User, password: string) {
    if (user.role === 'ADMIN') throw new ForbiddenException('Tài khoản quản trị không tự xóa được, hãy nhờ quản trị viên khác bỏ quyền trước');
    const key = `password:${user.id}`, userId = user.id;
    this.attempts.take(key, TRIES, TRY_WINDOW);
    if (!await verifyPassword(password, user.passwordHash)) throw new ForbiddenException('Mật khẩu không đúng');
    this.attempts.clear(key);
    const username = deletedUsername(userId);
    await this.db.$transaction([
      this.db.user.update({ where: { id: userId }, data: { username, email: `${userId}@da-xoa.invalid`, displayName: 'Người chơi đã xóa', avatar: 'fox', frame: 'rank', passwordHash: '!', banned: true } }),
      this.db.loginSession.deleteMany({ where: { userId } }), this.db.ranking.deleteMany({ where: { userId } }), this.db.missionProgress.deleteMany({ where: { userId } }),
      this.db.friendship.deleteMany({ where: { OR: [{ userAId: userId }, { userBId: userId }] } }),
      this.db.questionReport.updateMany({ where: { userId }, data: { note: '' } }),
      this.db.tournamentEntry.deleteMany({ where: { userId, tournament: { status: 'OPEN' } } }),
    ]);
    this.onRevoked(userId);
  }
  async changePassword(user: User, current: string, next: string) {
    const key = `password:${user.id}`;
    this.attempts.take(key, TRIES, TRY_WINDOW);
    if (!await verifyPassword(current, user.passwordHash)) throw new ForbiddenException('Mật khẩu hiện tại không đúng');
    this.attempts.clear(key);
    await this.db.$transaction([
      this.db.user.update({ where: { id: user.id }, data: { passwordHash: await hashPassword(next) } }),
      this.db.loginSession.deleteMany({ where: { userId: user.id } }),
    ]);
    this.onRevoked(user.id);
  }
}
