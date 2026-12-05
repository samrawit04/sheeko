import { Module } from '@nestjs/common';
import { ChatController } from './chat.controller.js';
import { ChatService } from './chat.service.js';

/** Person 3: survivor ↔ counsellor chat (F10). The counsellor's side is the dashboard reply (Person 4). */
@Module({
  controllers: [ChatController],
  providers: [ChatService],
})
export class ChatModule {}
