import { Injectable, NotFoundException } from '@nestjs/common';
import { randomBytes } from 'node:crypto';
import { decrypt, encrypt, hashCaseCode } from '../common/crypto.js';
import { DatabaseService } from '../database/database.service.js';
import type { CounsellorsQuery } from './chat.schemas.js';

type MessageRow = {
  id: string;
  sender: 'me' | 'counselor' | 'system';
  text_enc: string;
  created_at: Date;
};

function message(row: MessageRow) {
  return {
    id: row.id,
    from: row.sender === 'me' ? 'her' : row.sender === 'counselor' ? 'counsellor' : 'system',
    text: decrypt(row.text_enc),
    at: row.created_at.toISOString(),
  };
}

@Injectable()
export class ChatService {
  constructor(private readonly db: DatabaseService) {}

  async startSession(counsellorId: string) {
    // 128 bits of entropy: this code is the anonymous user's credential.
    const code = randomBytes(16).toString('hex').toUpperCase().match(/.{8}/g)!.join('-');
    const { rows } = await this.db.query<{ id: string }>(
      `WITH new_case AS (
         INSERT INTO cases (code_hash, wants)
         SELECT $1, 'talk' WHERE EXISTS (SELECT 1 FROM counsellors WHERE id = $2)
         RETURNING id
       )
       INSERT INTO chat_sessions (case_id, counsellor_id)
       SELECT id, $2 FROM new_case RETURNING case_id AS id`,
      [hashCaseCode(code), counsellorId],
    );
    if (!rows[0]) throw new NotFoundException('Counsellor not found');
    return { code };
  }

  async getSession(code: string) {
    const { rows } = await this.db.query(
      `SELECT c.status, c.consent_summary AS "summaryShared",
         CASE WHEN p.id IS NULL THEN NULL ELSE jsonb_build_object(
           'id', p.id, 'name', p.name, 'role', p.role, 'specialty', p.specialty,
           'org', p.org, 'languages', p.languages, 'online', p.online
         ) END AS counselor
       FROM cases c LEFT JOIN chat_sessions s ON s.case_id = c.id
       LEFT JOIN counsellors p ON p.id = s.counsellor_id WHERE c.code_hash = $1`,
      [hashCaseCode(code)],
    );
    if (!rows[0]) throw new NotFoundException('Case not found');
    return rows[0];
  }

  async listMessages(code: string) {
    const { rows } = await this.db.query<MessageRow | { id: null }>(
      `SELECT m.id, m.sender, m.text_enc, m.created_at
       FROM cases c LEFT JOIN messages m ON m.case_id = c.id
       WHERE c.code_hash = $1 ORDER BY m.created_at, m.id`,
      [hashCaseCode(code)],
    );
    if (!rows.length) throw new NotFoundException('Case not found');
    return rows.filter((row): row is MessageRow => row.id !== null).map(message);
  }

  async sendMessage(code: string, text: string) {
    const { rows } = await this.db.query<MessageRow>(
      `WITH target AS (
         UPDATE cases SET last_active_at = now() WHERE code_hash = $1 RETURNING id
       )
       INSERT INTO messages (case_id, sender, text_enc)
       SELECT id, 'me', $2 FROM target
       RETURNING id, sender, text_enc, created_at`,
      [hashCaseCode(code), encrypt(text)],
    );
    if (!rows[0]) throw new NotFoundException('Case not found');
    return message(rows[0]);
  }

  async setSummaryConsent(code: string, consent: boolean) {
    const { rows } = await this.db.query<{ consent_summary: boolean }>(
      `UPDATE cases SET consent_summary = $2, last_active_at = now()
       WHERE code_hash = $1 RETURNING consent_summary`,
      [hashCaseCode(code), consent],
    );
    if (!rows[0]) throw new NotFoundException('Case not found');
    return { consent: rows[0].consent_summary };
  }

  async listCounsellors(type: CounsellorsQuery['type']) {
    const { rows } = await this.db.query(
      `SELECT id, name, role, specialty, org, languages, online
       FROM counsellors WHERE ($1::text IS NULL OR role = $1) ORDER BY id`,
      [type ?? null],
    );
    return rows;
  }
}


