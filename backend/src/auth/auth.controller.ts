import { Body, Controller, Get, HttpCode, Post, Req, Res } from '@nestjs/common';
import { Throttle } from '@nestjs/throttler';
import type { Request, Response } from 'express';
import { z } from 'zod';
import { config } from '../core/config.js';
import { Zod } from '../core/zod.pipe.js';
import type { User } from '../generated/prisma/client.js';
import { publicMe } from '../players/player.view.js';
import { Me, Public } from './auth.guard.js';
import { AuthService, COOKIE, readToken, SESSION_MS } from './auth.service.js';

const password = z.string().min(8, 'Mật khẩu cần ít nhất 8 ký tự').max(128, 'Mật khẩu quá dài');
const email = z.string().trim().toLowerCase().pipe(z.email('Email không hợp lệ').max(254));
export const displayName = z.string().trim().min(2, 'Tên hiển thị cần ít nhất 2 ký tự').max(40, 'Tên hiển thị quá dài');
const registerBody = z.object({
  email, password, displayName,
  username: z.string().trim().toLowerCase().regex(/^[a-z0-9_]{3,20}$/, 'Tên đăng nhập gồm 3 đến 20 chữ thường, số hoặc dấu gạch dưới'),
});
const loginBody = z.object({ email, password: z.string().min(1, 'Bạn chưa nhập mật khẩu').max(128) });
const passwordBody = z.object({ current: z.string().min(1, 'Bạn chưa nhập mật khẩu hiện tại').max(128), next: password });
const deleteBody = z.object({ password: z.string().min(1, 'Bạn chưa nhập mật khẩu').max(128) });
const LIMIT = { default: { limit: config.NODE_ENV === 'test' ? 1000 : 10, ttl: 60_000 } };

@Controller('auth')
export class AuthController {
  constructor(private readonly auth: AuthService) {}

  @Public() @Throttle(LIMIT) @Post('register')
  async register(@Body(new Zod(registerBody)) body: z.output<typeof registerBody>, @Req() req: Request, @Res({ passthrough: true }) res: Response) {
    return this.signIn(await this.auth.register(body), req, res);
  }
  @Public() @Throttle(LIMIT) @Post('login') @HttpCode(200)
  async login(@Body(new Zod(loginBody)) body: z.output<typeof loginBody>, @Req() req: Request, @Res({ passthrough: true }) res: Response) {
    return this.signIn(await this.auth.login(body.email, body.password), req, res);
  }
  @Public() @Post('logout') @HttpCode(200)
  async logout(@Req() req: Request, @Res({ passthrough: true }) res: Response) {
    await this.auth.closeSession(readToken(req.headers));
    res.clearCookie(COOKIE, { path: '/' });
    return { ok: true };
  }
  @Public() @Get('me')
  me(@Me() user: User | null) { return { user: user && publicMe(user) }; }

  @Throttle(LIMIT) @Post('password') @HttpCode(200)
  async changePassword(@Me() user: User, @Body(new Zod(passwordBody)) body: z.output<typeof passwordBody>, @Req() req: Request, @Res({ passthrough: true }) res: Response) {
    await this.auth.changePassword(user, body.current, body.next);
    return this.signIn(user, req, res); // các thiết bị khác bị đăng xuất
  }
  @Throttle(LIMIT) @Post('delete') @HttpCode(200)
  async deleteAccount(@Me() user: User, @Body(new Zod(deleteBody)) { password }: z.output<typeof deleteBody>, @Res({ passthrough: true }) res: Response) {
    await this.auth.deleteAccount(user, password);
    res.clearCookie(COOKIE, { path: '/' });
    return { ok: true };
  }
  private async signIn(user: User, req: Request, res: Response) {
    const token = await this.auth.openSession(user.id);
    // Chỉ app mới nhận token; web luôn dùng cookie httpOnly để mã chạy trong trang không đọc được phiên.
    if (req.headers['x-client'] === 'mobile') return { user: publicMe(user), token };
    res.cookie(COOKIE, token, { httpOnly: true, sameSite: 'lax', secure: config.WEB_ORIGIN[0]!.startsWith('https:'), path: '/', maxAge: SESSION_MS });
    return { user: publicMe(user) };
  }
}
