import { compile } from '@pg/blits/compile';
import type { Composition, PatchSource } from '@pg/blits/composition';
import { Player } from '@pg/blits/player';
import { describe, expect, it } from 'vitest';
import { comp, step, subjects, voice } from './helpers';

const playerOf = (c: Composition) =>
  new Player((listed) => compile(c, subjects, { solos: true, listed }), subjects, {
    levels: c.levels,
    listed: false,
  });

const motion = (patch: unknown) => comp([voice({ id: 'a', patch: patch as PatchSource })]);

describe('a color tween whose ms fails', () => {
  const to = [0.7, 0.1, 0, 1];
  it.each([
    ['throws', '() => { throw 1 }'],
    ['gives 0', '() => 0'],
  ])('when it %s, takes a frame and lands on its to', (_, code) => {
    const p = playerOf(
      motion({ kind: 'tween', channel: 'color', opts: { from: [0.5, 0, 0, 1], to, ms: { code } } }),
    );
    step(p, 10);
    expect(p.built.errors).toEqual([]);
    expect(p.built.faults.get('a')?.count).toBeGreaterThan(0);
    const color = p.built.mix.probe(subjects[0] as (typeof subjects)[0]).color as number[];
    for (const [i, x] of to.entries()) expect(color[i]).toBeCloseTo(x, 5);
  });
});

describe('a sparse vector', () => {
  it('counts as a fault from a motion option and from an fn patch', () => {
    const p = playerOf(
      comp([
        voice({
          id: 'a',
          patch: {
            kind: 'tween',
            channel: 'offset',
            opts: { from: [0, 0], to: { code: '() => Array(2)' }, ms: 100 },
          } as PatchSource,
        }),
        voice({
          id: 'b',
          patch: {
            kind: 'fn',
            period: 1000,
            writes: ['offset'],
            at: '() => ({ offset: Array(2) })',
          } as PatchSource,
        }),
      ]),
    );
    step(p, 10);
    expect(p.built.faults.get('a')?.first).toBe('opts.to takes 2 numbers');
    expect(p.built.faults.get('b')?.first).toBe('at offset takes 2 numbers');
    expect(
      p.built.mix.probe(subjects[0] as (typeof subjects)[0]).offset?.every(Number.isFinite),
    ).toBe(true);
  });
});

describe('a target expression', () => {
  it('that answers other than true or false counts a fault and leaves the subject out', () => {
    const p = playerOf(
      comp([
        voice({
          id: 'a',
          target: { code: "() => 'false'" },
          patch: { kind: 'fn', period: 1000, writes: ['glow'], at: '() => ({ glow: 1 })' },
        }),
      ]),
    );
    step(p, 10);
    expect(p.built.faults.get('a')?.first).toBe('target takes true or false');
    expect(p.built.mix.probe(subjects[0] as (typeof subjects)[0]).glow).toBe(0);
  });
});

describe("a glide's bounds", () => {
  const glider = (bounds: unknown) =>
    playerOf(motion({ kind: 'glide', channel: 'scale', opts: { from: 1, velocity: 2, bounds } }));

  it('takes a [min, max] pair', () => {
    const p = glider([0, 2]);
    expect(p.built.errors).toEqual([]);
    expect(p.built.handles.has('a')).toBe(true);
  });

  it('refuses reversed bounds on any axis', () => {
    expect(glider([2, 0]).built.errors).toMatchObject([{ voice: 'a', field: 'opts.bounds' }]);
    const p = playerOf(
      motion({
        kind: 'glide',
        channel: 'offset',
        opts: {
          from: [0, 0],
          bounds: [
            [0, 10],
            [10, 0],
          ],
        },
      }),
    );
    expect(p.built.errors).toMatchObject([{ voice: 'a', field: 'opts.bounds' }]);
  });

  it('refuses a single number', () => {
    expect(glider(2).built.errors).toMatchObject([{ voice: 'a', field: 'opts.bounds' }]);
  });
});

it.each(['undefined', 'true', 'Symbol()'])('faults and rests when weight returns %s', (value) => {
  const p = playerOf(
    comp([
      voice({
        id: 'a',
        weight: { code: `() => ${value}` },
        patch: { kind: 'fn', period: 1000, writes: ['glow'], at: '() => ({ glow: 1 })' },
      }),
    ]),
  );
  step(p, 2);
  expect(p.built.faults.get('a')?.first).toBe('weight takes a number');
  expect(p.built.mix.probe(subjects[0] as (typeof subjects)[0]).glow).toBe(0);
});

it.each([
  ['spring', { to: 1, dampng: 2 }, 'dampng'],
  ['glide', { from: 1, to: 2 }, 'to'],
  ['tween', { from: 1, to: 2, ms: 100, velocity: 2 }, 'velocity'],
])('refuses options the %s constructor does not read', (kind, opts, key) => {
  const p = playerOf(motion({ kind, channel: 'scale', opts }));
  expect(p.built.errors).toMatchObject([{ voice: 'a', field: `opts.${key}` }]);
});

it.each([
  ['turn', 0, 2, '(s) => [-1, 1 + s.col]'],
  ['offset', [0, 0], [2, 2], '(s) => [[-1, -1], [1 + s.col, 2]]'],
])('compiles per-subject bounds for %s', (channel, from, velocity, code) => {
  const p = playerOf(
    motion({ kind: 'glide', channel, opts: { from, velocity, bounds: { code } } }),
  );
  step(p, 10);
  expect(p.built.errors).toEqual([]);
  expect(p.built.handles.has('a')).toBe(true);
  expect(p.built.faults.get('a')?.count ?? 0).toBe(0);
});
