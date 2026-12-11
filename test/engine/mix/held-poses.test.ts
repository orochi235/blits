import { describe, expect, it } from 'vitest';
import { kit, level, mix, patch, sum } from '../../../src/index.js';
import type { Signal } from '../../../src/types.js';

type Dot = { id: number; k: number };
type Pose = { x: number };
const K = kit<Pose>({ x: sum() });
/** Writes the subject's `k`, which a host changes and then touches. */
const field = patch<Dot, Pose>(1e9, (_p, s) => ({ x: s.k }), { writes: ['x'] });

describe.each([true, false])('a pose on a frame the grid holds (lanes %s)', (lanes) => {
  it('is a copy the host may edit', () => {
    const dot = { id: 0, k: 2 };
    const m = mix<Dot, Pose>(K, { grid: 100, lanes });
    m.cue({ patch: field });
    m.sync(0);
    m.probe(dot).x = 99;
    m.sync(50);
    expect(m.probe(dot).x).toBe(2);
    const into = { x: 7 };
    expect(m.probe(dot, into)).toBe(into);
    expect(into.x).toBe(2);
  });

  it('follows a touch, a level set, and a cue made while the grid holds', () => {
    const dot = { id: 0, k: 2 };
    const m = mix<Dot, Pose>(K, { grid: 100, lanes });
    const lvl = level<Dot>(1);
    m.cue({ patch: field, weight: lvl });
    m.sync(0);
    expect(m.probe(dot).x).toBe(2);
    dot.k = 3;
    m.touch(dot);
    m.sync(20);
    expect(m.probe(dot).x).toBe(3);
    lvl.set(0.5);
    m.sync(40);
    expect(m.probe(dot).x).toBe(1.5);
    m.cue({ patch: field });
    m.sync(60);
    expect(m.probe(dot).x).toBe(4.5);
  });

  it('reads again an input signal that does not report its changes', () => {
    const dot = { id: 0, k: 2 };
    const m = mix<Dot, Pose>(K, { grid: 100, lanes });
    let w = 1;
    const unheard = Object.assign(() => w, { input: true }) as unknown as Signal<Dot>;
    m.cue({ patch: field, weight: unheard });
    m.sync(0);
    expect(m.probe(dot).x).toBe(2);
    w = 0.5;
    m.sync(50);
    expect(m.probe(dot).x).toBe(1);
  });
});
