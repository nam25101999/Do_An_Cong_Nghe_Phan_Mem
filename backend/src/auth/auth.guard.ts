import { createParamDecorator, ForbiddenException, Injectable, SetMetadata, UnauthorizedException, type CanActivate, type ExecutionContext } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import type { Request } from 'express';
import { config } from '../core/config.js';
import type { User } from '../generated/prisma/client.js';
import { AuthService, readBearer, readToken } from './auth.service.js';

export const Public = () => SetMetadata('public', true);
export const AdminOnly = () => SetMetadata('admin', true);
export const Me = createParamDecorator((_: unknown, ctx: ExecutionContext) => ctx.switchToHttp().getRequest<Request & { user: User }>().user);

// Mặc định mọi đường dẫn đều cần đăng nhập; chỗ nào công khai phải ghi rõ @Public().
@Injectable()
export class AuthGuard implements CanActivate {
  constructor(private readonly auth: AuthService, private readonly reflector: Reflector) {}
  async canActivate(ctx: ExecutionContext) {
    if (ctx.getType() !== 'http') return true;
    const req = ctx.switchToHttp().getRequest<Request & { user: User | null }>();
    const origin = req.headers.origin;
    if (!['GET', 'HEAD'].includes(req.method) && origin && readBearer(req.headers.authorization) === undefined && !config.WEB_ORIGIN.includes(origin)) throw new ForbiddenException('Yêu cầu đến từ trang web lạ');
    const has = (key: string) => this.reflector.getAllAndOverride<boolean>(key, [ctx.getHandler(), ctx.getClass()]);
    req.user = await this.auth.userFrom(readToken(req.headers));
    if (has('public')) return true;
    if (!req.user) throw new UnauthorizedException('Bạn cần đăng nhập');
    if (has('admin') && req.user.role !== 'ADMIN') throw new ForbiddenException('Chỉ quản trị viên mới dùng được chức năng này');
    return true;
  }
}
