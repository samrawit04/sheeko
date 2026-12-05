import { describe, it, expect, beforeAll } from 'vitest';
import { hashCaseCode } from './hash.js';

beforeAll(() => {
  process.env.CASE_CODE_HMAC_SECRET = 'test-secret';
});

describe('hashCaseCode', () => {
  it('gives the same hash for the same code', () => {
    expect(hashCaseCode('ROSE-47-SUN')).toBe(hashCaseCode('ROSE-47-SUN'));
  });

  it('ignores case and spaces', () => {
    expect(hashCaseCode(' rose-47-sun ')).toBe(hashCaseCode('ROSE-47-SUN'));
  });

  it('gives different hashes for different codes', () => {
    expect(hashCaseCode('ROSE-47-SUN')).not.toBe(hashCaseCode('ROSE-48-SUN'));
  });

  it('makes a 64-character hex string', () => {
    expect(hashCaseCode('ROSE-47-SUN')).toMatch(/^[0-9a-f]{64}$/);
  });
});