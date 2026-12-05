import { ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import { DataSource, type EntityManager } from 'typeorm';
import { decrypt, decryptJson, encrypt, encryptJson } from '../common/crypto.js';
import {
  senderToApi, statusToApi, statusToDb, type CaseNoteContent, type DbStatus, type ReportContent,
} from '../common/contract.js';
import { day, hhmm } from '../common/time.js';
import type { StaffUser } from '../auth/caseworker.js';
import type { CaseUpdate } from './dashboard.schemas.js';

type CaseRow = {
  id: string; status: DbStatus; risk: 'unknown' | 'low' | 'medium' | 'high'; organization_id: string | null;
  summary_consent: boolean; summary_ciphertext: Buffer | null; report: Buffer | null;
  created_at: Date; message_count: number; urgent: boolean;
};

/** Short reference staff can say out loud. It is NOT her case code, which staff never see. */
export const caseRef = (id: string) => 'C-' + id.replace(/-/g, '').slice(0, 6).toUpperCase();

// Cases a caseworker may see: her organisation's, plus unassigned ones (a reply or update claims them).
const VISIBLE = '(c.organization_id = $1 OR c.organization_id IS NULL)';

const SELECT_CASE = `
  SELECT c.id, c.status, c.risk, c.organization_id, c.summary_consent, c.summary_ciphertext, c.created_at,
         r.content_ciphertext AS report,
         (SELECT count(*)::int FROM messages m WHERE m.case_id = c.id) AS message_count,
         EXISTS (SELECT 1 FROM alerts a WHERE a.case_id = c.id AND a.acknowledged_at IS NULL) AS urgent
  FROM cases c
  LEFT JOIN LATERAL (SELECT content_ciphertext FROM reports WHERE case_id = c.id ORDER BY created_at DESC LIMIT 1) r ON true`;

@Injectable()
export class DashboardService {
  constructor(private readonly db: DataSource) {}

  private toListItem(r: CaseRow) {
    const report = decryptJson<ReportContent>(r.report);
    return {
      id: r.id,
      ref: caseRef(r.id),
      risk: r.risk,
      status: statusToApi(r.status),
      harms: report?.harms ?? [],
      region: report?.region ?? null,
      wants: report?.wish ?? null,
      received: day(r.created_at),
      urgentAlert: r.urgent,
      assigned: r.organization_id !== null,
      messageCount: r.message_count,
      // The AI summary is shown only if she agreed to share it.
      summaryShared: r.summary_consent,
      summary: r.summary_consent && r.summary_ciphertext ? decrypt(r.summary_ciphertext) : null,
    };
  }

  /** Urgent alerts first, then high → low risk (unknown last), then newest. */
  async listCases(me: StaffUser) {
    const rows: CaseRow[] = await this.db.query(
      `${SELECT_CASE} WHERE ${VISIBLE}
       ORDER BY urgent DESC, CASE c.risk WHEN 'high' THEN 0 WHEN 'medium' THEN 1 WHEN 'low' THEN 2 ELSE 3 END, c.created_at DESC`,
      [me.organizationId],
    );
    return rows.map((r) => this.toListItem(r));
  }

  async getCase(me: StaffUser, id: string) {
    const rows: CaseRow[] = await this.db.query(`${SELECT_CASE} WHERE c.id = $2 AND ${VISIBLE}`, [me.organizationId, id]);
    if (!rows[0]) throw new NotFoundException('Case not found');
    const report = decryptJson<ReportContent>(rows[0].report);
    const [messages, notes, alerts] = await Promise.all([
      this.db.query('SELECT sender, content_ciphertext, created_at FROM messages WHERE case_id = $1 ORDER BY created_at, id', [id]),
      this.db.query(
        `SELECT n.content_ciphertext, n.created_at, w.username AS by, s.name AS service
         FROM case_notes n LEFT JOIN caseworkers w ON w.id = n.caseworker_id LEFT JOIN services s ON s.id = n.service_id
         WHERE n.case_id = $1 ORDER BY n.created_at DESC`, [id]),
      this.db.query(
        'SELECT id, source, location_ciphertext, contacts_count, acknowledged_at, created_at FROM alerts WHERE case_id = $1 ORDER BY created_at DESC', [id]),
    ]);
    return {
      ...this.toListItem(rows[0]),
      reporter: report?.reporter ?? null,
      when: report?.when ?? null,
      setting: report?.setting ?? null,
      redacted: report?.story || null,
      messages: messages.map((m: { sender: 'her' | 'counsellor'; content_ciphertext: Buffer; created_at: Date }) => ({
        from: senderToApi(m.sender), text: decrypt(m.content_ciphertext), time: hhmm(m.created_at),
      })),
      notes: notes.map((n: { content_ciphertext: Buffer; created_at: Date; by: string | null; service: string | null }) => {
        const c = decryptJson<CaseNoteContent>(n.content_ciphertext)!;
        return { kind: c.kind, detail: c.detail, service: n.service, by: n.by, at: n.created_at };
      }),
      alerts: alerts.map((a: { id: string; source: string; location_ciphertext: Buffer | null; contacts_count: number; acknowledged_at: Date | null; created_at: Date }) => ({
        id: a.id, source: a.source, location: a.location_ciphertext ? decrypt(a.location_ciphertext) : null,
        contactsCount: a.contacts_count, acknowledged: !!a.acknowledged_at, at: a.created_at,
      })),
    };
  }

  /** Locks the case row, checks access, and claims an unassigned case for the caseworker's organisation. */
  private async claim(tx: EntityManager, me: StaffUser, id: string): Promise<DbStatus> {
    const rows: { organization_id: string | null; status: DbStatus }[] =
      await tx.query('SELECT organization_id, status FROM cases WHERE id = $1 FOR UPDATE', [id]);
    if (!rows[0]) throw new NotFoundException('Case not found');
    if (rows[0].organization_id && rows[0].organization_id !== me.organizationId) throw new NotFoundException('Case not found');
    if (!rows[0].organization_id) await tx.query('UPDATE cases SET organization_id = $2 WHERE id = $1', [id, me.organizationId]);
    return rows[0].status;
  }

  /** Reply goes into the messages table Person 3's chat reads (sender = 'counsellor'). */
  async reply(me: StaffUser, id: string, text: string) {
    await this.db.transaction(async (tx) => {
      const status = await this.claim(tx, me, id);
      await tx.query('INSERT INTO messages (case_id, sender, content_ciphertext) VALUES ($1, $2, $3)', [id, 'counsellor', encrypt(text)]);
      await tx.query(
        `UPDATE cases SET last_activity_at = now(), updated_at = now(), status = $2 WHERE id = $1`,
        [id, status === 'open' ? 'in_progress' : status],
      );
    });
    return (await this.getCase(me, id)).messages;
  }

  /** Change status and/or refer. Every change is written to case_notes with who made it. */
  async update(me: StaffUser, id: string, change: CaseUpdate) {
    await this.db.transaction(async (tx) => {
      await this.claim(tx, me, id);
      const status = change.status ?? (change.referTo || change.serviceId ? 'referred' : undefined);
      if (status) await tx.query('UPDATE cases SET status = $2, updated_at = now() WHERE id = $1', [id, statusToDb(status)]);
      const note = (c: CaseNoteContent, serviceId: string | null = null) =>
        tx.query('INSERT INTO case_notes (case_id, caseworker_id, service_id, content_ciphertext) VALUES ($1, $2, $3, $4)',
          [id, me.id, serviceId, encryptJson(c)]);
      if (status) await note({ kind: 'status', detail: status });
      if (change.referTo || change.serviceId) await note({ kind: 'referral', detail: change.referTo ?? '' }, change.serviceId ?? null);
      if (change.note) await note({ kind: 'note', detail: change.note });
    });
    return this.getCase(me, id);
  }

  /** Open (unacknowledged) alerts on cases this caseworker can see. */
  async listAlerts(me: StaffUser) {
    const rows = await this.db.query(
      `SELECT a.id, a.case_id, a.source, a.location_ciphertext, a.contacts_count, a.created_at
       FROM alerts a JOIN cases c ON c.id = a.case_id
       WHERE a.acknowledged_at IS NULL AND ${VISIBLE}
       ORDER BY a.created_at DESC LIMIT 100`, [me.organizationId]);
    return rows.map((a: { id: string; case_id: string; source: string; location_ciphertext: Buffer | null; contacts_count: number; created_at: Date }) => ({
      id: a.id, caseId: a.case_id, caseRef: caseRef(a.case_id), source: a.source,
      location: a.location_ciphertext ? decrypt(a.location_ciphertext) : null,
      contactsCount: a.contacts_count, at: a.created_at, acknowledged: false,
    }));
  }

  async acknowledgeAlert(me: StaffUser, alertId: string) {
    await this.db.transaction(async (tx) => {
      const rows: { case_id: string }[] = await tx.query('SELECT case_id FROM alerts WHERE id = $1 AND acknowledged_at IS NULL', [alertId]);
      if (!rows[0]) throw new NotFoundException('Alert not found or already acknowledged');
      await this.claim(tx, me, rows[0].case_id).catch(() => { throw new ForbiddenException(); });
      await tx.query('UPDATE alerts SET acknowledged_at = now(), acknowledged_by = $2 WHERE id = $1', [alertId, me.id]);
    });
    return { ok: true };
  }
}
