import { Module } from '@nestjs/common';
import { GameModule } from '../game/game.module.js';
import { MissionsController } from './missions.controller.js';
import { PlayersController } from './players.controller.js';

@Module({ imports: [GameModule], controllers: [PlayersController, MissionsController] })
export class PlayersModule {}
