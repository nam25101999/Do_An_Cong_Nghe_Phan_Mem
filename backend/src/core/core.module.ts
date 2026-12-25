import { Global, Module } from '@nestjs/common';
import { Cache } from './cache.service.js';
import { Db } from './db.service.js';

@Global()
@Module({ providers: [Db, Cache], exports: [Db, Cache] })
export class CoreModule {}
