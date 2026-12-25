import { Module } from '@nestjs/common';
import { FriendsModule } from '../friends/friends.module.js';
import { GameModule } from '../game/game.module.js';
import { InsightsController } from './insights.controller.js';
import { MissionsController } from './missions.controller.js';
import { PlayersController } from './players.controller.js';

@Module({ imports: [GameModule, FriendsModule], controllers: [PlayersController, MissionsController, InsightsController] })
export class PlayersModule {}
