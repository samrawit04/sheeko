import { existsSync } from 'node:fs';
import { DataSource } from 'typeorm';
import { entities } from './entities.js';
import { InitialSchema1764890000000 } from './migrations/1764890000000-InitialSchema.js';

if (existsSync('.env')) {
  process.loadEnvFile('.env');
}

if (!process.env.DATABASE_URL) {
  throw new Error('DATABASE_URL is required');
}

export default new DataSource({
  type: 'postgres',
  url: process.env.DATABASE_URL,
  entities,
  installExtensions: false,
  uuidExtension: 'pgcrypto',
  migrations: [InitialSchema1764890000000],
  migrationsTransactionMode: 'all',
  synchronize: false,
  logging: false,
});
