import { describe, it, expect } from 'vitest';
import { generateCaseCode } from './case-code.js';

describe('generateCaseCode', () => {
  it('makes WORD-NN-WORD codes', () => {
    for (let i = 0; i < 1000; i++) {
      expect(generateCaseCode()).toMatch(/^[A-Z]+-\d{2}-[A-Z]+$/);
    }
  });

  it('does not repeat the same code every time', () => {
    const codes = new Set(Array.from({ length: 50 }, () => generateCaseCode()));
    expect(codes.size).toBeGreaterThan(40);
  });
});