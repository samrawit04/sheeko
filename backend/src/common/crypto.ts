import { createCipheriv, createDecipheriv, createHmac, randomBytes } from 'node:crypto';

const ENCRYPTION_KEY = Buffer.from(process.env.ENCRYPTION_KEY || '', 'base64');
const CASE_CODE_SECRET = process.env.CASE_CODE_SECRET || '';

if (ENCRYPTION_KEY.length !== 32) {
  throw new Error('DATA_KEY must be 32 bytes');
}
if (CASE_CODE_SECRET.length < 32) {
  throw new Error('CASE_CODE_SECRET must be at least 32 characters');
}

export function encrypt(text: string): string {
  const iv = randomBytes(12);
  const cipher = createCipheriv('aes-256-gcm', ENCRYPTION_KEY, iv);
  const encrypted = Buffer.concat([
    cipher.update(text, 'utf8'),
    cipher.final(),
  ]);
  const authTag = cipher.getAuthTag();
  return Buffer.concat([iv, authTag, encrypted]).toString('hex');
}

export function decrypt(ciphertext: string): string {
  const buffer = Buffer.from(ciphertext, 'hex');
  if (buffer.length < 28) {
    throw new Error('Invalid ciphertext: too short');
  }
  const iv = buffer.subarray(0, 12);
  const authTag = buffer.subarray(12, 28);
  const encrypted = buffer.subarray(28);

  const decipher = createDecipheriv('aes-256-gcm', ENCRYPTION_KEY, iv);
  decipher.setAuthTag(authTag);

  return Buffer.concat([
    decipher.update(encrypted),
    decipher.final(),
  ]).toString('utf8');
}

export function hashCaseCode(code: string): string {
  return createHmac('sha256', CASE_CODE_SECRET)
    .update(code.trim().toUpperCase())
    .digest('hex');
}
