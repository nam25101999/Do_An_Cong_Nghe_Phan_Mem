import { Module } from '@nestjs/common';
import { APP_GUARD } from '@nestjs/core';
import { ThrottlerGuard, ThrottlerModule } from '@nestjs/throttler';
import { AdminModule } from './admin/admin.module.js';
import { ArenaModule } from './arena/arena.module.js';
import { AuthGuard } from './auth/auth.guard.js';
import { AuthModule } from './auth/auth.module.js';
import { CompetitionModule } from './competition.module.js';
import { CoreModule } from './core/core.module.js';
import { FriendsModule } from './friends/friends.module.js';
import { GameModule } from './game/game.module.js';
import { HealthController } from './health.controller.js';
import { PlayersModule } from './players/players.module.js';
import { SystemModule } from './system/system.module.js';

@Module({
  imports: [
    ThrottlerModule.forRoot({ throttlers: [{ limit: 600, ttl: 60_000 }], errorMessage: 'Bạn thao tác quá nhanh, chờ một phút rồi thử lại nhé' }),
    CoreModule, AuthModule, GameModule, ArenaModule, FriendsModule, PlayersModule, AdminModule, CompetitionModule, SystemModule,
  ],
  controllers: [HealthController],
  providers: [{ provide: APP_GUARD, useClass: ThrottlerGuard }, { provide: APP_GUARD, useClass: AuthGuard }],
})
export class AppModule {}
