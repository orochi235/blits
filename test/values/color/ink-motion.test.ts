import { describe, expect, it, vi } from 'vitest';
import { kit, last, sum, vec } from '../../../src/engine/fold/channels.js';
import { mix } from '../../../src/engine/mix/mixer.js';
import type { Channel, Resting } from '../../../src/types.js';
import { multiply } from '../../../src/values/color/blend-modes.js';
import { color, ink, oklab, toHex } from '../../../src/values/color/color.js';
import { glide, spring, tween } from '../../../src/values/motion/motion.js';

interface Pose {
  tint: number[];
}
interface Part {
  id: string;
}
const RED = oklab(0xff0000);
const CYAN = oklab(0x00ffff);
const BLUE = oklab(0x0000ff);
/** An `oklab()` value as the five numbers an ink pose holds at full weight. */
const wide = (c: readonly number[]) => [
  c[0] as number,
  c[1] as number,
  c[2] as number,
  Math.sqrt((c[1] as number) ** 2 + (c[2] as number) ** 2),
  c[3] as number,
];

/** A pose's chroma and hue, its color divided out of its coverage. */
const lch = (c: readonly number[]) => {
  const w = c[c.length > 4 ? 4 : 3] as number;
  const a = (c[1] as number) / w;
  const b = (c[2] as number) / w;
  return { L: (c[0] as number) / w, C: Math.hypot(a, b), h: Math.atan2(b, a) };
};
const C_RED = lch(RED).C;
const C_CYAN = lch(CYAN).C;

/** An OKLab velocity at `c` that turns its hue at `dh` radians a second, chroma and lightness held. */
const turning = (c: readonly number[], dh: number): number[] => {
  const { C, h } = lch(c);
  return [0, -C * dh * Math.sin(h), C * dh * Math.cos(h), 0];
};

const made = (tint: Channel<number[]>, lanes: boolean) =>
  mix<Part, Pose>(kit<Pose>({ tint: tint as Resting<number[]> }), { lanes });

describe('a tween on ink()', () => {
  it('keeps chroma at its midpoint, as the channel lerp does, on lanes and off', () => {
    for (const lanes of [false, true]) {
      const round = ink();
      const m = made(round, lanes);
      m.cue({
        patch: tween<Part, Pose, number[]>('tint', {
          from: RED,
          to: CYAN,
          ms: 1000,
          ease: 'linear',
        }),
      });
      const a = { id: 'a' };
      m.sync(0);
      m.probe(a);
      m.sync(500);
      const mid = m.probe(a).tint;
      expect(lch(mid).C, `lanes ${lanes}`).toBeCloseTo((C_RED + C_CYAN) / 2, 9);
      const want = round.lerp(RED, CYAN, 0.5);
      for (let i = 0; i < 4; i++) expect(mid[i]).toBeCloseTo(want[i] as number, 12);
      m.sync(1000);
      expect(m.probe(a).tint).toEqual(wide(CYAN));
    }
  });

  it('fades coverage alongside, a color with none taking the other end’s', () => {
    const round = ink();
    const m = made(round, false);
    m.cue({
      patch: tween<Part, Pose, number[]>('tint', {
        from: [0, 0, 0, 0],
        to: BLUE,
        ms: 100,
        ease: 'linear',
      }),
    });
    const a = { id: 'a' };
    m.sync(0);
    m.probe(a);
    m.sync(50);
    const half = m.probe(a).tint;
    expect(half[4]).toBeCloseTo(0.5, 12);
    expect(lch(half).C).toBeCloseTo(lch(BLUE).C, 9);
  });

  it('keeps its endpoints while custom easing reads another ink motion', () => {
    const part = { id: 'a' };
    const sampler = spring<Part, Pose, number[]>('tint', { from: BLUE, to: oklab(0xffff00) });
    const other = made(ink(), false);
    other.cue({ patch: sampler });
    other.sync(0);
    other.probe(part);
    const m = made(ink(), false);
    m.cue({
      patch: tween<Part, Pose, number[]>('tint', {
        from: RED,
        to: CYAN,
        ms: 100,
        ease: (u) => {
          sampler.read(part, u * 100);
          return u;
        },
      }),
    });
    m.sync(0);
    m.probe(part);
    m.sync(50);
    const midpoint = m.probe(part).tint;
    const expected = ink().lerp(RED, CYAN, 0.5);
    for (const [i, value] of midpoint.entries())
      expect(value).toBeCloseTo(expected[i] as number, 12);
  });

  it('keeps the near-neutral four-component endpoints exactly as authored', () => {
    const round = ink(last());
    const gray = [0.5, 0.00009, 0, 1];
    const blue = [0.5, 0, 0.15, 1];
    expect(round.lerp(gray, blue, 0)).toEqual(gray);
    expect(round.lerp(blue, gray, 1)).toEqual(gray);
  });

  it('travels round the hue with ink channels made by another copy', async () => {
    vi.resetModules();
    const copy = await import('../../../src/values/color/color.js');
    expect(copy.ink).not.toBe(ink);
    const old = vi.spyOn(console, 'warn').mockImplementation(() => {});
    try {
      for (const channel of [copy.ink(), copy.ink(last())]) {
        const m = made(channel, false);
        m.cue({
          patch: tween<Part, Pose, number[]>('tint', {
            from: RED,
            to: CYAN,
            ms: 100,
            ease: 'linear',
          }),
        });
        const a = { id: 'a' };
        m.sync(0);
        m.probe(a);
        m.sync(50);
        expect(lch(m.probe(a).tint).C).toBeCloseTo((C_RED + C_CYAN) / 2, 10);
      }
    } finally {
      old.mockRestore();
    }
  });

  it('leaves the default OKLab channel straight across each axis', () => {
    const m = made(color(), false);
    m.cue({
      patch: tween<Part, Pose, number[]>('tint', { from: RED, to: CYAN, ms: 1000, ease: 'linear' }),
    });
    const a = { id: 'a' };
    m.sync(0);
    m.probe(a);
    m.sync(500);
    const mid = m.probe(a).tint;
    for (let i = 0; i < 4; i++)
      expect(mid[i]).toBe((CYAN[i] as number) + ((RED[i] as number) - (CYAN[i] as number)) * 0.5);
  });
});

describe('a tween on ink() under a blend mode', () => {
  it('goes round the hue as it does under last()', () => {
    const midway = (tint: Channel<number[]>, lanes: boolean) => {
      const m = made(tint, lanes);
      m.cue({
        patch: tween<Part, Pose, number[]>('tint', {
          from: RED,
          to: CYAN,
          ms: 1000,
          ease: 'linear',
        }),
      });
      const a = { id: 'a' };
      m.sync(0);
      m.probe(a);
      m.sync(500);
      return toHex(m.probe(a).tint, 0xffffff);
    };
    for (const lanes of [false, true]) {
      const round = midway(ink(last()), lanes);
      expect(midway(ink(multiply()), lanes), `multiply, lanes ${lanes}`).toBe(round);
    }
  });
});

describe('a spring on ink()', () => {
  it.each([
    [[0, 0, 0, 0], oklab(0xffffff), [0, 0, 0, 1]],
    [
      [0.6, 0, 0, 1],
      [0.6, 0.2, 0, 1],
      [0, 0, 0.4, 0],
    ],
    [
      [0.5, 0.00005, 0, 1],
      [0.5, 0, 0.15, 1],
      [0, -0.1, 0, 0],
    ],
  ])(
    'keeps premultiplied release velocity at a transparent or neutral start (%j)',
    (from, to, velocity) => {
      const m = made(ink(), false);
      const motion = spring<Part, Pose, number[]>('tint', { from, to, velocity, settle: 0 });
      const a = { id: 'a' };
      m.cue({ patch: motion });
      m.sync(0);
      m.probe(a);
      const release = motion.read(a, 0)?.velocity;
      expect(release).toBeDefined();
      for (const [i, value] of velocity.entries()) expect(release?.[i]).toBeCloseTo(value, 10);
    },
  );

  it('keeps the color of a kick between transparent spring endpoints', () => {
    const zero = [0, 0, 0, 0];
    const m = made(ink(), false);
    const springPatch = spring<Part, Pose, number[]>('tint', {
      from: zero,
      to: zero,
      stiffness: 100,
      damping: 8,
      settle: 0,
    });
    const a = { id: 'a' };
    m.cue({ patch: springPatch });
    m.sync(0);
    m.probe(a);
    springPatch.push(a, RED, 0);
    m.sync(100);
    m.probe(a);
    const pulse = springPatch.read(a)?.value as number[];
    const coverage = pulse[3] as number;
    expect(coverage).toBeGreaterThan(0);
    for (let i = 0; i < 3; i++)
      expect((pulse[i] as number) / coverage).toBeCloseTo(RED[i] as number, 9);
    m.close();
  });

  it.each([1, 2])('settles hue-space drift at release in OKLCH (velocity scale %s)', (factor) => {
    const m = made(ink(), false);
    const a = { id: 'a' };
    const from = [0.5, 0, 0, 1];
    const velocity = [0.0105 * factor, 0, 0, 0.006 * factor];
    const s = spring<Part, Pose, number[]>('tint', {
      from,
      to: from,
      velocity,
      stiffness: 0,
      damping: 0,
      settle: 0.01,
      settleBy: 'length',
    });
    m.cue({ patch: s });
    m.sync(0);
    m.probe(a);
    const release = s.read(a, 0)?.velocity;
    const later = s.read(a, 2000);
    if (factor === 1) {
      expect(release).toEqual([0, 0, 0, 0]);
      expect(later?.value).toEqual(from);
    } else {
      expect((release as number[])[0]).toBeCloseTo(velocity[0] as number, 9);
      expect((later?.value as number[] | undefined)?.[0]).toBeGreaterThan(from[0] as number);
    }
    m.close();
  });

  it('goes round the hue rather than through gray', () => {
    for (const lanes of [false, true]) {
      const m = made(ink(), lanes);
      m.cue({ patch: spring<Part, Pose, number[]>('tint', { from: RED, to: CYAN, damping: 40 }) });
      const a = { id: 'a' };
      let least = Number.POSITIVE_INFINITY;
      for (let t = 0; t <= 2000; t += 10) {
        m.sync(t);
        least = Math.min(least, lch(m.probe(a).tint).C);
      }
      expect(least, `lanes ${lanes}`).toBeGreaterThan(Math.min(C_RED, C_CYAN) - 1e-6);
      for (let i = 0; i < 5; i++)
        expect(m.probe(a).tint[i]).toBeCloseTo(wide(CYAN)[i] as number, 4);
    }
  });

  it('keeps the signed position and velocity when retargeted during an overshoot', () => {
    const m = made(ink(), false);
    const s = spring<Part, Pose, number[]>('tint', {
      from: RED,
      to: [0, 0, 0, 0],
      stiffness: 100,
      damping: 2,
      settle: 0,
    });
    const a = { id: 'a' };
    m.cue({ patch: s });
    m.sync(0);
    m.probe(a);
    m.sync(230);
    m.probe(a);
    const before = s.read(a) as { value: number[]; velocity: number[] };
    expect(before.value[3]).toBeLessThan(0);
    s.to(a, BLUE, 230);
    m.sync(230.0001);
    m.probe(a);
    const after = s.read(a, 230) as { value: number[]; velocity: number[] };
    for (let i = 0; i < 4; i++) {
      expect(after.value[i]).toBeCloseTo(before.value[i] as number, 8);
      expect(after.velocity[i]).toBeCloseTo(before.velocity[i] as number, 8);
    }
    m.close();
  });

  it('carries position and velocity through a retarget mid-flight', () => {
    const s = spring<Part, Pose, number[]>('tint', { from: RED, to: CYAN, settle: 0 });
    const m = made(ink(), false);
    m.cue({ patch: s });
    const a = { id: 'a' };
    for (let t = 0; t <= 100; t += 16) {
      m.sync(t);
      m.probe(a);
    }
    m.sync(100);
    m.probe(a);
    const before = s.read(a) as { value: number[]; velocity: number[] };
    expect(Math.hypot(...before.velocity)).toBeGreaterThan(0.1);
    s.to(a, BLUE);
    m.sync(100.0001);
    m.probe(a);
    const after = s.read(a) as { value: number[]; velocity: number[] };
    for (let i = 0; i < 4; i++) {
      expect(after.value[i]).toBeCloseTo(before.value[i] as number, 4);
      expect(after.velocity[i]).toBeCloseTo(before.velocity[i] as number, 2);
    }
    m.sync(4000);
    for (let i = 0; i < 5; i++) expect(m.probe(a).tint[i]).toBeCloseTo(wide(BLUE)[i] as number, 4);
  });
});

describe('a glide on ink()', () => {
  it('keeps the chroma release when the extrapolated coverage is zero', () => {
    const results = [
      [0, 0.2, 0, -4],
      [0, 0, 0.2, -4],
    ].map((velocity) => {
      const m = made(ink(), false);
      const g = glide<Part, Pose, number[]>('tint', {
        from: [0.5, 0, 0, 1],
        velocity,
        ms: 250,
        settle: 0,
      });
      const a = { id: 'a' };
      m.cue({ patch: g });
      m.sync(0);
      m.probe(a);
      const release = g.read(a, 0)?.velocity;
      for (const [i, value] of velocity.entries()) expect(release?.[i]).toBeCloseTo(value, 10);
      m.sync(100);
      return m.probe(a).tint;
    });
    const a = results[0]?.[1] as number;
    const b = results[1]?.[2] as number;
    expect(a).toBeGreaterThan(0);
    expect(b).toBeCloseTo(a, 10);
  });

  it('coasts round the hue at the chroma it started at, and a push carries on from there', () => {
    for (const lanes of [false, true]) {
      const g = glide<Part, Pose, number[]>('tint', {
        from: RED,
        velocity: turning(RED, 4),
        ms: 250,
        settle: 0,
      });
      const m = made(ink(), lanes);
      m.cue({ patch: g });
      const a = { id: 'a' };
      for (let t = 0; t <= 100; t += 10) {
        m.sync(t);
        expect(lch(m.probe(a).tint).C, `lanes ${lanes} t=${t}`).toBeCloseTo(C_RED, 9);
      }
      const there = m.probe(a).tint;
      g.push(a, turning(there, -2));
      m.sync(100.0001);
      const next = m.probe(a).tint;
      for (let i = 0; i < 4; i++) expect(next[i]).toBeCloseTo(there[i] as number, 4);
      m.sync(5000);
      const rest = lch(m.probe(a).tint);
      expect(rest.C).toBeCloseTo(C_RED, 9);
      expect(rest.h).toBeCloseTo(lch(there).h - 2 * 0.25, 6);
    }
  });

  it('refuses bounds, which are boxes on the OKLab axes', () => {
    const g = glide<Part, Pose, number[]>('tint', {
      from: RED,
      bounds: [
        [0, -1, -1, 0],
        [1, 1, 1, 1],
      ],
    });
    const m = made(ink(), false);
    expect(() => m.cue({ patch: g })).toThrow(/bounds/);
  });
});

describe('a motion on ink(last())', () => {
  it('goes round the hue too, though the channel has no rest', () => {
    const m = made(ink(last()), false);
    m.cue({
      patch: tween<Part, Pose, number[]>('tint', { from: RED, to: CYAN, ms: 1000, ease: 'linear' }),
    });
    const a = { id: 'a' };
    m.sync(0);
    m.probe(a);
    m.sync(500);
    expect(lch(m.probe(a).tint).C).toBeCloseTo((C_RED + C_CYAN) / 2, 9);
  });
});

describe('a motion on an ink channel', () => {
  it('refuses values of other than four numbers', () => {
    const m = made(ink(), false);
    m.cue({
      patch: tween<Part, Pose, number[]>('tint', { from: wide(RED), to: wide(CYAN), ms: 100 }),
    });
    m.sync(0);
    expect(() => m.probe({ id: 'a' })).toThrow(/four numbers/);
  });
});

it('moves around the hue of a packed ink member beside a scalar', () => {
  const m = made(vec([sum(), ink()]), false);
  const a = { id: 'a' };
  const from = [0, ...wide([0.5, 0.2, 0, 1])];
  const to = [2, ...wide([0.5, -0.2, 0, 1])];
  const motion = tween<Part, Pose, number[]>('tint', { from, to, ms: 100, ease: 'linear' });
  m.cue({ patch: motion });
  m.sync(0);
  m.probe(a);
  const mid = motion.read(a, 50)?.value as number[];
  expect(mid[0]).toBeCloseTo(1);
  expect(lch(mid.slice(1)).C).toBeCloseTo(0.2);
  expect(mid[4]).toBeCloseTo(0.2);
  m.close();
});

describe('a tween on ink() retargeted', () => {
  /** What `read` gives at the release of a retarget to `next` at `at`, before it and after. */
  const handoff = (
    channel: Channel<number[]>,
    opts: { from: number[]; to: number[]; ease: 'linear' | ((u: number) => number) },
    next: number[],
    at: number,
  ) => {
    const m = made(channel, false);
    const t = tween<Part, Pose, number[]>('tint', { ...opts, ms: 1000 });
    const a = { id: 'a' };
    m.cue({ patch: t });
    m.sync(0);
    m.probe(a);
    m.sync(at);
    m.probe(a);
    const before = t.read(a)?.value;
    t.to(a, next);
    m.probe(a);
    const after = t.read(a)?.value;
    m.close();
    return { before, after };
  };
  const packed = (c: number[]) => [0, ...wide(c)];

  it('starts at the signed color it had while its coverage was below 0', () => {
    const ease = (u: number) => u * (2 * u - 1);
    const flat = handoff(ink(), { from: [0, 0, 0, 0], to: RED, ease }, BLUE, 250);
    expect(flat.before?.[3]).toBeCloseTo(-0.125, 12);
    expect(flat.after).toEqual(flat.before);
    const vector = handoff(
      vec([sum(), ink()]),
      { from: packed([0, 0, 0, 0]), to: packed(RED), ease },
      packed(BLUE),
      250,
    );
    expect(vector.before?.[5]).toBeCloseTo(-0.125, 12);
    expect(vector.after).toEqual(vector.before);
  });

  it('starts at the hue it had though its color is nearly gray', () => {
    const gray = oklab(0x808080);
    const opts = { from: RED, to: gray, ease: 'linear' } as const;
    const flat = handoff(ink(), opts, BLUE, 999.8);
    expect(lch(flat.before as number[]).C).toBeGreaterThan(0);
    expect(lch(flat.before as number[]).C).toBeLessThan(1e-4);
    expect(flat.after).toEqual(flat.before);
    const vector = handoff(
      vec([sum(), ink()]),
      { from: packed(RED), to: packed(gray), ease: 'linear' },
      packed(BLUE),
      999.8,
    );
    expect(vector.after).toEqual(vector.before);
  });
});

describe('a motion on a packed ink() from a pose that blended two hues', () => {
  const blended = ink().merge(
    RED.map((x) => x / 2),
    BLUE.map((x) => x / 2),
  );
  const from = [0, ...blended];
  const to = [2, ...blended];
  const a = { id: 'a' };
  const shown = (pose: number[]) => toHex(pose.slice(1));
  const motions = {
    tween: () => tween<Part, Pose, number[]>('tint', { from, to, ms: 100, ease: 'linear' }),
    spring: () => spring<Part, Pose, number[]>('tint', { from, to }),
    glide: () => glide<Part, Pose, number[]>('tint', { from, velocity: [5, 0, 0, 0, 0, 0] }),
  };

  it.each(['tween', 'spring', 'glide'] as const)('holds its chroma through a %s', (kind) => {
    expect(Math.hypot(blended[1] as number, blended[2] as number)).toBeLessThan(
      (blended[3] as number) * 0.9,
    );
    const m = made(vec([sum(), ink()]), false);
    m.cue({ patch: motions[kind]() });
    for (const t of [0, 1, 50, 99]) {
      m.sync(t);
      const pose = m.probe(a).tint;
      expect(shown(pose)).toBe(toHex(blended));
      for (let i = 0; i < 5; i++) expect(pose[i + 1]).toBeCloseTo(blended[i] as number, 12);
    }
    m.close();
  });

  it('carries its chroma and its speed through a retarget', () => {
    const m = made(vec([sum(), ink()]), false);
    const s = spring<Part, Pose, number[]>('tint', { from, to: [2, ...wide(CYAN)], settle: 0 });
    m.cue({ patch: s });
    m.sync(0);
    m.probe(a);
    m.sync(80);
    m.probe(a);
    const before = s.read(a) as { value: number[]; velocity: number[] };
    s.to(a, [1, ...wide(BLUE)]);
    m.probe(a);
    const after = s.read(a) as { value: number[]; velocity: number[] };
    for (let i = 0; i < 6; i++) {
      expect(after.value[i]).toBeCloseTo(before.value[i] as number, 10);
      expect(after.velocity[i]).toBeCloseTo(before.velocity[i] as number, 9);
    }
    m.close();
  });

  it('takes the target’s hue where its own canceled, at the chroma it holds', () => {
    const m = made(vec([sum(), ink()]), false);
    const t = tween<Part, Pose, number[]>('tint', {
      from: [0, 0.5, 0, 0, 0.2, 1],
      to: [0, 0.5, 0.1, 0, 0.1, 1],
      ms: 100,
      ease: 'linear',
    });
    m.cue({ patch: t });
    m.sync(0);
    m.probe(a);
    m.sync(50);
    const pose = m.probe(a).tint;
    for (const [i, x] of [0, 0.5, 0.05, 0, 0.15, 1].entries()) expect(pose[i]).toBeCloseTo(x, 12);
    m.close();
  });

  it('shows a chroma above 0 where a spring runs past gray', () => {
    const m = made(vec([sum(), ink()]), false);
    const s = spring<Part, Pose, number[]>('tint', {
      from: [0, ...wide(RED)],
      to: [0, ...wide(oklab(0x808080))],
      stiffness: 100,
      damping: 2,
      settle: 0,
    });
    m.cue({ patch: s });
    m.sync(0);
    m.probe(a);
    m.sync(300);
    m.probe(a);
    const at = (t: number) => s.read(a, t) as { value: number[]; velocity: number[] };
    const { value, velocity } = at(300);
    const [, , x, y, C] = value as [number, number, number, number, number, number];
    expect(x * (RED[1] as number)).toBeLessThan(0);
    expect(C).toBeCloseTo(Math.hypot(x, y), 12);
    expect(C).toBeGreaterThan(0.01);
    const slope = (((at(300.01).value[4] as number) - C) / 0.01) * 1000;
    expect(velocity[4]).toBeCloseTo(slope, 2);
    m.close();
  });
});
