import { flowOf } from '@pg/blits/flow';
import crossfade from '@pg/blits/presets/crossfade';
import staggerWave from '@pg/blits/presets/stagger-wave';
import { delaysOf, stampDelays, stampWeights } from '@pg/blits/stamps';
import { describe, expect, it } from 'vitest';

describe('delaysOf', () => {
  it("gives each subject its stagger, in the stage's order and shape", () => {
    const c = { ...staggerWave, stage: { kind: 'dots' as const, cols: 3, rows: 2 } };
    expect(delaysOf(c, '(s) => s.col * 90 + s.row * 30')).toEqual({
      cols: 3,
      rows: 2,
      values: [0, 90, 180, 30, 120, 210],
    });
  });

  it('gives a subject the expression throws on what the mix does, and gives up on one that does not compile', () => {
    const c = { ...staggerWave, stage: { kind: 'letters' as const, text: 'ab' } };
    expect(delaysOf(c, '(s) => { if (s.index) throw 1; return 5; }')?.values).toEqual([5, 0]);
    expect(delaysOf(c, '(s) => s.col *')).toBeNull();
  });
});

describe('stampWeights', () => {
  it('stamps a channel at its strongest valid weight when another voice on it reads NaN', () => {
    const weights = new Map([
      ['warm', Number.NaN],
      ['cool', 1],
    ]);
    const scale = stampWeights(flowOf(crossfade), weights).nodes.find((n) => n.id === 'ch:scale');
    expect(scale?.stampWeight).toBe(1);
  });
});

describe('stampDelays', () => {
  it("draws a stagger step as its stage, with the delays' spread beside it", () => {
    const flow = stampDelays(flowOf(staggerWave), staggerWave);
    const step = flow.nodes.find((n) => n.kind === 'step' && n.label === 'stagger');
    const { cols, rows } = staggerWave.stage as { cols: number; rows: number };
    expect(step?.grid?.values).toHaveLength(cols * rows);
    expect(step?.params).toContainEqual(['spread', expect.stringMatching(/^0 ms–\d+ ms$/)]);
  });
});

it('previews pointer-dependent staggers and targets on the actual plotted subjects', () => {
  const c = {
    ...staggerWave,
    stage: { kind: 'dots' as const, cols: 3, rows: 1 },
    voices: staggerWave.voices.map((v) => ({
      ...v,
      stagger: { code: 's => 100 * around(1)(s)' },
    })),
  };
  const stamped = stampDelays(flowOf(c), c);
  expect(
    stamped.nodes.find((n) => n.kind === 'step' && n.label === 'stagger')?.grid?.values,
  ).toEqual([0, 100, 0]);
  const noPointer = { ...c, voices: staggerWave.voices };
  expect(
    delaysOf(noPointer, '() => 100', { target: { code: 's => around(1)(s) > 0' } })?.values,
  ).toEqual([NaN, 100, NaN]);
});

it('replaces the old spread when stamping delays again', () => {
  const flow = stampDelays(flowOf(staggerWave), staggerWave);
  const next = {
    ...staggerWave,
    voices: staggerWave.voices.map((v) => ({ ...v, stagger: { code: 's => s.col * 10' } })),
  };
  const step = stampDelays(flow, next).nodes.find(
    (n) => n.kind === 'step' && n.label === 'stagger',
  );
  expect(step?.params?.filter(([name]) => name === 'spread')).toEqual([['spread', '0 ms–110 ms']]);
});

it('clears stale delay data when the replacement stagger cannot compile', () => {
  const flow = stampDelays(flowOf(staggerWave), staggerWave);
  const next = {
    ...staggerWave,
    voices: staggerWave.voices.map((v) => ({ ...v, stagger: { code: 's =>' } })),
  };
  const step = stampDelays(flow, next).nodes.find(
    (n) => n.kind === 'step' && n.label === 'stagger',
  );
  expect(step).toBeDefined();
  expect(step?.grid).toBeUndefined();
  expect(step?.params?.some(([name]) => name === 'spread')).not.toBe(true);
});
