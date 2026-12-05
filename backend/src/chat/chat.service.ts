import { Injectable, NotFoundException } from '@nestjs/common';
import { DataSource } from 'typeorm';
import { decrypt, encrypt, hashCaseCode } from '../common/crypto.js';
import { senderToApi, statusToApi, type DbStatus } from '../common/contract.js';
import { hhmm } from '../common/time.js';
import { newCaseCode } from './case-code.js';
import type { StartChatInput } from './chat.schemas.js';

type CounsellorRow = {
  id: string; name: string; type: 'lawyer' | 'psychologist' | 'social_worker' | 'health_worker';
  specialty: string; org: string; languages: string[]; online: boolean;
};

/** Same shape as the frontend's `Counselor` (lib/types.ts). */
const toCounselor = (r: CounsellorRow) => ({
  id: r.id, name: r.name, role: r.type, specialty: r.specialty, org: r.org, languages: r.languages, online: r.online,
});

// Shown in her chat; not stored. Fixed sentences so the frontend can translate them (keys in translations.json).
// Kept to two short notes so the chat stays calm.
const SYS_SHARED = 'አጭር ማጠቃለያዎ ለአማካሪው ተጋርቷል።';
const SYS_WAITING = 'አማካሪዎ በቅርቡ እዚህ ይመልስልዎታል።';

const NOT_FOUND = 'Case not found';

@Injectable()
export class ChatService {
  constructor(private readonly db: DataSource) {}

  async listCounsellors() {
    const rows: CounsellorRow[] = await this.db.query(
      'SELECT id, name, type, specialty, org, languages, online FROM counsellors ORDER BY sort, name',
    );
    return rows.map(toCounselor);
  }

  /** Creates an anonymous case linked to the chosen counsellor and returns her new secret code. */
  async start(input: StartChatInput) {
    const exists = await this.db.query('SELECT 1 FROM counsellors WHERE id = $1', [input.counsellorId]);
    if (!exists[0]) throw new NotFoundException('Counsellor not found');
    const share = input.shareSummary && !!input.summary;
    for (let attempt = 0; attempt < 5; attempt++) {
      const code = newCaseCode();
      const rows: { id: string }[] = await this.db.query(
        `INSERT INTO cases (code_hmac, counsellor_id, summary_consent, summary_ciphertext)
         VALUES ($1, $2, $3, $4) ON CONFLICT (code_hmac) DO NOTHING RETURNING id`,
        [hashCaseCode(code), input.counsellorId, share, share ? encrypt(input.summary!) : null],
      );
      if (rows[0]) return this.view(code);
    }
    throw new Error('Could not create a unique case code'); // practically impossible
  }

  /** Everything her chat screen shows. Unknown code → 404 (same answer whether or not it ever existed). */
  async view(code: string) {
    const rows: (Partial<CounsellorRow> & { case_id: string; status: DbStatus; summary_consent: boolean; created_at: Date; counsellor_id: string | null })[] =
      await this.db.query(
        `SELECT c.id AS case_id, c.status, c.summary_consent, c.created_at, c.counsellor_id,
                co.id, co.name, co.type, co.specialty, co.org, co.languages, co.online
         FROM cases c LEFT JOIN counsellors co ON co.id = c.counsellor_id
         WHERE c.code_hmac = $1`,
        [hashCaseCode(code)],
      );
    const c = rows[0];
    if (!c) throw new NotFoundException(NOT_FOUND);
    const messages = await this.messages(c.case_id);
    const note = (text: string) => ({ from: 'system' as const, text, time: hhmm(c.created_at) });
    const before = c.counsellor_id && c.summary_consent ? [note(SYS_SHARED)] : [];
    const after = c.counsellor_id && messages.length && !messages.some((m) => m.from === 'counselor') ? [note(SYS_WAITING)] : [];
    return {
      code: code.trim().toUpperCase(),
      status: statusToApi(c.status),
      counselor: c.id ? toCounselor(c as CounsellorRow) : undefined,
      messages: [...before, ...messages, ...after],
    };
  }

  private async messages(caseId: string) {
    const rows: { sender: 'her' | 'counsellor'; content_ciphertext: Buffer; created_at: Date }[] = await this.db.query(
      'SELECT sender, content_ciphertext, created_at FROM messages WHERE case_id = $1 ORDER BY created_at, id',
      [caseId],
    );
    return rows.map((m) => ({ from: senderToApi(m.sender), text: decrypt(m.content_ciphertext), time: hhmm(m.created_at) }));
  }

  /** Her message. Stored encrypted; the counsellor answers from the dashboard (POST /api/dashboard/cases/:id/reply). */
  async send(code: string, text: string) {
    await this.db.transaction(async (tx) => {
      const rows: { id: string }[] = await tx.query(
        // Wrapped in SELECT: TypeORM returns UPDATE … RETURNING as [rows, count], SELECT as plain rows.
        'WITH u AS (UPDATE cases SET last_activity_at = now(), updated_at = now() WHERE code_hmac = $1 RETURNING id) SELECT id FROM u',
        [hashCaseCode(code)],
      );
      if (!rows[0]) throw new NotFoundException(NOT_FOUND);
      await tx.query('INSERT INTO messages (case_id, sender, content_ciphertext) VALUES ($1, $2, $3)', [rows[0].id, 'her', encrypt(text)]);
    });
    return (await this.view(code)).messages;
  }

  /** She can withdraw consent at any time: the stored summary is deleted, not just hidden. */
  async setConsent(code: string, consent: boolean) {
    const rows: { summary_consent: boolean }[] = await this.db.query(
      `WITH u AS (
         UPDATE cases SET summary_consent = $2, summary_ciphertext = CASE WHEN $2 THEN summary_ciphertext ELSE NULL END,
                updated_at = now()
         WHERE code_hmac = $1 RETURNING summary_consent
       ) SELECT summary_consent FROM u`,
      [hashCaseCode(code), consent],
    );
    if (!rows[0]) throw new NotFoundException(NOT_FOUND);
    return { consent: rows[0].summary_consent };
  }
}
