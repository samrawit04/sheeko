import { Module } from '@nestjs/common';
import { ChatController, CounsellorsController } from './chat.controller.js';
import { ChatService } from './chat.service.js';
import { DatabaseService } from '../database/database.service.js';

@Module({
  controllers: [ChatController, CounsellorsController],
  providers: [ChatService, DatabaseService],
})
export class ChatModule {}
