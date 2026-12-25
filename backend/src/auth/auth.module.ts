import { Module } from '@nestjs/common';
import { Attempts } from './attempts.js';
import { AuthController } from './auth.controller.js';
import { AuthService } from './auth.service.js';

@Module({ controllers: [AuthController], providers: [AuthService, Attempts], exports: [AuthService, Attempts] })
export class AuthModule {}
