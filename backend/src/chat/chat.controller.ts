import { Body, Controller, Get, Headers, HttpCode, NotFoundException, Patch, Post, UseGuards } from '@nestjs/common';
import { Public } from '@nestjs/authentication';
import { Throttle, ThrottlerGuard } from '@nestjs/throttler';
import { ChatService } from './chat.service.js';
import {
  caseCodeSchema, chatMessageSchema, consentSchema, startChatSchema,
  type ChatMessageInput, type ConsentInput, type StartChatInput,
} from './chat.schemas.js';

/** A malformed code gets the same answer as an unknown one. */
function code(raw: string | undefined): string {
  const parsed = caseCodeSchema.safeParse(raw);
  if (!parsed.success) throw new NotFoundException('Case not found');
  return parsed.data;
}

/**
 * Person 3, F10: the survivor's side of the counsellor chat. She has no account, so every route is @Public();
 * her case code (the only key to her case) travels in the X-Case-Code header, never in the URL.
 * Message text is never logged.
 */
@Public()
@UseGuards(ThrottlerGuard)
@Controller('api')
export class ChatController {
  constructor(private readonly chat: ChatService) {}

  /** Counsellors she can choose from. */
  @Get('counsellors')
  @Throttle({ default: { limit: 60, ttl: 60_000 } })
  counsellors() {
    return this.chat.listCounsellors();
  }

  /** Start a chat → { code, status, counselor, messages }. Show her the code: it's the only way back in. */
  @Post('chat')
  @Throttle({ default: { limit: 5, ttl: 60_000 } })
  start(@Body({ schema: startChatSchema }) body: StartChatInput) {
    return this.chat.start(body);
  }

  /** Her chat (status, counsellor, messages). Polled every few seconds by the app. */
  @Get('chat')
  @Throttle({ default: { limit: 60, ttl: 60_000 } })
  view(@Headers('x-case-code') raw: string | undefined) {
    return this.chat.view(code(raw));
  }

  @Post('chat/messages')
  @Throttle({ default: { limit: 20, ttl: 60_000 } })
  send(@Headers('x-case-code') raw: string | undefined, @Body({ schema: chatMessageSchema }) body: ChatMessageInput) {
    return this.chat.send(code(raw), body.text);
  }

  @Patch('chat/consent')
  @HttpCode(200)
  @Throttle({ default: { limit: 20, ttl: 60_000 } })
  consent(@Headers('x-case-code') raw: string | undefined, @Body({ schema: consentSchema }) body: ConsentInput) {
    return this.chat.setConsent(code(raw), body.consent);
  }
}
