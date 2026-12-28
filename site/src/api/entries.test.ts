import { describe, expect, it, vi } from 'vitest';
import { fencedCode, listItems } from './blocks';
import { entries, paragraphs, type Row } from './entries';
import { hrefForLink, target } from './links';
import type { Tok } from './print';

const fixture = vi.hoisted(() => {
  const category = (word: string) => ({
    summary: [],
    blockTags: [{ tag: '@category', content: [{ kind: 'text', text: word }] }],
  });
  const num = { type: 'intrinsic', name: 'number' };
  const field = (id: number, name: string, summary?: string) => ({
    id,
    name,
    kind: 1024,
    type: num,
    ...(summary === undefined ? {} : { comment: { summary: [{ kind: 'text', text: summary }] } }),
  });
  const fields = (id: number, children: ReturnType<typeof field>[]) => ({
    type: 'reflection',
    declaration: { id, name: '__type', kind: 65536, children },
  });
  return [
    {
      id: 1100,
      name: 'Options',
      kind: 2097152,
      comment: category('mix'),
      type: {
        type: 'union',
        types: [
          fields(1101, [field(1102, 'role', 'Reads a role.'), field(1103, 'excluded')]),
          fields(1104, [field(1105, 'role', 'Reads the top role.')]),
          fields(1106, [field(1107, 'role', 'Reads a role.')]),
          { type: 'reference', name: 'Extra', target: 1110 },
        ],
      },
    },
    {
      id: 1110,
      name: 'Extra',
      kind: 2097152,
      comment: category('mix'),
      type: {
        type: 'intersection',
        types: [fields(1111, [field(1112, 'weight', 'Reports a weight.')])],
      },
    },
    {
      // color(opts?) and color(channel, opts?)
      id: 1,
      name: 'color',
      kind: 64,
      signatures: [
        {
          name: 'color',
          comment: {
            ...category('channel'),
            summary: [
              { kind: 'text', text: 'Makes a color.' },
              { kind: 'code', text: '`channel`' },
            ],
          },
          parameters: [
            {
              name: 'opts',
              flags: { isOptional: true },
              comment: { summary: [{ kind: 'text', text: 'Options.' }] },
            },
          ],
          type: num,
        },
        {
          name: 'color',
          comment: {
            ...category('channel'),
            summary: [
              { kind: 'text', text: 'Wraps a channel.' },
              { kind: 'code', text: '`channel`' },
            ],
            blockTags: [
              ...category('channel').blockTags,
              { tag: '@deprecated', content: [{ kind: 'text', text: 'Use a rule.' }] },
            ],
          },
          parameters: [
            {
              name: 'channel',
              type: num,
              comment: { summary: [{ kind: 'text', text: 'The channel.' }] },
            },
            {
              name: 'opts',
              flags: { isOptional: true },
              comment: { summary: [{ kind: 'text', text: 'Options.' }] },
            },
          ],
          type: num,
        },
      ],
    },
    {
      // Mix.plot, whose second overload is deprecated
      id: 2,
      name: 'Mix',
      kind: 256,
      comment: category('mix'),
      children: [
        {
          id: 3,
          name: 'plot',
          kind: 2048,
          signatures: [
            { name: 'plot', parameters: [{ name: 'opts', type: num }], type: num },
            {
              name: 'plot',
              comment: {
                summary: [],
                blockTags: [
                  {
                    tag: '@deprecated',
                    content: [{ kind: 'text', text: 'Pass the cell in opts.' }],
                  },
                ],
              },
              parameters: [{ name: 'cell', type: num }],
              type: num,
            },
          ],
        },
      ],
    },
    {
      // tween(opts), documenting both the object and its field
      id: 8,
      name: 'tween',
      kind: 64,
      signatures: [
        {
          name: 'tween',
          comment: category('voice'),
          parameters: [
            {
              name: 'opts',
              comment: { summary: [{ kind: 'text', text: 'How the tween runs.' }] },
              type: {
                type: 'reflection',
                declaration: {
                  id: 9,
                  name: '__type',
                  kind: 65536,
                  children: [
                    {
                      id: 10,
                      name: 'span',
                      kind: 1024,
                      type: num,
                      comment: { summary: [{ kind: 'text', text: 'Its length.' }] },
                    },
                  ],
                },
              },
            },
            {
              name: 'other',
              type: {
                type: 'reflection',
                declaration: {
                  id: 11,
                  name: '__type',
                  kind: 65536,
                  children: [{ id: 12, name: 'span', kind: 1024, type: num }],
                },
              },
            },
          ],
          type: num,
        },
      ],
    },
    {
      // Signal<I>, whose call lives in its signatures, not its children
      id: 4,
      name: 'Signal',
      kind: 256,
      comment: { ...category('signal'), summary: [{ kind: 'text', text: 'A voice weight.' }] },
      typeParameters: [{ name: 'I' }],
      signatures: [
        {
          name: 'Signal',
          comment: { summary: [{ kind: 'text', text: 'Reads the voice settings.' }] },
          parameters: [{ name: 'subject', type: { type: 'reference', name: 'I' } }],
          type: num,
        },
      ],
      children: [{ id: 5, name: 'input', kind: 1024, type: num }],
    },
    {
      id: 13,
      name: 'Factory',
      kind: 256,
      comment: category('mix'),
      children: [
        {
          id: 14,
          name: 'constructor',
          kind: 512,
          signatures: [{ name: 'new Factory', type: { type: 'reference', name: 'Mix' } }],
        },
      ],
    },
    {
      // HistoryMiss, a class whose constructor takes documented arguments
      id: 6,
      name: 'HistoryMiss',
      kind: 128,
      comment: category('mix'),
      children: [
        {
          id: 7,
          name: 'constructor',
          kind: 512,
          signatures: [
            {
              name: 'HistoryMiss',
              parameters: [
                {
                  name: 'mix',
                  type: { type: 'intrinsic', name: 'string' },
                  comment: { summary: [{ kind: 'text', text: 'The mix.' }] },
                },
                { name: 'at', type: num },
              ],
              type: { type: 'reference', name: 'HistoryMiss' },
            },
          ],
        },
      ],
    },
    {
      id: 1001,
      name: 'mode',
      kind: 64,
      comment: category('channel'),
      signatures: [
        {
          name: 'mode',
          parameters: [
            {
              name: 'opts',
              type: num,
              comment: { summary: [{ kind: 'text', text: 'Numeric options.' }] },
            },
          ],
        },
        {
          name: 'mode',
          parameters: [
            {
              name: 'opts',
              type: { type: 'intrinsic', name: 'string' },
              comment: { summary: [{ kind: 'text', text: 'Color options.' }] },
            },
          ],
        },
      ],
    },
    {
      id: 1002,
      name: 'LAYER',
      kind: 32,
      comment: category('channel'),
      type: {
        type: 'reflection',
        declaration: {
          id: 1003,
          children: [{ id: 1004, name: 'mix', kind: 1024, type: { type: 'literal', value: 0 } }],
        },
      },
    },
    {
      id: 1005,
      name: 'Base',
      kind: 256,
      comment: category('mix'),
      children: [
        {
          id: 1006,
          name: 'read',
          kind: 2048,
          signatures: [{ name: 'read', type: { type: 'reference', name: 'T' } }],
        },
      ],
    },
    {
      id: 1007,
      name: 'Derived',
      kind: 256,
      comment: category('mix'),
      children: [
        {
          id: 1008,
          name: 'read',
          kind: 2048,
          inheritedFrom: { target: 1006 },
          signatures: [{ name: 'read', type: num }],
        },
      ],
    },
  ];
});

vi.mock('./typedoc', async () => ({
  ...(await import('./schema')),
  exports: fixture,
  exported: new Set(fixture.map((n) => n.name)),
  exportedIds: new Set(fixture.map((n) => n.id)),
}));

const text = (ts: Tok[]) => ts.map((t) => t.text).join('');
const named = (name: string) => entries.find((e) => e.name === name);
const brief = (r: Row) => ({ name: r.name, type: text(r.type), deprecated: r.deprecated });

describe('entries', () => {
  it('tables documented inline fields of aliases without following references', () => {
    expect(named('Options')?.members.map((r) => [r.key, r.doc.flat()[0]?.text])).toEqual([
      ['role', 'Reads a role.'],
      ['role', 'Reads the top role.'],
    ]);
    expect(named('Extra')?.members.map((r) => r.key)).toEqual(['weight']);
    expect(target('Options.role')?.anchor).toBe('api-Options.role');
    expect(hrefForLink(1107, 'reference', '/')).toBe('#api-Options.role');
  });

  it('keeps parameter names scoped to the signature comment', () => {
    const color = named('color');
    expect(color?.overloads?.[1]?.doc[0]?.[1]).toMatchObject({
      text: '`channel`',
      parameter: true,
    });
    expect(color?.overloads?.[0]?.doc[0]?.[1]).toEqual({ kind: 'code', text: '`channel`' });
  });

  it("prints every overload of a function and tables each overload's parameters once", () => {
    const color = named('color');
    expect(text(color?.signature ?? [])).toBe(
      'function color(opts?: unknown): number\nfunction color(channel: number, opts?: unknown): number',
    );
    expect(color?.params.map((r) => r.name)).toEqual(['opts?', 'channel']);
  });

  it('attaches prose and deprecation to the overload each comment describes', () => {
    const color = named('color');
    expect(color?.doc).toEqual([]);
    expect(color?.deprecated).toBe(false);
    expect(
      color?.overloads?.map((o) => [
        o.doc.flat()[0]?.text,
        o.deprecated,
        o.deprecation.flat()[0]?.text,
      ]),
    ).toEqual([
      ['Makes a color.', false, undefined],
      ['Wraps a channel.', true, 'Use a rule.'],
    ]);
  });

  it('gives each overload of a method its own row, with its own deprecation', () => {
    expect(named('Mix')?.members.map(brief)).toEqual([
      { name: 'plot', type: '(opts: number) => number', deprecated: false },
      { name: 'plot', type: '(cell: number) => number', deprecated: true },
    ]);
  });
});

describe('class and interface entries', () => {
  it("prints an interface's call signatures", () => {
    expect(text(named('Signal')?.signature ?? [])).toBe(
      'interface Signal<I> {\n  (subject: I): number;\n}',
    );
  });

  it('keeps both the interface contract and its call documentation', () => {
    expect(
      named('Signal')
        ?.doc.flat()
        .map(({ text }) => text),
    ).toEqual(['A voice weight.', 'Reads the voice settings.']);
  });

  it('prints an interface construct signature', () => {
    expect(text(named('Factory')?.signature ?? [])).toBe('interface Factory {\n  new (): Mix;\n}');
  });

  it("prints a class's constructor and tables its documented arguments", () => {
    const miss = named('HistoryMiss');
    expect(text(miss?.signature ?? [])).toBe(
      'class HistoryMiss {\n  constructor(mix: string, at: number);\n}',
    );
    expect(miss?.params.map((r) => r.name)).toEqual(['mix']);
  });
});

describe('paragraphs', () => {
  it('splits at a blank line that holds only indentation', () => {
    expect(paragraphs([{ kind: 'text', text: 'First.\n  \nSecond.' }])).toEqual([
      [{ kind: 'text', text: 'First.' }],
      [{ kind: 'text', text: 'Second.' }],
    ]);
  });
});

describe('deprecations', () => {
  it("keeps a deprecated row's guidance", () => {
    expect(named('Mix')?.members[1]?.deprecation).toEqual([
      [{ kind: 'text', text: 'Pass the cell in opts.' }],
    ]);
    expect(named('Mix')?.members[0]?.deprecation).toEqual([]);
  });
});

describe('parameter tables', () => {
  it("keeps an inline object parameter's own doc above its fields", () => {
    const rows = named('tween')?.params ?? [];
    expect(rows.map((r) => r.name)).toEqual(['opts', 'opts.span', 'other.span']);
    expect(rows.map((r) => r.key)).toEqual([undefined, 'opts.span', 'other.span']);
    expect(rows[0]?.doc).toEqual([[{ kind: 'text', text: 'How the tween runs.' }]]);
  });
});

describe('documentation blocks and links', () => {
  it.each(['c++', 'shell-session', 'ts title="foo"'])(
    'strips the full fence info string %s',
    (language) => {
      expect(fencedCode([{ kind: 'code', text: `\`\`\`${language}\n  body\n\`\`\`` }])).toBe(
        '  body',
      );
    },
  );

  it('renders list items without losing wrapped prose or code spans', () => {
    const code = { kind: 'code', text: '`v`' } as const;
    expect(
      listItems([
        { kind: 'text', text: '- First ' },
        code,
        { kind: 'text', text: '\n  continuation\n- Second' },
      ]),
    ).toEqual([
      [{ kind: 'text', text: 'First ' }, code, { kind: 'text', text: '\n  continuation' }],
      [{ kind: 'text', text: 'Second' }],
    ]);
  });

  it('omits explicit links to the anchor being described', () => {
    const mixId = fixture.find((entry) => entry.name === 'Mix')?.id as number;
    expect(hrefForLink(mixId, 'reference', '/', 'api-Mix')).toBeUndefined();
    expect(hrefForLink(mixId, 'reference', '/', 'api-Other')).toBe('#api-Mix');
    expect(hrefForLink('#api-Mix', 'reference', '/', 'api-Mix')).toBeUndefined();
  });
});

it('tables different contracts for the same parameter at their overloads', () => {
  const mode = named('mode');
  expect(mode?.params).toEqual([]);
  expect(mode?.overloads?.map((o) => o.params.map(brief))).toEqual([
    [{ name: 'opts', type: 'number', deprecated: false }],
    [{ name: 'opts', type: 'string', deprecated: false }],
  ]);
});

it('links a constant property and a specialized inherited member to their own rows', () => {
  expect(target('LAYER.mix')?.anchor).toBe('api-LAYER.mix');
  expect(named('Derived')?.members.map(brief)).toEqual([
    { name: 'read', type: '() => number', deprecated: false },
  ]);
  expect(target('Derived.read')?.anchor).toBe('api-Derived.read');
});
