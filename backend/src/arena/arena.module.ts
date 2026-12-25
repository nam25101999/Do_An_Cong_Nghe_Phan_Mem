import { Module } from '@nestjs/common';
import { AuthModule } from '../auth/auth.module.js';
import { GameModule } from '../game/game.module.js';
import { ArenaController } from './arena.controller.js';
import { ArenaGateway } from './arena.gateway.js';
import { ArenaService } from './arena.service.js';

@Module({ imports: [AuthModule, GameModule], controllers: [ArenaController], providers: [ArenaService, ArenaGateway], exports: [ArenaGateway, ArenaService] })
export class ArenaModule {}
