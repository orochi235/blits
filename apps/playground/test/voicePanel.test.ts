import { configOf, keep, SCHEMA, written } from '@pg/app/VoicePanel';
import type { Voice } from '@pg/blits/composition';
import { describe, expect, it } from 'vitest';
import { comp, voice } from './helpers';

const keys: Voice['patch'] = { kind: 'keys', period: 400, stops: [] };
const wave: Voice['patch'] = {
  kind: 'wave',
  period: 400,
  shape: 'sine',
  cycles: 1,
  phase: 0,
  depth: {},
};
const config = (v: Voice, spanned = false, kept = new Map<string, number>()) =>
  configOf(v, comp([v]), spanned, kept);
const enabled = (row: string, c: ReturnType<typeof config>) => {
  const test = SCHEMA.enableIf?.get(row);
  return test === undefined || test(c);
};

describe('the voice panel', () => {
  it("offers from: 'current' only on a keys patch, which blits refuses it without, but clears one set", () => {
    expect(enabled('fromCurrent', config(voice({ id: 'a', patch: keys })))).toBe(true);
    expect(enabled('fromCurrent', config(voice({ id: 'a', patch: wave })))).toBe(false);
    const set = voice({ id: 'a', patch: wave, from: 'current' });
    expect(enabled('fromCurrent', config(set))).toBe(true);
  });

  it('offers Repeat under a span only to clear, since a span fits a voice that ends', () => {
    expect(enabled('repeat', config(voice({ id: 'a', patch: keys, loop: 2 }), true))).toBe(false);
    expect(enabled('repeat', config(voice({ id: 'a', patch: keys, loop: 2 })))).toBe(true);
    expect(enabled('repeat', config(voice({ id: 'a', patch: keys, loop: true }), true))).toBe(true);
  });

  it.each(['target', 'stagger'] as const)(
    'clears an optional %s containing only whitespace',
    (field) => {
      const v = voice({ id: 'a', patch: keys, [field]: { code: '() => 1' } });
      expect(written(v, field, '   ', new Map())[field]).toBeUndefined();
    },
  );

  it('holds the pass count while it repeats, and brings it back with Repeat off', () => {
    const kept = new Map<string, number>();
    const v = voice({ id: 'a', patch: keys, loop: 4 });
    keep(kept, v, 'repeat', true);
    const on = written(v, 'repeat', true, kept);
    expect(on.loop).toBe(true);
    expect(config(on, false, kept).passes).toBe(4);
    expect(enabled('passes', config(on, false, kept))).toBe(false);
    expect(written(on, 'repeat', false, kept).loop).toBe(4);
  });
});

it('refuses current capture on a keys voice whose blend also contains a wave', () => {
  const a = voice({ id: 'a', patch: keys, role: 'pair' });
  const b = voice({ id: 'b', patch: wave, role: 'pair' });
  const c = { ...comp([a, b]), blends: { pair: { code: '() => 1' } } };
  expect(enabled('fromCurrent', configOf(a, c, false, new Map()))).toBe(false);
});

it.each([
  { kind: 'spring', channel: 'scale', opts: {} },
  { kind: 'fn', period: 0, writes: [], at: '() => ({})' },
] satisfies Voice['patch'][])('disables the pass controls on a passless patch', (patch) => {
  for (const loop of [true, 2] as const) {
    const c = config(voice({ id: 'a', patch, loop }));
    expect(enabled('repeat', c)).toBe(false);
    expect(enabled('passes', c)).toBe(false);
  }
});
