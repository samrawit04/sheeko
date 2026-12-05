<<<<<<< HEAD
import './env.js'; // must stay first: loads .env before other modules read process.env
import { StandardSchemaValidationPipe } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import type { NestExpressApplication } from '@nestjs/platform-express';
import type { NextFunction, Request, Response } from 'express';
import { AppModule, ObserveInstrument } from './app.module.js';

async function bootstrap() {
  const app = await NestFactory.create<NestExpressApplication>(AppModule, {
    instrument: ObserveInstrument,
  });
  app.disable('x-powered-by');
  // The frontend (Next.js) runs on another origin and must be allowed to call the API.
    // Voice messages (up to 60 s of WAV as base64) need more than the 100 KB default.
  app.useBodyParser('json', { limit: '5mb' });
  app.enableCors({
    origin: (process.env.FRONTEND_ORIGIN ?? 'http://localhost:3000').split(','),
    methods: ['GET', 'POST', 'PATCH', 'DELETE'],
    allowedHeaders: ['Content-Type', 'Authorization', 'X-Case-Code'],
  });
  // Safety rule for every endpoint: no response may be cached by the browser or a proxy.
=======
import 'dotenv/config';
import { NestFactory } from '@nestjs/core';
import type { Request, Response, NextFunction } from 'express';
import helmet from 'helmet';
import { rateLimit } from 'express-rate-limit';
import { AppModule, ObserveInstrument } from './app.module.js'; // Observe

async function bootstrap() {
  const app = await NestFactory.create(AppModule, {
    instrument: ObserveInstrument, // Observe
  });

  // 1. Safety labels on every answer
  app.use(helmet());

  // 2. "Do not save a copy" sticker on every answer
>>>>>>> be1c8ef (Add cases endpoints: reports, status, delete, services)
  app.use((_req: Request, res: Response, next: NextFunction) => {
    res.setHeader('Cache-Control', 'no-store');
    next();
  });
<<<<<<< HEAD
  app.useGlobalPipes(new StandardSchemaValidationPipe());
  await app.listen(process.env.PORT ?? 4000);
=======

  // 3. Slow-down rule: 100 knocks per minute per person
  app.use(
    rateLimit({
      windowMs: 60_000,
      limit: 100,
      standardHeaders: true,
      legacyHeaders: false,
    }),
  );

  // 4. Door guard: only our frontend may talk to us
  app.enableCors({
    origin: process.env.FRONTEND_ORIGIN ?? 'http://localhost:3000',
    allowedHeaders: ['Content-Type', 'Authorization', 'X-Case-Code'],
  });

  // 5. Everything lives under /api
  app.setGlobalPrefix('api');

  await app.listen(process.env.PORT ?? 3001);
>>>>>>> be1c8ef (Add cases endpoints: reports, status, delete, services)
}
bootstrap();