import { randomBytes, randomUUID } from 'node:crypto';
import { NotFoundException } from '@nestjs/common';
import { DataSource } from 'typeorm';
import { AlertDetails1764950000000 } from '../migrations/1764950000000-AlertDetails.js';
import { InitialSchema1764890000000 } from '../migrations/1764890000000-InitialSchema.js';
import { ChatCounsellors1765000000000 } from '../migrations/1765000000000-ChatCounsellors.js';
import { newCaseCode } from './case-code.js';
import { ChatService } from './chat.service.js';

describe('newCaseCode', () => {
  it('looks like WORD-1234-WORD and does not repeat', () => {
    const codes = Array.from({ length: 500 }, newCaseCode);
    for (const c of codes) expect(c).toMatch(/^[A-Z]+-\d{4}-[A-Z]+$/);
    expect(new Set(codes).size).toBeGreaterThan(490);
  });
});

// Runs against a real PostgreSQL in a throw-away schema: DATABASE_TEST_URL=postgres://... npm test
const databaseUrl = process.env.DATABASE_TEST_URL;

describe.skipIf(!databaseUrl)('ChatService (PostgreSQL)', () => {
  const schema = `test_${randomUUID().replaceAll('-', '')}`;
  let db: DataSource;
  let chat: ChatService;
  let counsellorId: string;

  beforeAll(async () => {
    process.env.ENCRYPTION_KEY ??= randomBytes(32).toString('base64');
    process.env.CASE_CODE_HMAC_SECRET ??= randomBytes(32).toString('base64');
    const admin = new DataSource({ type: 'postgres', url: databaseUrl });
    await admin.initialize();
    await admin.query(`CREATE SCHEMA "${schema}"`);
    await admin.destroy();
    // Every pooled connection uses the throw-away schema.
    db = new DataSource({ type: 'postgres', url: databaseUrl, extra: { options: `-c search_path=${schema},public` } });
    await db.initialize();
    const runner = db.createQueryRunner();
    for (const m of [new InitialSchema1764890000000(), new AlertDetails1764950000000(), new ChatCounsellors1765000000000()]) await m.up(runner);
    await runner.release();
    [{ id: counsellorId }] = await db.query(
      `INSERT INTO counsellors (name, type, specialty, org, languages, online) VALUES ('ሐና', 'lawyer', 'ሕግ', 'Demo', '{አማርኛ}', true) RETURNING id`);
    chat = new ChatService(db);
  });

  afterAll(async () => {
    if (db?.isInitialized) {
      await db.query(`DROP SCHEMA IF EXISTS "${schema}" CASCADE`);
      await db.destroy();
    }
  });

  it('lists counsellors in the frontend shape', async () => {
    expect(await chat.listCounsellors()).toEqual([
      { id: counsellorId, name: 'ሐና', role: 'lawyer', specialty: 'ሕግ', org: 'Demo', languages: ['አማርኛ'], online: true },
    ]);
  });

  it('starts a chat, stores only the code hash, and links the counsellor', async () => {
    const view = await chat.start({ counsellorId, shareSummary: true, summary: 'ማጠቃለያ' });
    expect(view.code).toMatch(/^[A-Z]+-\d{4}-[A-Z]+$/);
    expect(view.counselor?.id).toBe(counsellorId);
    expect(view.status).toBe('received');
    const [row] = await db.query('SELECT counsellor_id, summary_consent, summary_ciphertext FROM cases');
    expect(row.counsellor_id).toBe(counsellorId);
    expect(row.summary_consent).toBe(true);
    expect(row.summary_ciphertext.toString()).not.toContain('ማጠቃለያ');
  });

  it('does not store a summary she chose not to share', async () => {
    const { code } = await chat.start({ counsellorId, shareSummary: false, summary: 'ሚስጥር' });
    const [row] = await db.query('SELECT c.summary_consent, c.summary_ciphertext FROM cases c ORDER BY created_at DESC LIMIT 1');
    expect(row).toEqual({ summary_consent: false, summary_ciphertext: null });
    expect((await chat.view(code)).messages).toEqual([]); // nothing shared, nothing said yet: an empty chat
  });

  it('sends her message encrypted and shows the counsellor reply (any letter case of the code)', async () => {
    const { code } = await chat.start({ counsellorId, shareSummary: false });
    await chat.send(code.toLowerCase(), 'ሰላም');
    const [{ id, content_ciphertext }] = await db.query(
      `SELECT c.id, m.content_ciphertext FROM messages m JOIN cases c ON c.id = m.case_id WHERE m.sender = 'her' ORDER BY m.created_at DESC LIMIT 1`);
    expect(content_ciphertext.toString()).not.toContain('ሰላም');
    const { encrypt } = await import('../common/crypto.js');
    await db.query(`INSERT INTO messages (case_id, sender, content_ciphertext) VALUES ($1, 'counsellor', $2)`, [id, encrypt('እዚህ ነኝ')]);
    const texts = (await chat.view(` ${code} `)).messages.map((m) => `${m.from}:${m.text}`);
    expect(texts).toContain('me:ሰላም');
    expect(texts).toContain('counselor:እዚህ ነኝ');
    expect(texts.some((t) => t.includes('ይመልስልዎታል'))).toBe(false); // "waiting" note disappears after a reply
  });

  it('shows the waiting note only after she wrote and before any reply', async () => {
    const { code } = await chat.start({ counsellorId, shareSummary: false });
    expect((await chat.view(code)).messages).toEqual([]);
    const after = await chat.send(code, 'ሰላም');
    expect(after.map((m) => m.from)).toEqual(['me', 'system']);
  });

  it('withdrawing consent deletes the stored summary', async () => {
    const { code } = await chat.start({ counsellorId, shareSummary: true, summary: 'ማጠቃለያ' });
    expect(await chat.setConsent(code, false)).toEqual({ consent: false });
    const [row] = await db.query('SELECT summary_ciphertext FROM cases ORDER BY created_at DESC LIMIT 1');
    expect(row.summary_ciphertext).toBeNull();
  });

  it('answers 404 for unknown codes and counsellors', async () => {
    await expect(chat.view('NOPE-0000-NOPE')).rejects.toThrow(NotFoundException);
    await expect(chat.send('NOPE-0000-NOPE', 'x')).rejects.toThrow(NotFoundException);
    await expect(chat.setConsent('NOPE-0000-NOPE', true)).rejects.toThrow(NotFoundException);
    await expect(chat.start({ counsellorId: randomUUID(), shareSummary: false })).rejects.toThrow(NotFoundException);
  });
});
