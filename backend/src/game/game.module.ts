import { Module } from '@nestjs/common';
import { GameController } from './game.controller.js';
import { GameService } from './game.service.js';
import { ProgressService } from './progress.service.js';
import { QuestionService } from './question.service.js';

@Module({ controllers: [GameController], providers: [GameService, ProgressService, QuestionService], exports: [ProgressService, QuestionService] })
export class GameModule {}
