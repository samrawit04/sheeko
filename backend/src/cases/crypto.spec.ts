import { describe, it, expect, beforeAll } from 'vitest';
import { encrypt, decrypt } from './crypto.js';

beforeAll(() => {
  process.env.ENCRYPTION_KEY = 'ab'.repeat(32);
});

describe('encrypt / decrypt', () => {
  it('gets the same text back', () => {
    expect(decrypt(encrypt('hello'))).toBe('hello');
  });

  it('works with Amharic text', () => {
    expect(decrypt(encrypt('ሰላም ነው'))).toBe('ሰላም ነው');
  });

  it('locks the same text differently each time', () => {
    expect(encrypt('hello')).not.toBe(encrypt('hello'));
  });

  it('fails if the data was changed', () => {
    const raw = Buffer.from(encrypt('secret'), 'base64');
    raw[raw.length - 1] ^= 1;
    expect(() => decrypt(raw.toString('base64'))).toThrow();
  });
});