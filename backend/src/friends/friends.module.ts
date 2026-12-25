import { Module } from '@nestjs/common';
import { ArenaModule } from '../arena/arena.module.js';
import { AuthModule } from '../auth/auth.module.js';
import { FriendsController } from './friends.controller.js';
import { FriendsService } from './friends.service.js';

@Module({ imports: [ArenaModule, AuthModule], controllers: [FriendsController], providers: [FriendsService], exports: [FriendsService] })
export class FriendsModule {}
