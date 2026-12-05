import { Module } from '@nestjs/common';
import pg from 'pg';

export const PG_POOL = 'PG_POOL';

@Module({
  providers: [
    {
      provide: PG_POOL,
      useFactory: () =>
        new pg.Pool({
          connectionString: process.env.DATABASE_URL,
          ssl: { rejectUnauthorized: false },
        }),
    },
  ],
  exports: [PG_POOL],
})
export class PgPoolModule {}