import { createHmac } from 'node:crypto';

export function normalizeCode(code: string): string {
  return code.trim().toUpperCase();
}

export function hashCaseCode(code: string): string {
  const secret = process.env.CASE_CODE_HMAC_SECRET;
  if (!secret) {
    throw new Error('CASE_CODE_HMAC_SECRET is not set');
  }
  return createHmac('sha256', secret).update(normalizeCode(code)).digest('hex');
}
export function hashCaseCodeBytes(code: string): Buffer {
  return Buffer.from(hashCaseCode(code), 'hex');
}