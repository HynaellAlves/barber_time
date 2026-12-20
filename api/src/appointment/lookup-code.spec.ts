import { describe, expect, it } from 'vitest';
import { generateLookupCode } from './lookup-code.js';

describe('generateLookupCode', () => {
  it('gera um codigo de 6 caracteres', () => {
    expect(generateLookupCode()).toHaveLength(6);
  });

  it('usa so o alfabeto sem caracteres ambiguos', () => {
    const code = generateLookupCode();
    expect(code).toMatch(/^[23456789ABCDEFGHJKLMNPQRSTUVWXYZ]+$/);
  });

  it('gera codigos diferentes entre chamadas (nao deterministico)', () => {
    const codes = new Set(Array.from({ length: 20 }, () => generateLookupCode()));
    expect(codes.size).toBeGreaterThan(1);
  });
});
