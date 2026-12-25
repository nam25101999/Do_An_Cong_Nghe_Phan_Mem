import { Module } from '@nestjs/common';
import { GameModule } from '../game/game.module.js';
import { InsightsController } from './insights.controller.js';
import { MissionsController } from './missions.controller.js';
import { PlayersController } from './players.controller.js';

@Module({ imports: [GameModule], controllers: [PlayersController, MissionsController, InsightsController] })
export class PlayersModule {}
