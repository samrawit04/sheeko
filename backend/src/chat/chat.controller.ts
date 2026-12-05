import { BadRequestException, Body, Controller, Get, Headers, Patch, Post, Query, UseGuards } from '@nestjs/common';
import { Throttle, ThrottlerGuard } from '@nestjs/throttler';
import { ChatService } from './chat.service.js';
import {
  chatCaseCodeSchema, chatConsentSchema, chatMessageSchema, counsellorsQuerySchema,
  startChatSchema, type StartChatInput, type ChatConsentInput, type ChatMessageInput, type CounsellorsQuery,
} from './chat.schemas.js';

function caseCode(raw: string | undefined): string {
  const parsed = chatCaseCodeSchema.safeParse(raw);
  if (!parsed.success) throw new BadRequestException('Invalid or missing case code');
  return parsed.data;
}

@Controller('chat')
@UseGuards(ThrottlerGuard)
export class ChatController {
  constructor(private readonly chat: ChatService) {}

  @Post('sessions')
  @Throttle({ default: { limit: 5, ttl: 60_000 } })
  start(@Body() body: StartChatInput) {
    return this.chat.startSession(body.counsellorId);
  }

  @Get('session')
  @Throttle({ default: { limit: 60, ttl: 60_000 } })
  session(@Headers('x-case-code') code: string | undefined) {
    return this.chat.getSession(caseCode(code));
  }

  @Get()
  @Throttle({ default: { limit: 60, ttl: 60_000 } })
  list(@Headers('x-case-code') code: string | undefined) {
    return this.chat.listMessages(caseCode(code));
  }

  @Post()
  @Throttle({ default: { limit: 20, ttl: 60_000 } })
  send(@Headers('x-case-code') code: string | undefined, @Body() body: ChatMessageInput) {
    return this.chat.sendMessage(caseCode(code), body.text);
  }

  @Patch('consent')
  @Throttle({ default: { limit: 20, ttl: 60_000 } })
  consent(@Headers('x-case-code') code: string | undefined, @Body() body: ChatConsentInput) {
    return this.chat.setSummaryConsent(caseCode(code), body.consent);
  }
}

@Controller('counsellors')
export class CounsellorsController {
  constructor(private readonly chat: ChatService) {}

  @Get()
  list(@Query() query: CounsellorsQuery) {
    return this.chat.listCounsellors(query.type);
  }
}

