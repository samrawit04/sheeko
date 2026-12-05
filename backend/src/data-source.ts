import { existsSync } from 'node:fs';
import { DataSource } from 'typeorm';
import { entities } from './entities.js';
import { InitialSchema1764890000000 } from './migrations/1764890000000-InitialSchema.js';
import { AlertDetails1764950000000 } from './migrations/1764950000000-AlertDetails.js';
import { ChatCounsellors1765000000000 } from './migrations/1765000000000-ChatCounsellors.js';

if (existsSync('.env')) {
  process.loadEnvFile('.env');
}

if (!process.env.DATABASE_URL) {
  throw new Error('DATABASE_URL is required');
}

export default new DataSource({
  type: 'postgres',
  url: process.env.DATABASE_URL,
  // Render's external hostname needs SSL (from a laptop); its internal one does not.
  ssl: /\.render\.com/.test(process.env.DATABASE_URL) ? { rejectUnauthorized: false } : undefined,
  entities,
  installExtensions: false,
  uuidExtension: 'pgcrypto',
  migrations: [InitialSchema1764890000000, AlertDetails1764950000000, ChatCounsellors1765000000000],
  migrationsTransactionMode: 'all',
  synchronize: false,
  logging: false,
});
