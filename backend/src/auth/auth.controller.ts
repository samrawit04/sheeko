import { Body, Controller, Get, HttpCode, Post, UnauthorizedException, UseGuards } from '@nestjs/common';
import { CurrentUser, PasswordHasher, Public, TokenService } from '@nestjs/authentication';
import { Throttle, ThrottlerGuard } from '@nestjs/throttler';
import { z } from 'zod';
import { CaseworkersRepository } from './caseworkers.repository.js';
import type { StaffUser } from './caseworker.js';

const loginSchema = z.object({
  username: z.string().trim().min(2).max(100),
  password: z.string().min(1).max(200),
});

@Controller('api/auth')
export class AuthController {
  constructor(
    private readonly caseworkers: CaseworkersRepository,
    private readonly passwordHasher: PasswordHasher,
    private readonly tokens: TokenService,
  ) {}

  /** F17 caseworker sign-in. A wrong username and a wrong password get the same answer, in the same time. */
  @Public()
  @Post('login')
  @HttpCode(200)
  @UseGuards(ThrottlerGuard)
  @Throttle({ default: { limit: 10, ttl: 60_000 } })
  async login(@Body({ schema: loginSchema }) body: z.infer<typeof loginSchema>) {
    const found = await this.caseworkers.findCredentials(body.username);
    const valid = await this.passwordHasher.verify(body.password, found?.passwordHash);
    if (!valid || !found) throw new UnauthorizedException('Wrong username or password');
    const { accessToken, expiresIn } = await this.tokens.issue(found.user.id, { method: 'password' });
    return { accessToken, expiresIn, caseworker: found.user };
  }

  @Get('me')
  me(@CurrentUser() user: StaffUser) {
    return user;
  }
}
