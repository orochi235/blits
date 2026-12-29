import { describe, expect, it } from 'vitest';
import { kit, last, sum, vec } from '../../../src/engine/fold/channels.js';
import { mix } from '../../../src/engine/mix/mixer.js';
import { angle } from '../../../src/values/geometry/rotation.js';
import { builtOf, keys, readKeys } from '../../../src/values/motion/patch.js';

type Pose = { p: number[]; r: number };

const corner = [
  { at: 0, delta: { p: [0, 0] } },
  { at: 0.5, delta: { p: [10, 0] } },
  { at: 1, delta: { p: [10, 10] } },
];

const faced = (stops: Parameters<typeof keys<unknown, Pose>>[1], opts = {}) =>
  keys<unknown, Pose>(1000, stops, { face: { channel: 'r', along: 'p' }, ...opts });
const r = (p: ReturnType<typeof faced>, u: number) =>
  p.at(u, undefined, undefined as never).r as number;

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

  /** The angle at each phase, read alone and through a mix, which must agree. */
  const both = (p: ReturnType<typeof faced>, phases: number[]) => {
    const m = mix<string, Pose>(kit<Pose>({ p: vec([sum(), sum()]), r: sum() }));
    m.cue({ patch: p, start: 0, loop: false, freeze: 'after' });
    return phases.map((u) => {
      m.sync(u * 1000);
      expect(m.probe('a').r).toBeCloseTo(r(p, u), 6);
      return r(p, u);
    });
  };
  const close = (got: number[], want: number[]) =>
    got.forEach((x, i) => {
      expect(x, `reading ${i}`).toBeCloseTo(want[i] as number, 3);
    });

  it('follows the way an interpolator takes the track', () => {
    const arc = (a: number[], b: number[], u: number) => [
      (a[0] as number) + ((b[0] as number) - (a[0] as number)) * u,
      40 * u * (1 - u),
    ];
    const deg = (y: number, x: number) => (Math.atan2(y, x) * 180) / Math.PI;
    const line = [corner[0], { at: 1, delta: { p: [10, 0] } }] as typeof corner;
    const p = faced(line, { lerpBy: (c: string) => (c === 'p' ? arc : undefined) });
    close(both(p, [0, 0.25, 0.5, 1]), [deg(40, 10), deg(20, 10), 0, deg(-40, 10)]);
    // Straight up and back: at the top it keeps the way it came.
    const up = [corner[0], { at: 1, delta: { p: [0, 0] } }] as typeof corner;
    const hop = faced(up, { lerpBy: (c: string) => (c === 'p' ? arc : undefined) });
    close(both(hop, [0.2, 0.5, 0.8]), [90, 90, -90]);
    // And the channel's own lerp, which a mix hands it.
    const turning = kit<Pose>({ p: vec([angle(), angle()]), r: sum() });
    const m = mix<string, Pose>(turning);
    const wraps = [
      { at: 0, delta: { p: [350, 0] } },
      { at: 1, delta: { p: [10, 0] } },
    ];
    m.cue({ patch: faced(wraps), start: 0 });
    m.sync(500);
    expect(m.probe('a').r).toBeCloseTo(0, 6);
    expect(r(faced(wraps, { kit: turning }), 0.5)).toBeCloseTo(0, 6);
  });

  it('keeps at a stop the heading its easing had brought it to', () => {
    const H = 100 * 0.5522847498;
    const quarter = [
      { at: 0, delta: { p: [100, 0] }, handles: { p: { out: [0, H] } } },
      {
        at: 0.5,
        delta: { p: [0, 100] },
        handles: { p: { in: [H, 0] } },
        ease: { linear: [0, 0.5] },
      },
      { at: 1, delta: { p: [0, 100] } },
    ] as unknown as typeof corner;
    close(both(faced(quarter), [0.4999999, 0.5, 0.75]), [135, 135, 135]);
    const paced = { pace: 'path', ease: { linear: [0.25, 0.4] } };
    close(both(faced(corner, paced), [0, 0.9, 1]), [0, 0, 0]);
  });

  it('keeps the way it came through a moment’s standstill inside a curve', () => {
    const back = [
      { at: 0, delta: { p: [0, 0] }, handles: { p: { out: [20, 0] } } },
      { at: 1, delta: { p: [10, 0] }, handles: { p: { in: [0, 0] } } },
    ] as unknown as typeof corner;
    close(both(faced(back), [0.4, 0.5, 0.6]), [0, 0, 180]);
  });

  it('takes no heading from a jump between two stops at one phase', () => {
    const jump = [
      { at: 0, delta: { p: [0, 0] } },
      { at: 0.5, delta: { p: [10, 0] } },
      { at: 0.5, delta: { p: [10, 10] } },
      { at: 1, delta: { p: [10, 10] } },
    ];
    close(both(faced(jump), [0.25, 0.5, 0.75, 1]), [0, 0, 0, 0]);
    // A path's pace ignores the phases between its ends, so it travels the same segment.
    close(both(faced(jump, { pace: 'path' }), [0.25, 0.75]), [0, 90]);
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

it('takes a heading from a lerp that reuses its result', () => {
  const result = [0, 0];
  const p = keys<unknown, Pose>(
    1000,
    [
      { at: 0, delta: { p: [0, 0] } },
      { at: 1, delta: { p: [0, 10] } },
    ],
    {
      face: { channel: 'r', along: 'p' },
      lerpBy: (c) => {
        const lerps: import('../../../src/types.js').KeyLerps<Pose> = {
          p: (_a, _b, u) => {
            result[1] = 10 * u;
            return result;
          },
        };
        return lerps[c];
      },
    },
  );
  expect(r(p, 0.5)).toBeCloseTo(90, 8);
  expect(p.at(0.5, undefined, undefined as never).p).toEqual([0, 5]);
});

it.each([0.5, 0.4999, 0.4998])('keeps the heading when a member lerp probes at %s', (sample) => {
  const a = { delay: 0 };
  const b = { delay: 200 };
  let nested = false;
  let enabled = false;
  const x = {
    ...sum(),
    lerp(from: number, to: number, u: number) {
      if (enabled && !nested && Math.abs(u - sample) < 1e-8) {
        nested = true;
        m.probe(b);
        nested = false;
      }
      return from + (to - from) * u;
    },
  };
  const m = mix<typeof a, Pose>(kit({ p: vec([x, sum()]), r: sum() }), { lanes: false });
  m.sync(0);
  m.cue({
    patch: keys<typeof a, Pose>(
      1000,
      [
        { at: 0, delta: { p: [0, 0] } },
        { at: 1, delta: { p: [10, 10] } },
      ],
      { face: { channel: 'r', along: 'p' } },
    ),
    stagger: (subject) => subject.delay,
  });
  m.sync(500);
  enabled = true;
  expect(m.probe(a).r).toBeCloseTo(45, 8);
});

const north = [
  { at: 0, delta: { p: [0, 0] } },
  { at: 1, delta: { p: [0, 10] } },
];

it('takes the arriving tangent when path pacing starts at the end', () => {
  expect(r(faced(north, { pace: 'path', ease: { linear: [1, 0.5, 1] } }), 0)).toBe(90);
});

it('keeps an unpaced curve’s endpoint headings during easing extrapolation', () => {
  const p = faced(
    north.map((stop) => ({ ...stop, handles: { p: { in: [0, 0], out: [0, 0] } } })),
    {
      ease: { linear: [0, -0.2, 1.2, 1] },
    },
  );
  expect(r(p, 1 / 3)).toBeCloseTo(90);
  expect(r(p, 2 / 3)).toBeCloseTo(90);
});

it('faces in the playing mix’s angle unit', () => {
  const subject = {};
  const m = mix<typeof subject, Pose>(
    kit({ p: vec([sum(), sum()]), r: angle({ turn: 2 * Math.PI }) }),
  );
  m.sync(0);
  m.cue({ patch: faced(north) });
  m.sync(500);
  expect(m.probe(subject).r).toBeCloseTo(Math.PI / 2);
});

it('takes no heading from a path-paced jump', () => {
  const p = faced(
    north.map((stop) => ({ ...stop, at: 0.5 })),
    { pace: 'path' },
  );
  expect([r(p, 0.25), r(p, 0.75)]).toEqual([0, 0]);
});

it.each([
  ['a hold', 0.75, (u: number) => [0, 10 * Math.min(2 * u, 1)], 90],
  ['a stationary point', 0.5, (u: number) => [5 + 40 * (u - 0.5) ** 3, 0], 0],
  ['a reversal near the start', 0.0001, (u: number) => [0, 100 * (u - 0.0001) ** 2], -90],
])('takes the arriving heading at %s', (_name, phase, at, degrees) => {
  const p = faced(
    north.map((stop) => ({ ...stop, delta: { p: at(stop.at) } })),
    {
      lerpBy: (channel: string) =>
        channel === 'p' ? (_a: unknown, _b: unknown, u: number) => at(u) : undefined,
    },
  );
  expect(r(p, phase)).toBeCloseTo(degrees);
});

it('keeps a heading through a nullable lerp’s hidden interval', () => {
  type P = { p: number[] | null; r: number };
  const p = keys<unknown, P>(1000, north, {
    face: { channel: 'r', along: 'p' },
    lerpBy: (channel) => {
      const lerps: import('../../../src/types.js').KeyLerps<P> = {
        p: (_a, _b, u) => (u >= 1 / 3 && u < 2 / 3 ? null : [0, 10 * u]),
      };
      return lerps[channel];
    },
  });
  expect(p.at(0.5, undefined, undefined as never)).toEqual({ p: null, r: 90 });
});

it('takes no heading from a vector lerp’s replacement axis', () => {
  type P = { p?: number[]; r: number };
  const subject = {};
  const m = mix<typeof subject, P>(kit<P>({ p: vec([last<number>(), sum()]), r: sum() }));
  m.sync(0);
  m.cue({
    patch: keys<typeof subject, P>(
      1000,
      [
        { at: 0, delta: { p: [0, 0] } },
        { at: 1, delta: { p: [10, 10] } },
      ],
      { face: { channel: 'r', along: 'p' } },
    ),
  });
  m.sync(500);
  expect(m.probe(subject).r).toBeCloseTo(90);
});

it('keeps the per-stop arrival heading when a base disables whole-path pacing', () => {
  const p = faced(
    [
      { at: 0, delta: { p: [0, 0] } },
      { at: 0.25, delta: { p: [10, 0] } },
      {
        at: 0.75,
        delta: { p: [10, 10] },
        handles: { p: { in: [-10, 0] } },
        ease: { linear: [0, 0.5] },
      },
    ],
    { pace: 'path' },
  );
  const read = (phase: number) => readKeys(builtOf(p), phase, {}, { p: [0, 0, 0] }).r;
  expect(read(0.749999)).toBeCloseTo(read(0.75) as number, 3);
  expect(read(0.9)).toBeCloseTo(read(0.75) as number, 9);
});

it('faces a path-paced pair of simultaneous stops when a compatible base gives it time to move', () => {
  const p = faced(
    north.map((stop) => ({ ...stop, at: 0.5 })),
    { pace: 'path' },
  );
  expect(readKeys(builtOf(p), 0.75, {}, { p: [0, -10] }).r).toBe(90);
  expect(readKeys(builtOf(p), 0.75, {}, { p: [0, -10, 0] }).r).toBe(0);
});

it('clamps custom arc heading samples even as the position extrapolates', () => {
  const p = faced(
    [
      { at: 0, delta: { p: [0, 0] } },
      { at: 1, delta: { p: [10, 10] } },
    ],
    {
      lerpBy: (channel: string) =>
        channel === 'p' ? (_a: unknown, _b: unknown, u: number) => [10 * u, 10 * u * u] : undefined,
      ease: { linear: [0, -0.2, 1.2, 1] },
    },
  );
  expect(r(p, 1 / 3)).toBeCloseTo(0, 8);
  expect(r(p, 2 / 3)).toBeCloseTo((Math.atan(2) * 180) / Math.PI, 8);
  expect(p.at(2 / 3, undefined, undefined as never).p?.[0]).toBeCloseTo(12);
});

it('looks for movement on the leaving side of a lerp’s initial hold', () => {
  const p = faced(north, {
    lerpBy: (channel: string) =>
      channel === 'p'
        ? (_a: unknown, _b: unknown, u: number) => [0, 10 * Math.max(0, 2 * u - 1)]
        : undefined,
  });
  expect(r(p, 0)).toBeCloseTo(90);
  expect(r(p, 0.25)).toBeCloseTo(90);
  expect(r(p, 0.75)).toBeCloseTo(90);
  expect(r(p, 0.25)).toBeCloseTo(90);
});

it('finds a ramp shorter than a facing subdivision even when both neighbouring probes are still', () => {
  const p = faced(north, {
    lerpBy: (channel: string) =>
      channel === 'p'
        ? (_a: unknown, _b: unknown, u: number) => [
            0,
            10 * Math.max(0, Math.min(1, (u - 0.3) / 1e-5)),
          ]
        : undefined,
  });
  expect(r(p, 0.25)).toBeCloseTo(90);
  expect(r(p, 0.75)).toBeCloseTo(90);
});
