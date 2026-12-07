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
    const color = p.built.mix.probe(subjects[0] as (typeof subjects)[0]).color;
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
      p.built.mix.probe(subjects[0] as (typeof subjects)[0]).offset.every(Number.isFinite),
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
