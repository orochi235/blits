import { describe, expect, it } from 'vitest';
import { kit, mul, numericOf, sum, vec } from '../src/engine/fold/channels.js';
import { restsAt } from '../src/engine/fold/fold.js';
import { mix } from '../src/engine/mix/mixer.js';
import { codeFor } from '../src/gpu/wgsl/channels.js';
import type { Channel, Mix } from '../src/types.js';
import { angle, quat } from '../src/values/geometry/rotation.js';
import { shortWay } from '../src/values/geometry/turns.js';
import { glide, spring, tween } from '../src/values/motion/motion.js';
import { keys, patch } from '../src/values/motion/patch.js';

interface Part {
  id: number;
}
interface Pose {
  /** x, y, then a heading in radians: the shape of a 2D pose with one angle among straight axes. */
  pose: number[];
  /** Three angles in degrees. */
  euler: number[];
  spin: number[];
}
type M = Mix<Part, Pose>;

const TURN = 2 * Math.PI;
const POSE = vec([sum(), sum(), angle({ turn: TURN })]);
const K = kit<Pose>({ pose: POSE, euler: vec(3, angle()), spin: quat() });
const PARTS: Part[] = [0, 1, 2, 3].map((id) => ({ id }));
const TIMES = [0, 60, 150, 320, 600, 900, 1400, 2500];

const lanedOf = (m: M): string[] =>
  (m as unknown as { lanes: { laned: { name: string }[] } | null }).lanes?.laned.map(
    (ch) => ch.name,
  ) ?? [];

/** Every part's pose at each of `TIMES`, and the channels on lanes at the end. */
function play(
  lanes: boolean,
  cue: (m: M) => void,
): { read: unknown[]; laned: string[]; on: string[]; cued: number } {
  const m = mix<Part, Pose>(K, { lanes, name: `axis vec ${lanes}` });
  cue(m);
  const read: unknown[] = [];
  const on = new Set<string>();
  for (const t of TIMES) {
    m.sync(t);
    for (const s of PARTS) read.push(structuredClone(m.probe(s)));
    for (const v of m.describe().voices) if (v.lane.on) on.add(String(v.id));
  }
  return { read, laned: lanedOf(m), on: [...on], cued: m.describe().voices.length };
}

const sway = (ms: number) =>
  keys<Part, Pose>(ms, [
    { at: 0, delta: { pose: [0, 0, 3], euler: [350, 10, 180] } },
    { at: 0.5, delta: { pose: [4, -2, -3], euler: [10, 350, 200] } },
    { at: 1, delta: { pose: [-6, 7, 0.5], euler: [200, 90, -170] } },
  ]);
const veer = (ms: number) =>
  patch<Part, Pose>(
    ms,
    (ph, s) => ({
      pose: [5 * ph, -3 * ph + s.id, 9 * ph + 0.4 * s.id],
      euler: [720 * ph, 40 * s.id, -500 * ph],
    }),
    { writes: ['pose', 'euler'] },
  );
const hold = (heading: number, deg: number) =>
  patch<Part, Pose>(
    0,
    (_, s) => ({ pose: [s.id, 2, heading + 0.3 * s.id], euler: [deg, deg + 25 * s.id, -deg] }),
    { writes: ['pose', 'euler'] },
  );

const SCENES: Record<string, (m: M) => void> = {
  'keys and a fn, one at a weight': (m) => {
    m.cue({ patch: sway(800), loop: true });
    m.cue({ patch: veer(500), loop: true, weight: 0.6 });
  },
  'keys staggered and weighted by a signal': (m) => {
    m.cue({ patch: sway(700), loop: true, stagger: (s: Part) => s.id * 30 });
    m.cue({ patch: sway(450), loop: true, weight: (s: Part) => 0.25 + 0.2 * s.id });
  },
  'a tween across ±π under a fade in': (m) => {
    m.cue({
      patch: tween<Part, Pose, number[]>('pose', {
        from: [0, 0, 3],
        to: (s) => [10, -4, -3 + 0.1 * s.id],
        ms: 1000,
      }),
      fade: { in: 300 },
    });
    m.cue({ patch: veer(500), loop: true, weight: 0.5 });
  },
  'a spring per part': (m) => {
    for (const s of PARTS)
      m.cue({
        patch: spring<Part, Pose, number[]>('pose', {
          from: [0, 0, 3],
          to: [8, -2 * s.id, -3 + 0.2 * s.id],
          stiffness: 170,
          damping: 14,
        }),
        subjects: [s],
      });
    m.cue({ patch: sway(600), loop: true });
  },
  'a role of headings spread wide': (m) => {
    m.cue({ patch: hold(3, 200), role: 'h', weight: 0.7 });
    m.cue({ patch: veer(800), loop: true, weight: 0.4 });
    m.cue({ patch: hold(-2.5, 0), role: 'h', weight: (s: Part) => 0.3 + 0.2 * s.id });
    m.cue({ patch: hold(1.5, 100), role: 'h' });
  },
  'a role around a voice outside it': (m) => {
    m.cue({ patch: veer(300), loop: true, role: 'a', weight: 0 });
    m.cue({ patch: veer(650), loop: true, weight: 0.8 });
    m.cue({ patch: sway(500), loop: true, role: 'a', weight: 0.5 });
    m.cue({ patch: veer(900), loop: true, role: 'a', weight: (s: Part) => 0.2 * s.id });
  },
};

describe('vec with an arithmetic per axis', () => {
  it('rests at each axis rest and lerps the angle axis alone the short way', () => {
    const v = vec([sum(), mul(), angle({ turn: TURN })]);
    expect(v.rest).toEqual([0, 1, 0]);
    expect(v.kind).toBe(`vec([sum, mul, angle(${TURN})])`);
    const mid = POSE.lerp([3, 3, 3], [-3, -3, -3], 0.5);
    expect(mid[0]).toBeCloseTo(0, 12);
    expect(mid[1]).toBeCloseTo(0, 12);
    // 3 to -3 the short way passes π, not 0.
    expect(Math.abs(shortWay(mid[2] as number, TURN))).toBeCloseTo(Math.PI, 12);
  });

  it('folds each axis by its own channel', () => {
    const v = vec([sum(), mul(), angle({ turn: 360 })]);
    expect(v.fold?.([1, 2, 10], [2, 3, 350], 1)).toEqual([3, 6, 0]);
    expect(v.scale?.([4, 3, 350], 0.5)).toEqual([2, 2, -5]);
  });

  it('runs a vec of sums and angles as a sum with a turn per axis, and one of mixed ops by its fold', () => {
    expect(numericOf(POSE as Channel<unknown>)).toEqual({
      op: 'sum',
      axes: 3,
      turns: [0, 0, TURN],
    });
    expect(numericOf(vec([sum(), sum()]) as Channel<unknown>)).toEqual({ op: 'sum', axes: 2 });
    expect(numericOf(vec([sum(), mul()]) as Channel<unknown>)).toEqual({ op: 'own', axes: 2 });
    expect(numericOf(vec(3, angle()) as Channel<unknown>)).toEqual({
      op: 'sum',
      axes: 3,
      turns: [360, 360, 360],
    });
  });

  it('rests a whole number of turns from rest on its angle axes only', () => {
    expect(restsAt(POSE as Channel<unknown>, [0, 0, TURN])).toBe(true);
    expect(restsAt(POSE as Channel<unknown>, [TURN, 0, 0])).toBe(false);
    expect(restsAt(vec(2, angle()) as Channel<unknown>, [720, -360])).toBe(true);
  });

  it('refuses axes of different bounds', () => {
    expect(() => vec([sum({ bounds: [0, 1] }), sum()])).toThrow(/bounds/);
    expect(vec([sum({ bounds: [0, 1] }), sum({ bounds: [0, 1] })]).bounds).toEqual([0, 1]);
  });

  it('gives a GPU rule to a vec of one turn, and none to one mixing angles with straight axes', () => {
    expect(codeFor(vec(3, angle()) as Channel<unknown>)).toMatchObject({ axes: 3 });
    expect(codeFor(POSE as Channel<unknown>)).toBeUndefined();
  });
});

describe('a vec with angle axes on lanes and off', () => {
  for (const [name, cue] of Object.entries(SCENES))
    it(`${name}: the same to the bit, every voice on a lane`, () => {
      const on = play(true, cue);
      const off = play(false, cue);
      expect(on.laned.sort()).toEqual(['euler', 'pose']);
      expect(on.on.length).toBe(on.cued);
      expect(off.laned).toEqual([]);
      expect(on.read).toEqual(off.read);
    });

  it('a fn alone on a vec of angles still stays off lanes, as any fn writing arrays does', () => {
    const m = mix<Part, Pose>(K, { lanes: true });
    m.cue({ patch: hold(0, 10) });
    m.sync(0);
    m.probe(PARTS[0] as Part);
    expect(lanedOf(m)).toEqual([]);
  });
});

/** Plays one patch on `pose` for part 0, lanes on or off, probing at each of `times`. */
function run(make: () => ReturnType<typeof spring<Part, Pose, number[]>>, times: number[]) {
  const out: { lanes: boolean; poses: number[][]; landed: boolean[] }[] = [];
  for (const lanes of [true, false]) {
    const m = mix<Part, Pose>(K, { lanes, name: 'pose spring' });
    const s = make();
    const h = m.cue({ patch: s });
    const poses: number[][] = [];
    const landed: boolean[] = [];
    for (const t of times) {
      m.sync(t);
      poses.push(m.probe(PARTS[0] as Part).pose.slice());
      landed.push(h.landed);
    }
    out.push({ lanes, poses, landed });
  }
  return out;
}

describe('a motion on a vec with angle axes', () => {
  it('springs the short way across ±π on the angle axis, straight on the others', () => {
    const times = [0, 100, 300, 3000];
    for (const { poses } of run(
      () =>
        spring<Part, Pose, number[]>('pose', {
          from: [3, 0, 3],
          to: [-3, 50, -3],
          stiffness: 170,
          damping: 26,
        }),
      times,
    )) {
      const end = poses[3] as number[];
      // A straight axis goes the long way from 3 to -3, through 0.
      expect(end[0]).toBeCloseTo(-3, 6);
      expect(end[1]).toBeCloseTo(50, 6);
      // The angle axis lands on -3 a turn up: 3 + 0.28, never passing 0.
      expect(shortWay((end[2] as number) - -3, TURN)).toBeCloseTo(0, 6);
      for (const p of poses) expect(Math.abs(shortWay(p[2] as number, TURN))).toBeGreaterThan(2.9);
    }
  });

  it('lands only once every axis has, the angle axis having arrived long before', () => {
    const times = [0, 200, 400, 800, 1600, 4000];
    const [on, off] = run(
      () =>
        spring<Part, Pose, number[]>('pose', {
          from: [0, 0, 3.1],
          to: [400, 0, -3.1],
          stiffness: 60,
          damping: 16,
        }),
      times,
    );
    expect(on?.landed).toEqual(off?.landed);
    expect(on?.poses).toEqual(off?.poses);
    // At 400 ms the heading is within a hair of its target while x still has far to go.
    const at = (on?.poses[2] as number[]) ?? [];
    expect(Math.abs(shortWay((at[2] as number) + 3.1, TURN))).toBeLessThan(0.05);
    expect(at[0] as number).toBeLessThan(399);
    expect(on?.landed.slice(0, 4)).toEqual([false, false, false, false]);
    expect(on?.landed[5]).toBe(true);
  });

  it('reads a velocity that is the rate of its value across the wrap', () => {
    const s = spring<Part, Pose, number[]>('pose', {
      from: [0, 0, 3],
      to: [5, 0, -3],
      stiffness: 170,
      damping: 26,
    });
    const m = mix<Part, Pose>(K, { name: 'pose velocity', history: { ms: 5000 } });
    m.cue({ patch: s });
    m.sync(0);
    m.probe(PARTS[0] as Part);
    m.sync(500);
    m.probe(PARTS[0] as Part);
    for (const t of [20, 80, 200]) {
      const h = 1e-4;
      const lo = s.read(PARTS[0] as Part, t - h)?.value as number[];
      const hi = s.read(PARTS[0] as Part, t + h)?.value as number[];
      const v = s.read(PARTS[0] as Part, t)?.velocity as number[];
      for (let a = 0; a < 3; a++)
        expect(v[a] as number).toBeCloseTo(
          ((hi[a] as number) - (lo[a] as number)) / ((2 * h) / 1000),
          3,
        );
      // Heading the short way: up from 3 toward 3.28, not down through 0.
      expect(v[2] as number).toBeGreaterThan(0);
    }
  });

  it('tweens and glides each axis by its own rule', () => {
    const t = tween<Part, Pose, number[]>('pose', {
      from: [3, 3, 3],
      to: [-3, -3, -3],
      ms: 100,
      ease: 'linear',
    });
    const m = mix<Part, Pose>(K, { name: 'pose tween' });
    m.cue({ patch: t });
    m.sync(0);
    m.probe(PARTS[0] as Part);
    m.sync(50);
    const mid = m.probe(PARTS[0] as Part).pose;
    expect(mid[0]).toBeCloseTo(0, 9);
    expect(Math.abs(shortWay(mid[2] as number, TURN))).toBeCloseTo(Math.PI, 9);
    const g = glide<Part, Pose, number[]>('pose', {
      from: [0, 0, 3],
      velocity: [40, 0, 40],
      ms: 500,
      settle: 0,
    });
    const n = mix<Part, Pose>(K, { name: 'pose glide' });
    n.cue({ patch: g });
    n.sync(0);
    n.probe(PARTS[0] as Part);
    n.sync(20_000);
    n.probe(PARTS[0] as Part);
    // A glide turns as far as it is flung, on every axis alike.
    const end = g.read(PARTS[0] as Part)?.value as number[];
    expect(end[0]).toBeCloseTo(20, 9);
    expect(end[2]).toBeCloseTo(23, 9);
  });
});

describe('a quat on lanes', () => {
  const about = (axis: 0 | 1 | 2, rad: number): number[] => {
    const q = [0, 0, 0, Math.cos(rad / 2)];
    q[axis] = Math.sin(rad / 2);
    return q;
  };
  it('springs the same on lanes and off, a voice per part and one over all', () => {
    const cue = (m: M) => {
      for (const s of PARTS)
        m.cue({
          patch: spring<Part, Pose, number[]>('spin', {
            from: about(2, 0.3),
            to: about(0, 2.8 + 0.1 * s.id).map((x) => -x),
            stiffness: 170,
            damping: 14,
          }),
          subjects: [s],
        });
      m.cue({ patch: sway(600), loop: true, weight: 0.5 });
    };
    const on = play(true, cue);
    const off = play(false, cue);
    expect(on.laned).toContain('spin');
    expect(on.read).toEqual(off.read);
  });
});

describe('a vec of mixed ops on lanes', () => {
  interface Mixed {
    m: number[];
  }
  const KM = kit<Mixed>({ m: vec([sum(), mul(), angle()]) });
  it('folds through its own fold on a lane, the same as off', () => {
    const read = (lanes: boolean) => {
      const m = mix<Part, Mixed>(KM, { lanes });
      m.cue({
        patch: keys<Part, Mixed>(500, [
          { at: 0, delta: { m: [1, 2, 350] } },
          { at: 1, delta: { m: [-1, 0.5, 10] } },
        ]),
        loop: true,
      });
      m.cue({
        patch: tween<Part, Mixed, number[]>('m', { from: [0, 1, 0], to: [4, 3, 190], ms: 800 }),
        weight: 0.5,
      });
      const out: number[][] = [];
      for (const t of TIMES) {
        m.sync(t);
        for (const s of PARTS) out.push(m.probe(s).m.slice());
      }
      return {
        out,
        laned: (m as unknown as { lanes: { laned: unknown[] } | null }).lanes?.laned.length ?? 0,
      };
    };
    const on = read(true);
    expect(on.laned).toBe(1);
    expect(on.out).toEqual(read(false).out);
  });
});
