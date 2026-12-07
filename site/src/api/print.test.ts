import { describe, expect, it, vi } from 'vitest';
import { type } from './print';
import type { Type } from './schema';

vi.mock('./typedoc', async () => ({
  ...(await import('./schema')),
  exports: [],
  exported: new Set<string>(),
}));

const text = (t: Type) =>
  type(t)
    .map((x) => x.text)
    .join('');
const ref = (name: string): Type => ({ type: 'reference', name });
const keyof = (target: Type): Type => ({ type: 'typeOperator', operator: 'keyof', target });

describe('type', () => {
  it('prints both modifiers of a mapped type, added or removed', () => {
    const mapped = (readonlyModifier?: string, optionalModifier?: string): Type => ({
      type: 'mapped',
      parameter: 'K',
      parameterType: keyof(ref('O')),
      templateType: ref('V'),
      readonlyModifier,
      optionalModifier,
    });
    expect(text(mapped('+', '+'))).toBe('{ readonly [K in keyof O]?: V }');
    expect(text(mapped('-', '-'))).toBe('{ -readonly [K in keyof O]-?: V }');
    expect(text(mapped())).toBe('{ [K in keyof O]: V }');
  });

  it("prints a mapped type's key remapping", () => {
    const t: Type = {
      type: 'mapped',
      parameter: 'K',
      parameterType: keyof(ref('O')),
      nameType: ref('K'),
      templateType: ref('V'),
    };
    expect(text(t)).toBe('{ [K in keyof O as K]: V }');
  });
});
