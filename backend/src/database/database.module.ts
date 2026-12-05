<<<<<<< HEAD
import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { entities } from '../entities.js';

/**
 * Connects the Nest app to PostgreSQL with the same entities as src/data-source.ts.
 * Migrations are NOT run here (run `npm run db:migrate`), and synchronize stays off.
 * Inject `DataSource` from 'typeorm' to run queries.
 */
@Module({
  imports: [
    TypeOrmModule.forRootAsync({
      useFactory: () => {
        const url = process.env.DATABASE_URL;
        if (!url) throw new Error('DATABASE_URL is not set in .env');
        // Render's external hostname needs SSL; its internal one (used when deployed on Render) does not.
        const ssl = /\.render\.com/.test(url) ? { rejectUnauthorized: false } : undefined;
        return {
          type: 'postgres' as const, url, ssl, entities, synchronize: false, logging: false,
          // Hosted Postgres drops idle connections: keep them alive and fail fast instead of hanging.
          extra: { max: 5, keepAlive: true, connectionTimeoutMillis: 10_000, idleTimeoutMillis: 30_000 },
        };
      },
    }),
  ],
})
export class DatabaseModule {}
=======
import { Global, Module } from '@nestjs/common';
import pg from 'pg';

export const PG_POOL = 'PG_POOL';

@Global()
@Module({
  providers: [
    {
      provide: PG_POOL,
      useFactory: async () => {
        const pool = new pg.Pool({
          connectionString: process.env.DATABASE_URL,
          ssl: { rejectUnauthorized: false },
        });
        await pool.query('select 1');
        console.log('Database connected');
        return pool;
      },
    },
  ],
  exports: [PG_POOL],
})
export class DatabaseModule {}
>>>>>>> be1c8ef (Add cases endpoints: reports, status, delete, services)
