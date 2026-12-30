import { describe, expect, it } from 'vitest';
import { kit, type Vec, vec } from '../../../src/engine/fold/channels.js';
import type { Laned } from '../../../src/engine/lanes/lane.js';
import { mix } from '../../../src/engine/mix/mixer.js';
import type { Mix } from '../../../src/types.js';
import { angle, quat } from '../../../src/values/geometry/rotation.js';
import { meanTurn, shortWay, turnFrom, turnToward } from '../../../src/values/geometry/turns.js';
import { tween } from '../../../src/values/motion/motion.js';
import { keys, patch } from '../../../src/values/motion/patch.js';

interface Part {
  id: number;
}
interface Pose {
  heading: number;
  spin: Vec<4>;
}
type M = Mix<Part, Pose>;

const K = kit<Pose>({ heading: angle(), spin: quat() });
const PARTS: Part[] = [0, 1, 2, 3].map((id) => ({ id }));
const TIMES = [0, 100, 250, 600, 900, 1300];

const about = (axis: 0 | 1 | 2, deg: number): Vec<4> => {
  const half = (deg * Math.PI) / 360;
  const q: Vec<4> = [0, 0, 0, Math.cos(half)];
  q[axis] = Math.sin(half);
  return q;
};

const sway = (ms: number) =>
  keys<Part, Pose>(ms, [
    { at: 0, delta: { heading: 350, spin: about(1, 0) } },
    { at: 0.5, delta: { heading: 10, spin: about(1, 170) } },
    { at: 1, delta: { heading: 200, spin: about(2, -90) } },
  ]);
const veer = (ms: number) =>
  patch<Part, Pose>(
    ms,
    (ph, s) => ({ heading: 720 * ph + 40 * s.id, spin: about(0, 300 * ph + 20 * s.id) }),
    { writes: ['heading', 'spin'] },
  );

const lanedOf = (m: M): string[] =>
  (m as unknown as { lanes: { laned: { name: string }[] } | null }).lanes?.laned.map(
    (ch) => ch.name,
  ) ?? [];

/** Every part's pose at each of `TIMES`, and the channels on lanes at the end. */
function play(lanes: boolean, cue: (m: M) => void): { read: unknown[]; laned: string[] } {
  const m = mix<Part, Pose>(K, { lanes });
  cue(m);
  const read = TIMES.flatMap((t) => {
    m.sync(t);
    return PARTS.map((s) => structuredClone(m.probe(s)));
  });
  return { read, laned: lanedOf(m) };
}

const SCENES: Record<string, { cue: (m: M) => void; laned: string[] }> = {
  'keys and a fn, one at a weight': {
    cue: (m) => {
      m.cue({ patch: sway(800), loop: true });
      m.cue({ patch: veer(500), loop: true, weight: 0.6 });
    },
    laned: ['heading', 'spin'],
  },
  'keys staggered and weighted by a signal': {
    cue: (m) => {
      m.cue({ patch: sway(700), loop: true, stagger: (s: Part) => s.id * 30 });
      m.cue({ patch: sway(450), loop: true, weight: (s: Part) => 0.25 + 0.2 * s.id });
    },
    laned: ['heading', 'spin'],
  },
  'a tween on the angle, under a fade in': {
    cue: (m) => {
      m.cue({
        patch: tween<Part, Pose>('heading', { from: 350, to: (s) => 20 + 100 * s.id, ms: 1000 }),
        fade: { in: 300 },
      });
      m.cue({ patch: veer(500), loop: true, weight: 0.5 });
    },
    laned: ['heading', 'spin'],
  },
  'a voice per part: keys, a fn and a tween': {
    cue: (m) => {
      for (const s of PARTS) {
        m.cue({ patch: sway(600 + 50 * s.id), loop: true, subjects: [s] });
        m.cue({ patch: veer(400), loop: true, subjects: [s], weight: 0.7 });
        m.cue({
          patch: tween<Part, Pose>('heading', { from: 0, to: 190 + s.id, ms: 900 }),
          subjects: [s],
        });
      }
    },
    laned: ['heading', 'spin'],
  },
  'a role around a voice outside it': {
    cue: (m) => {
      m.cue({ patch: veer(300), loop: true, role: 'a', weight: 0 });
      m.cue({ patch: veer(650), loop: true, weight: 0.8 });
      m.cue({ patch: sway(500), loop: true, role: 'a', weight: 0.5 });
      m.cue({ patch: veer(900), loop: true, role: 'a', weight: (s: Part) => 0.2 * s.id });
    },
    laned: ['heading', 'spin'],
  },
  'a role of headings spread wide': {
    cue: (m) => {
      const hold = (deg: number) =>
        patch<Part, Pose>(0, (_, s) => ({ heading: deg + 25 * s.id }), { writes: ['heading'] });
      m.cue({ patch: hold(200), role: 'h', weight: 0.7 });
      m.cue({ patch: veer(800), loop: true, weight: 0.4 });
      m.cue({ patch: hold(0), role: 'h', weight: (s: Part) => 0.3 + 0.2 * s.id });
      m.cue({ patch: hold(100), role: 'h' });
    },
    laned: ['heading', 'spin'],
  },
};

const hold = (deg: number) =>
  patch<Part, Pose>(0, () => ({ heading: deg }), { writes: ['heading'] });
/** How far `a` is from `b` the short way round, in degrees. */
const off = (a: number, b: number) => Math.abs(a - b - 360 * Math.round((a - b) / 360));

describe('angles in a role', () => {
  const heading = (lanes: boolean, holds: [number, number][]) => {
    const m = mix<Part, Pose>(K, { lanes });
    for (const [deg, weight] of holds) m.cue({ patch: hold(deg), role: 'h', weight });
    m.sync(0);
    m.probe(PARTS[0] as Part);
    m.sync(16);
    return m.probe(PARTS[0] as Part).heading;
  };
  for (const lanes of [false, true]) {
    const on = lanes ? 'lanes on' : 'lanes off';
    it(`meet at their mean direction in any order, ${on}`, () => {
      for (const order of [
        [200, 0, 100],
        [0, 100, 200],
        [100, 200, 0],
      ])
        expect(
          off(heading(lanes, order.map((d) => [d, 1]) as [number, number][]), 100),
        ).toBeLessThan(1e-9);
    });

    it(`still lerp the short way between two, ${on}`, () => {
      const h = heading(lanes, [
        [350, 0.25],
        [10, 0.75],
      ]);
      expect(off(h, 5)).toBeLessThan(1e-9);
    });

    it(`take each the short way from rest where they cancel, ${on}`, () => {
      expect(
        heading(lanes, [
          [0, 1],
          [120, 1],
          [240, 1],
        ]),
      ).toBeCloseTo(0, 9);
    });

    it(`fade the mean the short way toward rest under a weight below 1, ${on}`, () => {
      expect(
        off(
          heading(lanes, [
            [150, 0.25],
            [190, 0.25],
          ]),
          85,
        ),
      ).toBeLessThan(1e-9);
    });
  }
});

describe('an angle and a quat on a lane', () => {
  for (const [name, { cue, laned }] of Object.entries(SCENES))
    it(`reads as the general path does: ${name}`, () => {
      const on = play(true, cue);
      expect(on.laned).toEqual(laned);
      expect(on.read).toEqual(play(false, cue).read);
    });

  it('goes the short way round on a lane', () => {
    const m = mix<Part, Pose>(K, { lanes: true });
    m.cue({
      patch: keys<Part, Pose>(1000, [
        { at: 0, delta: { heading: 350 } },
        { at: 1, delta: { heading: 10 } },
      ]),
    });
    m.sync(0);
    m.probe(PARTS[0] as Part);
    m.sync(500);
    expect(lanedOf(m)).toEqual(['heading']);
    // 350 to 10 passes 360, which is 0 the short way round.
    expect(m.probe(PARTS[0] as Part).heading).toBeCloseTo(0, 9);
  });

  it('runs a vec of angles on a lane, each axis the short way round', () => {
    const m = mix<Part, { turns: number[] }>(kit({ turns: vec(2, angle()) }), { lanes: true });
    m.cue({
      patch: keys<Part, { turns: number[] }>(100, [
        { at: 0, delta: { turns: [350, 10] } },
        { at: 1, delta: { turns: [10, 350] } },
      ]),
    });
    m.sync(0);
    m.probe(PARTS[0] as Part);
    m.sync(50);
    const at = m.probe(PARTS[0] as Part).turns;
    expect(lanedOf(m as unknown as M)).toEqual(['turns']);
    // Halfway from 350 to 10, and from 10 to 350, is 0 the short way round.
    expect(shortWay(at[0] as number, 360)).toBeCloseTo(0, 9);
    expect(shortWay(at[1] as number, 360)).toBeCloseTo(0, 9);
  });
});

it('keeps the same direction when unequally weighted opposite angles switch order', () => {
  const turn = 2 * Math.PI;
  const forward = meanTurn([0, Math.PI], [1, 0.5], 0, 2, turn);
  const backward = meanTurn([Math.PI, 0], [0.5, 1], 0, 2, turn);
  expect(shortWay(forward, turn)).toBeCloseTo(-Math.PI / 3, 10);
  expect(shortWay(backward, turn)).toBeCloseTo(-Math.PI / 3, 10);
  const a = -4;
  const b = a + Math.PI;
  const rotated = meanTurn([a, b], [1, 0.7], 0, 2, turn);
  const reversed = meanTurn([b, a], [0.7, 1], 0, 2, turn);
  expect(shortWay(rotated - reversed, turn)).toBeCloseTo(0, 10);
});

it.each([360, 2 * Math.PI])('keeps the antipodal cut stable on a turn of %s', (turn) => {
  const weighted = (degrees: number[], weights: number[]) =>
    meanTurn(
      degrees.map((d) => (d / 360) * turn),
      weights,
      0,
      degrees.length,
      turn,
    );
  const weights = [0.125, 0.125, 0.125, 0.25];
  const degrees = [0, 45, 135, 225];
  const reference = weighted(degrees, weights);
  for (let i = 0; i < degrees.length; i++) {
    const equivalent = degrees.map((d, j) => d + (i === j ? 360 : 0));
    expect(shortWay(weighted(equivalent, weights) - reference, turn)).toBeCloseTo(0, 9);
  }
  const pairs = [0.5001, 0.5, 1, 0.1, 1, 0.1];
  const first = weighted([0, 180, 90, 90, 270, 270], pairs);
  const second = weighted([0, 180, 90, 90, 270, 270].reverse(), [...pairs].reverse());
  expect(shortWay(first - second, turn)).toBeCloseTo(0, 9);
});

it('keeps a gathered lane value across a nested fold', () => {
  const source = new Float64Array([3, 30]);
  const target = new Float64Array(2);
  const lane = {
    turn: 0,
    axes: 2,
    foldAt(out: Float64Array, base: number, value: number[]) {
      expect(value).toHaveLength(2);
      if (value[0] === 3) turnFrom(lane, new Float64Array(2), 0, new Float64Array([9, 90]), 0, 1);
      out[base] = value[0] as number;
      out[base + 1] = value[1] as number;
    },
  } as unknown as Laned;
  turnFrom(lane, target, 0, source, 0, 1);
  expect(Array.from(target)).toEqual([3, 30]);
});

it('keeps the starting lane value across a nested lerp and releases it after a throw', () => {
  const make = (lerp: (a: number[]) => number[]) =>
    ({ axes: 2, turn: 0, channel: { lerp } }) as unknown as Laned;
  const fail = make(() => {
    throw new Error('nested channel');
  });
  const inner = make((a) => a);
  const outer = make((a) => {
    expect(() => turnToward(fail, new Float64Array([6, 60]), 0, [0, 0], 1, 0.5)).toThrow(
      'nested channel',
    );
    turnToward(inner, new Float64Array([9, 90]), 0, [0, 0], 1, 0.5);
    return a;
  });
  const target = new Float64Array([3, 30]);
  turnToward(outer, target, 0, [0, 0], 1, 0.5);
  expect(Array.from(target)).toEqual([3, 30]);
});
