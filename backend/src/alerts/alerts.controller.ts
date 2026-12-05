import { Body, Controller, Headers, HttpCode, Post, UseGuards } from '@nestjs/common';
import { Public } from '@nestjs/authentication';
import { Throttle, ThrottlerGuard } from '@nestjs/throttler';
import { AlertsService } from './alerts.service.js';
import { alertSchema, caseCodeHeaderSchema, type AlertInput } from './alerts.schemas.js';

/** Survivor side: no account, so @Public(). The case code (optional) comes in the X-Case-Code header, never the URL. */
@Public()
@Controller('api/alerts')
export class AlertsController {
  constructor(private readonly alerts: AlertsService) {}

  @Post()
  @HttpCode(200)
  @UseGuards(ThrottlerGuard)
  @Throttle({ default: { limit: 5, ttl: 60_000 } })
  raise(@Body({ schema: alertSchema }) body: AlertInput, @Headers('x-case-code') rawCode: string | undefined) {
    // A malformed code counts as no code: the alert must still go through.
    const code = caseCodeHeaderSchema.safeParse(rawCode);
    return this.alerts.raise(body, code.success ? code.data : undefined);
  }
}
