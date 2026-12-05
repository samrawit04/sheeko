import { Module } from '@nestjs/common';
import { AuthenticationModule } from '@nestjs/authentication';
import { AuthController } from './auth.controller.js';
import { CaseworkersRepository } from './caseworkers.repository.js';
import { JwtAuth } from './jwt-auth.provider.js';

/**
 * Caseworker sign-in (Person 4).
 * NOTE FOR THE TEAM: this adds a GLOBAL login guard. Every route needs a caseworker token
 * unless marked @Public(). Survivor routes (reports, chat, AI, services, alerts) must use @Public().
 */
@Module({
  imports: [
    AuthenticationModule.forRoot({
      accessToken: { key: process.env.JWT_SECRET!, ttl: '8h' }, // one work shift
      refreshToken: false,
    }),
  ],
  controllers: [AuthController],
  providers: [CaseworkersRepository, JwtAuth],
})
export class AuthModule {}
