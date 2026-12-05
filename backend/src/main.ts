import './env.js';
import { NestFactory } from '@nestjs/core';
import type { NestExpressApplication } from '@nestjs/platform-express';
import { AppModule, ObserveInstrument } from './app.module.js';

async function bootstrap() {
  const app = await NestFactory.create<NestExpressApplication>(AppModule, {
    instrument: ObserveInstrument,
  });
  // Voice messages (up to 60 s of WAV as base64) need more than the 100 KB default.
  app.useBodyParser('json', { limit: '5mb' });
  // The Next.js frontend runs on another port, so allow it to call the API.
  app.enableCors({
    origin: (process.env.FRONTEND_ORIGIN ?? 'http://localhost:3000').split(','),
    methods: ['GET', 'POST', 'PATCH', 'DELETE'],
  });
  // 4000 so it doesn't clash with the frontend on 3000.
  await app.listen(process.env.PORT ?? 4000);
}
await bootstrap();
