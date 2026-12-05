import { Module } from '@nestjs/common';
import { AlertsController } from './alerts.controller.js';
import { AlertsService } from './alerts.service.js';
import { SmsService } from './sms.service.js';

/** Person 4: silent alert (F6) and emergency PIN (F16). */
@Module({
  controllers: [AlertsController],
  providers: [AlertsService, SmsService],
})
export class AlertsModule {}
