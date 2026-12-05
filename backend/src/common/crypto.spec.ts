import { randomBytes } from 'node:crypto';
import { decrypt, decryptJson, encrypt, encryptJson, hashCaseCode } from './crypto.js';
import { senderToApi, statusToApi, statusToDb } from './contract.js';
import { alertSchema } from '../alerts/alerts.schemas.js';

describe('crypto', () => {
  beforeAll(() => {
    process.env.ENCRYPTION_KEY = randomBytes(32).toString('base64');
    process.env.CASE_CODE_HMAC_SECRET = randomBytes(32).toString('base64');
  });

  it('round-trips Amharic text and meets the schema minimum of 29 bytes', () => {
    const sealed = encrypt('ባለቤቴ መታኝ');
    expect(sealed.length).toBeGreaterThanOrEqual(29);
    expect(sealed.toString('utf8')).not.toContain('ባለቤቴ');
    expect(decrypt(sealed)).toBe('ባለቤቴ መታኝ');
    expect(encrypt('x').length).toBeGreaterThanOrEqual(29);
  });

  it('rejects tampered data', () => {
    const sealed = encrypt('secret');
    sealed[sealed.length - 1] ^= 1;
    expect(() => decrypt(sealed)).toThrow();
  });

  it('round-trips JSON and keeps null as null', () => {
    expect(decryptJson(encryptJson({ harms: ['physical'] }))).toEqual({ harms: ['physical'] });
    expect(decryptJson(null)).toBeNull();
  });

  it('hashes case codes to 32 bytes, ignoring case and spaces', () => {
    expect(hashCaseCode(' rose-47-sun ')).toEqual(hashCaseCode('ROSE-47-SUN'));
    expect(hashCaseCode('ROSE-47-SUN')).toHaveLength(32);
    expect(hashCaseCode('ROSE-47-SUN')).not.toEqual(hashCaseCode('ROSE-48-SUN'));
  });
});

describe('contract mapping', () => {
  it('maps database statuses to the frontend and back', () => {
    for (const s of ['open', 'in_progress', 'referred', 'closed'] as const) expect(statusToDb(statusToApi(s))).toBe(s);
    expect(statusToApi('open')).toBe('received');
    expect(senderToApi('her')).toBe('me');
    expect(senderToApi('counsellor')).toBe('counselor');
  });
});

describe('alertSchema', () => {
  it('defaults to a silent alert with no contacts', () => {
    expect(alertSchema.parse({})).toEqual({ source: 'silent_alert', contacts: [] });
  });
  it('normalises phone numbers and rejects bad input', () => {
    expect(alertSchema.parse({ contacts: ['0911 22 33 44'] }).contacts).toEqual(['0911223344']);
    expect(alertSchema.safeParse({ contacts: ['call me'] }).success).toBe(false);
    expect(alertSchema.safeParse({ contacts: ['0911223344', '0911223345', '0911223346', '0911223347'] }).success).toBe(false);
    expect(alertSchema.safeParse({ location: { lat: 200, lng: 38.7 } }).success).toBe(false);
  });
});
