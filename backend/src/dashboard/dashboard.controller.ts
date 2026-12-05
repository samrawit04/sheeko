import { Body, Controller, Get, HttpCode, Param, Patch, Post } from '@nestjs/common';
import { CurrentUser } from '@nestjs/authentication';
import { z } from 'zod';
import type { StaffUser } from '../auth/caseworker.js';
import { DashboardService } from './dashboard.service.js';
import { alertIdSchema, caseIdSchema, caseUpdateSchema, replySchema, type CaseUpdate } from './dashboard.schemas.js';

/** F17 caseworker dashboard. Every route needs a caseworker token (global login guard). */
@Controller('api/dashboard')
export class DashboardController {
  constructor(private readonly dashboard: DashboardService) {}

  @Get('cases')
  list(@CurrentUser() me: StaffUser) {
    return this.dashboard.listCases(me);
  }

  @Get('cases/:id')
  get(@CurrentUser() me: StaffUser, @Param('id', { schema: caseIdSchema }) id: string) {
    return this.dashboard.getCase(me, id);
  }

  @Post('cases/:id/reply')
  reply(@CurrentUser() me: StaffUser, @Param('id', { schema: caseIdSchema }) id: string, @Body({ schema: replySchema }) body: z.infer<typeof replySchema>) {
    return this.dashboard.reply(me, id, body.text);
  }

  @Patch('cases/:id')
  update(@CurrentUser() me: StaffUser, @Param('id', { schema: caseIdSchema }) id: string, @Body({ schema: caseUpdateSchema }) body: CaseUpdate) {
    return this.dashboard.update(me, id, body);
  }

  @Get('alerts')
  alerts(@CurrentUser() me: StaffUser) {
    return this.dashboard.listAlerts(me);
  }

  @Post('alerts/:id/ack')
  @HttpCode(200)
  ack(@CurrentUser() me: StaffUser, @Param('id', { schema: alertIdSchema }) id: string) {
    return this.dashboard.acknowledgeAlert(me, id);
  }
}
