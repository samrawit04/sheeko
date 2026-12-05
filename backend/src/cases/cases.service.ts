import {
  BadRequestException,
  Inject,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { randomUUID } from 'node:crypto';
import pg from 'pg';
import { PG_POOL } from './pg-pool.module.js';
import { generateCaseCode } from './case-code.js';
import { hashCaseCodeBytes } from './hash.js';
import { encrypt } from './crypto.js';
import { redactDeep } from './redact.js';

@Injectable()
export class CasesService {
  constructor(@Inject(PG_POOL) private readonly pool: pg.Pool) {}

  async createReport(body: unknown) {
    const clean = redactDeep(body ?? {});
    const locked = Buffer.from(encrypt(JSON.stringify(clean)), 'base64');

    const client = await this.pool.connect();
    try {
      await client.query('begin');
      const caseId = randomUUID();
      let caseCode = '';
      for (let attempt = 0; attempt < 5 && !caseCode; attempt++) {
        const candidate = generateCaseCode();
        const res = await client.query(
          `insert into cases
             (id, code_hmac, status, risk, summary_consent, created_at, updated_at, last_activity_at)
           values ($1, $2, 'open', 'low', false, now(), now(), now())
           on conflict do nothing
           returning id`,
          [caseId, hashCaseCodeBytes(candidate)],
        );
        if (res.rowCount === 1) caseCode = candidate;
      }
      if (!caseCode) throw new Error('Could not make a unique case code');

      await client.query(
        `insert into reports (id, case_id, content_ciphertext, created_at)
         values ($1, $2, $3, now())`,
        [randomUUID(), caseId, locked],
      );
      await client.query('commit');
      return { caseCode };
    } catch (err) {
      await client.query('rollback');
      throw err;
    } finally {
      client.release();
    }
  }

  async getStatus(code: string) {
    const res = await this.pool.query(
      `update cases set last_activity_at = now()
       where code_hmac = $1
       returning status, created_at`,
      [hashCaseCodeBytes(code)],
    );
    if (res.rowCount === 0) throw new NotFoundException('Case not found');
    return { status: res.rows[0].status, createdAt: res.rows[0].created_at };
  }

  async deleteCase(code: string) {
    const client = await this.pool.connect();
    try {
      await client.query('begin');
      const found = await client.query(
        'select id from cases where code_hmac = $1',
        [hashCaseCodeBytes(code)],
      );
      if (found.rowCount) {
        const id = found.rows[0].id;
        for (const table of ['messages', 'reports', 'evidence', 'alerts', 'case_notes']) {
          await client.query(`delete from ${table} where case_id = $1`, [id]);
        }
        await client.query('delete from cases where id = $1', [id]);
      }
      await client.query('commit');
      return { deleted: true };
    } catch (err) {
      await client.query('rollback');
      throw err;
    } finally {
      client.release();
    }
  }

  async listServices() {
    const res = await this.pool.query('select * from services order by name');
    return res.rows;
  }
}

export function requireCode(code?: string): string {
  if (!code || code.length > 64) {
    throw new BadRequestException('Missing X-Case-Code header');
  }
  return code;
}