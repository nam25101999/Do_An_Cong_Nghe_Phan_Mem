import { Body, Controller, Delete, Get, HttpCode, Param, Post } from '@nestjs/common';
import { z } from 'zod';
import { Me } from '../auth/auth.guard.js';
import { Zod } from '../core/zod.pipe.js';
import type { User } from '../generated/prisma/client.js';
import { FriendsService } from './friends.service.js';

const name = z.string().trim().transform(s => s.replace(/^@/, '')).pipe(z.string().min(1, 'Bạn chưa nhập tên đăng nhập').max(20, 'Tên đăng nhập tối đa 20 ký tự'));
const addBody = z.object({ username: name });
const Username = () => Param('username', new Zod(name));

@Controller('friends')
export class FriendsController {
  constructor(private readonly friends: FriendsService) {}
  @Get() list(@Me() me: User) { return this.friends.list(me); }
  @Get('activity') activity(@Me() me: User) { return this.friends.activity(me); }
  @Post() @HttpCode(200) add(@Me() me: User, @Body(new Zod(addBody)) { username }: z.output<typeof addBody>) { return this.friends.add(me, username); }
  @Post(':username/accept') @HttpCode(200) accept(@Me() me: User, @Username() username: string) { return this.friends.accept(me, username); }
  @Delete(':username') remove(@Me() me: User, @Username() username: string) { return this.friends.remove(me, username); }
}
