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
  it('prints constructor types in unions with their abstract modifier', () => {
    const constructor = (isAbstract: boolean): Type => ({
      type: 'reflection',
      declaration: {
        id: 1,
        kind: 512,
        name: '__type',
        signatures: [{ name: '__type', flags: { isAbstract }, type: ref('T') }],
      },
    });
    expect(text({ type: 'union', types: [constructor(true), constructor(false)] })).toBe(
      '(abstract new () => T) | (new () => T)',
    );
  });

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

  it('groups a type query and a conditional spread in their surrounding types', () => {
    const query: Type = { type: 'query', queryType: ref('LAYER') };
    expect(text({ type: 'indexedAccess', objectType: query, indexType: keyof(query) })).toBe(
      '(typeof LAYER)[keyof typeof LAYER]',
    );
    const conditional: Type = {
      type: 'conditional',
      checkType: ref('T'),
      extendsType: ref('X'),
      trueType: ref('Y'),
      falseType: ref('Z'),
    };
    expect(text({ type: 'tuple', elements: [{ type: 'rest', elementType: conditional }] })).toBe(
      '[...(T extends X ? Y : Z)]',
    );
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

describe('literal types', () => {
  it('escapes quotes and backslashes in a string literal', () => {
    expect(text({ type: 'literal', value: "don't" })).toBe("'don\\'t'");
    expect(text({ type: 'literal', value: 'a\\b' })).toBe("'a\\\\b'");
  });
});

describe('type grouping', () => {
  const callback: Type = {
    type: 'reflection',
    declaration: {
      id: 2,
      name: '__type',
      kind: 65536,
      signatures: [
        {
          name: '__type',
          parameters: [{ name: 'u', type: { type: 'intrinsic', name: 'number' } }],
          type: { type: 'intrinsic', name: 'number' },
        },
      ],
    },
  };

  it('parenthesizes a function arm of a union', () => {
    // Easing: string | ((u: number) => number)
    const t: Type = { type: 'union', types: [{ type: 'intrinsic', name: 'string' }, callback] };
    expect(text(t)).toBe('string | ((u: number) => number)');
  });

  it('parenthesizes a type operator as an array element', () => {
    // Patch.writes: readonly (keyof O)[]
    const t: Type = {
      type: 'typeOperator',
      operator: 'readonly',
      target: { type: 'array', elementType: keyof(ref('O')) },
    };
    expect(text(t)).toBe('readonly (keyof O)[]');
  });

  it('parenthesizes a union inside an intersection', () => {
    const t: Type = {
      type: 'intersection',
      types: [ref('A'), { type: 'union', types: [ref('B'), ref('C')] }],
    };
    expect(text(t)).toBe('A & (B | C)');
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
