import { describe, expect, it } from 'vitest';
import { kit, sum, vec } from '../../../src/engine/fold/channels.js';
import { mix } from '../../../src/engine/mix/mixer.js';
import { angle } from '../../../src/values/geometry/rotation.js';
import { keys } from '../../../src/values/motion/patch.js';

type Pose = { p: number[]; r: number };

const corner = [
  { at: 0, delta: { p: [0, 0] } },
  { at: 0.5, delta: { p: [10, 0] } },
  { at: 1, delta: { p: [10, 10] } },
];

const faced = (stops: typeof corner, opts = {}) =>
  keys<unknown, Pose>(1000, stops, { face: { channel: 'r', along: 'p' }, ...opts });
const r = (p: ReturnType<typeof faced>, u: number) => p.at(u, undefined, undefined as never).r;

describe('keys facing along a path', () => {
  it('turns to each straight segment’s heading, in degrees by default', () => {
    const p = faced(corner);
    expect(p.writes).toEqual(['p', 'r']);
    expect(r(p, 0.25)).toBeCloseTo(0, 9);
    expect(r(p, 0.75)).toBeCloseTo(90, 9);
    // At a stop and past the last, it keeps the way it came in; before the first, the way it leaves.
    expect(r(p, 0.5)).toBeCloseTo(0, 9);
    expect(r(p, 1)).toBeCloseTo(90, 9);
    expect(r(p, 0)).toBeCloseTo(0, 9);
  });

  it('follows a curve’s tangent through its handles', () => {
    const H = 100 * 0.5522847498;
    const p = faced([
      { at: 0, delta: { p: [100, 0] }, handles: { p: { out: [0, H] } } } as never,
      { at: 1, delta: { p: [0, 100] }, handles: { p: { in: [H, 0] } } } as never,
    ]);
    expect(r(p, 0.001)).toBeCloseTo(90, 0);
    expect(r(p, 0.5)).toBeCloseTo(135, 6);
    expect(r(p, 0.999)).toBeCloseTo(180, 0);
  });

  it('keeps the last direction where the path stands still, or the first it will have', () => {
    const held = faced([
      { at: 0, delta: { p: [0, 0] } },
      { at: 0.4, delta: { p: [10, 0] } },
      { at: 0.6, delta: { p: [10, 0] } },
      { at: 1, delta: { p: [10, 10] } },
    ]);
    expect(r(held, 0.5)).toBeCloseTo(0, 9);
    expect(r(held, 0.8)).toBeCloseTo(90, 9);
    const waits = faced([
      { at: 0, delta: { p: [5, 5] } },
      { at: 0.3, delta: { p: [5, 5] } },
      { at: 1, delta: { p: [5, 10] } },
    ]);
    expect(r(waits, 0.1)).toBeCloseTo(90, 9);
    const never = faced([
      { at: 0, delta: { p: [5, 5] } },
      { at: 1, delta: { p: [5, 5] } },
    ]);
    expect(r(never, 0.5)).toBe(0);
  });

  it('places a path-paced track by length, and an easing does not turn it', () => {
    const late = [
      { at: 0, delta: { p: [0, 0] } },
      { at: 0.9, delta: { p: [10, 0] } },
      { at: 1, delta: { p: [10, 10] } },
    ];
    expect(r(faced(late), 0.6)).toBeCloseTo(0, 9);
    // Paced, 0.6 of the way is 12 of the path's 20: on the second segment.
    expect(r(faced(late, { pace: 'path' }), 0.6)).toBeCloseTo(90, 9);
    expect(r(faced(corner, { ease: 'ease-in-out' }), 0.75)).toBeCloseTo(90, 9);
  });

  it('takes the unit of the turn its kit’s channel vouches for, and an offset in it', () => {
    const radians = angle({ turn: 2 * Math.PI });
    const p = faced(corner, { kit: { r: radians } });
    expect(r(p, 0.75)).toBeCloseTo(Math.PI / 2, 9);
    const back = keys<unknown, Pose>(1000, corner, {
      face: { channel: 'r', along: 'p', offset: 180 },
    });
    expect(r(back, 0.25)).toBeCloseTo(180, 9);
  });

  it('plays in a mix, and a copy of the patch plays by its own face', () => {
    const K = kit<Pose>({ p: vec([sum(), sum()]), r: sum() });
    const m = mix<string, Pose>(K);
    m.sync(0);
    m.cue({ patch: faced(corner), subjects: ['a'], loop: false });
    m.sync(750);
    expect(m.probe('a').r).toBeCloseTo(90, 9);
    const copy = { ...faced(corner), face: { channel: 'r', along: 'p', offset: 90 } } as never;
    m.cue({ patch: copy, subjects: ['b'], loop: false });
    m.sync(1000);
    expect(m.probe('b').r).toBeCloseTo(90, 9);
  });

  it('throws on stops it cannot follow', () => {
    expect(() =>
      keys<unknown, Pose>(1000, [{ at: 0, delta: { p: [0, 0], r: 1 } }], {
        face: { channel: 'r', along: 'p' },
      }),
    ).toThrow(/keys r, which face writes/);
    expect(() =>
      keys<unknown, Pose>(1000, [{ at: 0, delta: { p: [0, 0, 0] } }], {
        face: { channel: 'r', along: 'p' },
      }),
    ).toThrow(/no \[x, y\]/);
    expect(() =>
      keys<unknown, Pose>(1000, corner, { face: { channel: 'p' as never, along: 'p' } }),
    ).toThrow(RangeError);
    expect(() =>
      keys<unknown, Pose>(1000, corner, { face: { channel: 'r', along: 'q' as never } }),
    ).toThrow(/which no stop keys/);
  });

  it('holds a copy’s face to what keys takes, at cue and at a call', () => {
    type P = Pose & { q: number[] };
    const p = keys<string, P>(1000, corner);
    const along = { ...p, writes: ['p', 'r'], face: { channel: 'r', along: 'q' } } as const;
    const unlisted = { ...p, face: { channel: 'r', along: 'p' } } as const;
    const m = mix<string, P>(kit<P>({ p: vec([sum(), sum()]), q: vec([sum(), sum()]), r: sum() }));
    for (const [copy, says] of [
      [along, /face follows q, which no stop keys/],
      [unlisted, /face needs r in the patch's writes/],
      [{ ...along, writes: ['r'], face: { channel: 'r', along: 'p' } } as const, /needs p in the/],
    ] as const) {
      expect(() => m.cue({ patch: copy })).toThrow(says);
      expect(() => copy.at(0.5, 'a', undefined as never)).toThrow(says);
    }
    m.cue({ patch: { ...unlisted, writes: ['p', 'r'] }, start: 0 });
    m.sync(750);
    expect(m.probe('a').r).toBeCloseTo(90, 9);
  });
});
