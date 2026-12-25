import { Module } from '@nestjs/common';
import { ArenaModule } from './arena/arena.module.js';
import { GameModule } from './game/game.module.js';
import { SeasonController } from './seasons/season.controller.js';
import { SeasonService } from './seasons/season.service.js';
import { TournamentController } from './tournaments/tournament.controller.js';
import { TournamentService } from './tournaments/tournament.service.js';

@Module({ imports: [ArenaModule, GameModule], controllers: [TournamentController, SeasonController], providers: [TournamentService, SeasonService] })
export class CompetitionModule {}
