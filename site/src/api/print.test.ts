import { describe, expect, it, vi } from 'vitest';
import { generics, type } from './print';
import type { Type, TypeParam } from './schema';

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

  it('prints a conditional type with its infer patterns and tuple spreads', () => {
    // VecOf<T>: T extends [infer H, ...infer R] ? [...H, ...VecOf<R>] : []
    const t: Type = {
      type: 'conditional',
      checkType: ref('T'),
      extendsType: {
        type: 'tuple',
        elements: [
          { type: 'inferred', name: 'H' },
          { type: 'rest', elementType: { type: 'inferred', name: 'R' } },
        ],
      },
      trueType: {
        type: 'tuple',
        elements: [
          { type: 'rest', elementType: ref('H') },
          {
            type: 'rest',
            elementType: { type: 'reference', name: 'VecOf', typeArguments: [ref('R')] },
          },
        ],
      },
      falseType: { type: 'tuple', elements: [] },
    };
    expect(text(t)).toBe('T extends [infer H, ...infer R] ? [...H, ...VecOf<R>] : []');
  });

  it("prints an object type's index signature", () => {
    // Json's dictionary arm: { readonly [key: string]: Json }
    const t: Type = {
      type: 'reflection',
      declaration: {
        id: 1,
        name: '__type',
        kind: 65536,
        indexSignatures: [
          {
            name: '__index',
            flags: { isReadonly: true },
            parameters: [{ name: 'key', type: { type: 'intrinsic', name: 'string' } }],
            type: ref('Json'),
          },
        ],
      },
    };
    expect(text(t)).toBe('{ readonly [key: string]: Json }');
  });
});

describe('generics', () => {
  const print = (tp: TypeParam[]) =>
    generics(tp)
      .map((x) => x.text)
      .join('');

  it("prints a type parameter's default", () => {
    // mix<O, H = unknown>
    expect(
      print([{ name: 'O' }, { name: 'H', default: { type: 'intrinsic', name: 'unknown' } }]),
    ).toBe('<O, H = unknown>');
  });

  it("prints a type parameter's const modifier", () => {
    const arr: Type = {
      type: 'typeOperator',
      operator: 'readonly',
      target: { type: 'array', elementType: ref('Channel') },
    };
    expect(print([{ name: 'A', flags: { isConst: true }, type: arr }])).toBe(
      '<const A extends readonly Channel[]>',
    );
  });
});
