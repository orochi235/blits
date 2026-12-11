import { describe, expect, it } from 'vitest';
import { kit, sum, vec } from '../../../src/engine/fold/channels.js';
import { mix } from '../../../src/engine/mix/mixer.js';
import type { Mixer } from '../../../src/engine/mix/types.js';
import { keysPack } from '../../../src/gpu/runners/keys-pack.js';
import { evalKeys, keys } from '../../../src/values/motion/patch.js';

type Pose = { p: number[] };

/** A quarter circle of radius 100 as one cubic, by the usual 0.5523 handle length. */
const H = 100 * 0.5522847498;
const quarter = [
  { at: 0, delta: { p: [100, 0] }, handles: { p: { out: [0, H] } } },
  { at: 1, delta: { p: [0, 100] }, handles: { p: { in: [H, 0] } } },
];

const at = (u: number, opts = {}) => evalKeys<Pose>(quarter, ['p'], u, 1000, opts).p as number[];
const radius = (v: number[]) => Math.hypot(v[0] as number, v[1] as number);

describe('keys traveling a path', () => {
  it('follows a cubic through its handles rather than the straight line', () => {
    const mid = at(0.5);
    // The straight line's midpoint is (50, 50), radius 70.7; the arc's stays near 100.
    expect(radius(mid)).toBeCloseTo(100, 1);
    expect(mid[0]).toBeCloseTo(mid[1] as number, 9);
    expect(at(0)).toEqual([100, 0]);
    expect(at(1)).toEqual([0, 100]);
  });

  it('runs straight where a segment has no handles', () => {
    const line = evalKeys<Pose>(
      [
        { at: 0, delta: { p: [0, 0] } },
        { at: 0.5, delta: { p: [10, 0] }, handles: { p: { out: [0, 5] } } },
        { at: 1, delta: { p: [10, 10] } },
      ],
      ['p'],
      0.25,
      1000,
      {},
    ).p;
    expect(line).toEqual([5, 0]);
  });

  it("under 'stop' pace covers equal distance in equal time along a curve", () => {
    // Handles of unequal length make the curve's own parameter run fast at one end.
    const lopsided = [
      { at: 0, delta: { p: [0, 0] }, handles: { p: { out: [90, 0] } } },
      { at: 1, delta: { p: [100, 0] }, handles: { p: { in: [-1, 0] } } },
    ];
    const read = (u: number, pace?: 'stop') =>
      (evalKeys<Pose>(lopsided, ['p'], u, 1000, { pace }).p as number[])[0] as number;
    expect(Math.abs(read(0.25) - 25)).toBeGreaterThan(5);
    for (const u of [0.1, 0.25, 0.5, 0.75, 0.9]) expect(read(u, 'stop')).toBeCloseTo(100 * u, 1);
  });

  it("under 'path' pace ignores the inner stops' phases and keeps one speed", () => {
    const stops = [
      { at: 0, delta: { p: [0, 0] } },
      { at: 0.1, delta: { p: [30, 0] } },
      { at: 1, delta: { p: [30, 10] } },
    ];
    const read = (u: number) => evalKeys<Pose>(stops, ['p'], u, 1000, { pace: 'path' }).p;
    // 40 units in all: a quarter of the time covers 10 of them, three quarters 30.
    expect(read(0.25)).toEqual([10, 0]);
    expect(read(0.75)).toEqual([30, 0]);
    expect(read(0.875)).toEqual([30, 5]);
  });

  it('plays the same through a mix, off lanes and off the GPU', () => {
    const p = keys<object, Pose>(1000, quarter);
    expect(keysPack(p, new Map())).toEqual({ why: 'p travels a path' });
    const m = mix<object, Pose>(kit({ p: vec([sum(), sum()]) }), { lanes: true }) as Mixer<
      object,
      Pose
    >;
    m.sync(0);
    m.cue({ patch: p });
    m.sync(500);
    const pose = m.probe({});
    expect(pose.p?.[0]).toBeCloseTo(at(0.5)[0] as number, 9);
    expect(m.cued.find((v) => v.state === 'live')?.offLane).toBe('path');
  });

  it('carries its handles and pace onto a copy of the patch', () => {
    const p = keys<object, Pose>(1000, quarter, { pace: 'stop' });
    expect(p.pace).toBe('stop');
    expect(p.keys?.[0]?.handles).toEqual({ p: { out: [0, H] } });
    const copy = { ...p, duration: 2000 };
    expect(copy.at(0.5, {}, {} as never).p).toEqual(p.at(0.5, {}, {} as never).p);
  });
});
