import { Module } from '@nestjs/common';
import { ArenaModule } from '../arena/arena.module.js';
import { AdminController } from './admin.controller.js';

@Module({ imports: [ArenaModule], controllers: [AdminController] })
export class AdminModule {}
