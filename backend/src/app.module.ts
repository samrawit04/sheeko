import { Module } from '@nestjs/common';
import { createObserveModule } from '@nestjs/observe';
import { ThrottlerModule } from '@nestjs/throttler';
import { AppController } from './app.controller.js';
import { AppService } from './app.service.js';
import { DatabaseModule } from './database/database.module.js';
import { AuthModule } from './auth/auth.module.js';
import { DashboardModule } from './dashboard/dashboard.module.js';
import { AlertsModule } from './alerts/alerts.module.js';
import { AiModule } from './ai/ai.module.js';
import { ChatModule } from './chat/chat.module.js';
import { CasesModule } from './cases/cases.module.js';

export const { ObserveModule, ObserveInstrument } = createObserveModule();

@Module({
  imports: [
    ObserveModule.forRoot({
      appKey: process.env.OBSERVE_APP_KEY ?? 'YOUR_APP_KEY',
      appSecret: process.env.OBSERVE_APP_SECRET ?? 'YOUR_APP_SECRET',
      serviceId: 'backend',
    }),
    ThrottlerModule.forRoot([{ ttl: 60_000, limit: 100 }]), // limits used by @Throttle() on login and alerts
    DatabaseModule,
    AuthModule, // global login guard: routes need a caseworker token unless @Public()
    DashboardModule, // Person 4
    AlertsModule, // Person 4
    AiModule,
    ChatModule, // Person 3: survivor side of the counsellor chat
    CasesModule, // reports, case status, delete, services
  ],
  controllers: [AppController],
  providers: [AppService],
})
export class AppModule {}