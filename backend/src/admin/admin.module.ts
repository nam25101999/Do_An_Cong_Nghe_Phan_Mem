import { Module } from '@nestjs/common';
import { ArenaModule } from '../arena/arena.module.js';
import { AuthModule } from '../auth/auth.module.js';
import { GameModule } from '../game/game.module.js';
import { ReportsController } from '../reports/reports.controller.js';
import { AdminController } from './admin.controller.js';

@Module({ imports: [ArenaModule, AuthModule, GameModule], controllers: [AdminController, ReportsController] })
export class AdminModule {}
