import { Global, Module } from '@nestjs/common';
import { APP_FILTER, APP_INTERCEPTOR } from '@nestjs/core';
import { ArenaModule } from '../arena/arena.module.js';
import { AuditService } from './audit.service.js';
import { ErrorFilter, Monitor, TimingInterceptor } from './monitor.js';
import { SystemController } from './system.controller.js';

@Global()
@Module({ imports: [ArenaModule], controllers: [SystemController], providers: [Monitor, AuditService, { provide: APP_FILTER, useClass: ErrorFilter }, { provide: APP_INTERCEPTOR, useClass: TimingInterceptor }], exports: [AuditService] })
export class SystemModule {}
