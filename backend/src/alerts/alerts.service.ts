import { Injectable } from '@nestjs/common';
import { randomBytes } from 'node:crypto';
import { DataSource } from 'typeorm';
import { encrypt, hashCaseCode } from '../common/crypto.js';
import { SmsService } from './sms.service.js';
import type { AlertInput } from './alerts.schemas.js';

@Injectable()
export class AlertsService {
  constructor(private readonly db: DataSource, private readonly sms: SmsService) {}

  /**
   * F6 silent alert / F16 emergency PIN.
   * - With her case code: that case becomes high risk and gets an open alert.
   * - Without one (the emergency PIN opens the shop, no code typed): a new high-risk case is created
   *   with a random code hash nobody holds, so it can't be looked up from a phone.
   * The answer is the same either way: it never reveals whether a case code exists.
   */
  async raise(input: AlertInput, caseCode: string | undefined) {
    const location = input.location ? `${input.location.lat.toFixed(5)},${input.location.lng.toFixed(5)}` : null;
    const text = location
      ? `Your friend may need help. Location: https://maps.google.com/?q=${location}`
      : 'Your friend may need help. Please check on her safely.';
    const delivery = input.contacts.length ? await this.sms.send(input.contacts, text) : 'queued';

    await this.db.transaction(async (tx) => {
      let caseId: string | undefined;
      if (caseCode) {
        const rows: { id: string }[] = await tx.query(
          `UPDATE cases SET risk = 'high', last_activity_at = now(), updated_at = now() WHERE code_hmac = $1 RETURNING id`,
          [hashCaseCode(caseCode)],
        );
        caseId = rows[0]?.id;
      }
      if (!caseId) {
        const rows: { id: string }[] = await tx.query(`INSERT INTO cases (code_hmac, risk) VALUES ($1, 'high') RETURNING id`, [randomBytes(32)]);
        caseId = rows[0].id;
      }
      await tx.query(
        'INSERT INTO alerts (case_id, source, location_ciphertext, contacts_count, delivery_status) VALUES ($1, $2, $3, $4, $5)',
        [caseId, input.source, location ? encrypt(location) : null, input.contacts.length, delivery],
      );
    });
    return { sentTo: input.contacts.length };
  }
}
