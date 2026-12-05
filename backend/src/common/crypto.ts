// Shared by the whole backend — use these rather than writing your own.
//   encrypt / decrypt   -> every *_ciphertext bytea column (AES-256-GCM, key = ENCRYPTION_KEY)
//                          stored as: 12-byte IV | 16-byte auth tag | ciphertext  (>= 29 bytes, as the schema checks)
//   hashCaseCode        -> cases.code_hmac (HMAC-SHA256, 32 bytes, key = CASE_CODE_HMAC_SECRET). The code itself is never stored.
import { createCipheriv, createDecipheriv, createHmac, randomBytes } from 'node:crypto';

function key(name: 'ENCRYPTION_KEY' | 'CASE_CODE_HMAC_SECRET'): Buffer {
  const raw = process.env[name];
  if (!raw) throw new Error(`${name} is not set in .env`);
  const buf = Buffer.from(raw, 'base64');
  if (buf.length !== 32) throw new Error(`${name} must be 32 bytes, base64-encoded`);
  return buf;
}

export function encrypt(plain: string): Buffer {
  const iv = randomBytes(12);
  const cipher = createCipheriv('aes-256-gcm', key('ENCRYPTION_KEY'), iv);
  const data = Buffer.concat([cipher.update(plain, 'utf8'), cipher.final()]);
  return Buffer.concat([iv, cipher.getAuthTag(), data]);
}

export function decrypt(sealed: Buffer): string {
  const decipher = createDecipheriv('aes-256-gcm', key('ENCRYPTION_KEY'), sealed.subarray(0, 12));
  decipher.setAuthTag(sealed.subarray(12, 28));
  return Buffer.concat([decipher.update(sealed.subarray(28)), decipher.final()]).toString('utf8');
}

export const encryptJson = (value: unknown) => encrypt(JSON.stringify(value));
export const decryptJson = <T>(sealed: Buffer | null | undefined): T | null => (sealed ? (JSON.parse(decrypt(sealed)) as T) : null);

/** "rose-47-sun " and "ROSE-47-SUN" give the same 32-byte hash. */
export function hashCaseCode(code: string): Buffer {
  return createHmac('sha256', key('CASE_CODE_HMAC_SECRET')).update(code.trim().toUpperCase()).digest();
}
