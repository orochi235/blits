import { describe, expect, it, vi } from 'vitest';
import { entries, type Row } from './entries';
import type { Tok } from './print';

const fixture = vi.hoisted(() => {
  const category = (word: string) => ({
    summary: [],
    blockTags: [{ tag: '@category', content: [{ kind: 'text', text: word }] }],
  });
  const num = { type: 'intrinsic', name: 'number' };
  return [
    {
      // color(opts?) and color(channel, opts?)
      id: 1,
      name: 'color',
      kind: 64,
      signatures: [
        {
          name: 'color',
          comment: category('channel'),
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
          comment: category('channel'),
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
              comment: { summary: [], blockTags: [{ tag: '@deprecated', content: [] }] },
              parameters: [{ name: 'cell', type: num }],
              type: num,
            },
          ],
        },
      ],
    },
  ];
});

vi.mock('./typedoc', async () => ({
  ...(await import('./schema')),
  exports: fixture,
  exported: new Set(fixture.map((n) => n.name)),
}));

const text = (ts: Tok[]) => ts.map((t) => t.text).join('');
const named = (name: string) => entries.find((e) => e.name === name);
const brief = (r: Row) => ({ name: r.name, type: text(r.type), deprecated: r.deprecated });

describe('entries', () => {
  it("prints every overload of a function and tables each overload's parameters once", () => {
    const color = named('color');
    expect(text(color?.signature ?? [])).toBe(
      'function color(opts?: unknown): number\nfunction color(channel: number, opts?: unknown): number',
    );
    expect(color?.params.map((r) => r.name)).toEqual(['opts?', 'channel']);
  });

  it('gives each overload of a method its own row, with its own deprecation', () => {
    expect(named('Mix')?.members.map(brief)).toEqual([
      { name: 'plot', type: '(opts: number) => number', deprecated: false },
      { name: 'plot', type: '(cell: number) => number', deprecated: true },
    ]);
  });
});
