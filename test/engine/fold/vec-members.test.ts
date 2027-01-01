import { createHistory as tape } from '@weasel-js/history';
import { describe, expect, it } from 'vitest';
import {
  foldAtOf,
  kit,
  last,
  lerpInto,
  mul,
  numericOf,
  sum,
  vec,
} from '../../../src/engine/fold/channels.js';
import { restsAt } from '../../../src/engine/fold/fold.js';
import { mean } from '../../../src/engine/fold/mean.js';
import { role } from '../../../src/engine/fold/roles/rolefold.js';
import { foldAxesApart } from '../../../src/engine/fold/vec/axes.js';
import { rotationsOf } from '../../../src/engine/fold/vec/members.js';
import { mix } from '../../../src/engine/mix/mixer.js';
import type { Channel, Handle, Resting } from '../../../src/types.js';
import { color, ink, oklab } from '../../../src/values/color/color.js';
import { difference, overlay } from '../../../src/values/color/stack-rules.js';
import { affine, matrix } from '../../../src/values/geometry/affine.js';
import { angle, quat } from '../../../src/values/geometry/rotation.js';
import { shortWay } from '../../../src/values/geometry/turns.js';
import { spaceOf } from '../../../src/values/motion/laws/spaces.js';
import { glide, spring, tween } from '../../../src/values/motion/motion.js';
import { keys, patch } from '../../../src/values/motion/patch.js';

const TURN = 2 * Math.PI;
/** A position, a rotation and a heading: six numbers, the middle four a quaternion. */
const TYPED = vec([sum(), quat(), angle({ turn: TURN })]);
const V = TYPED as unknown as Resting<number[]>;
const S = sum();
const Q = quat();
const A = angle({ turn: TURN });

/** A unit quaternion turning `rad` about axis `axis` (0, 1 or 2). */
const about = (axis: number, rad: number): number[] => {
  const q = [0, 0, 0, Math.cos(rad / 2)];
  q[axis] = Math.sin(rad / 2);
  return q;
};
const join = (s: number, q: number[], a: number): number[] => [s, ...q, a];
const quatOf = (v: readonly number[]): number[] => v.slice(1, 5);
const norm = (q: readonly number[]) => Math.hypot(...q);

/** Each member's arithmetic run alone on its part, laid end to end. */
const alone = (
  f: (
    s: Channel<number>,
    q: Channel<number[]>,
    a: Channel<number>,
    part: (v: number[]) => [number, number[], number],
  ) => number[],
) => f(S, Q as unknown as Resting<number[]>, A, (v) => [v[0] as number, quatOf(v), v[5] as number]);

const close = (got: readonly number[], want: readonly number[], digits = 9) => {
  expect(got.length).toBe(want.length);
  for (let i = 0; i < want.length; i++) expect(got[i]).toBeCloseTo(want[i] as number, digits);
};

const x = join(2, about(0, 0.7), 3);
const y = join(-5, about(1, -1.1), -2.9);

describe('vec with a quat member', () => {
  it('lays its members end to end: six numbers, its rest each member rest', () => {
    expect(V.rest).toEqual([0, 0, 0, 0, 1, 0]);
    expect(V.kind).toBe(`vec([sum, quat, angle(${TURN})])`);
    expect(numericOf(V as Channel<unknown>)).toEqual({ op: 'own', axes: 6 });
  });

  it('merges, scales, folds and lerps each member as that member does alone', () => {
    const want = (op: (c: Channel<unknown>, a: unknown, b: unknown) => unknown) =>
      alone((s, q, a, part) => {
        const [xs, xq, xa] = part(x);
        const [ys, yq, ya] = part(y);
        return join(
          op(s as Channel<unknown>, xs, ys) as number,
          op(q as Channel<unknown>, xq, yq) as number[],
          op(a as Channel<unknown>, xa, ya) as number,
        );
      });
    close(
      V.merge(x, y),
      want((c, a, b) => c.merge(a, b)),
    );
    close(
      (V.scale as (v: number[], w: number) => number[])(y, 0.35),
      want((c, _a, b) => (c.scale as (v: unknown, w: number) => unknown)(b, 0.35)),
    );
    close(
      (V.fold as (i: number[], v: number[], w: number) => number[])(x.slice(), y, 0.6),
      want((c, a, b) => c.merge(a, (c.scale as (v: unknown, w: number) => unknown)(b, 0.6))),
    );
    close(
      V.lerp(x, y, 0.3),
      want((c, a, b) => c.lerp(a, b, 0.3)),
    );
    const into = lerpInto(V as Channel<unknown>);
    const out = new Array<number>(6).fill(0);
    expect(into?.(out, x, y, 0.3)).toBe(out);
    close(out, V.lerp(x, y, 0.3));
  });

  it("folds in place on a lane's numbers exactly as its own fold does", () => {
    const W = vec([sum(), mul(), quat(), angle({ turn: TURN })]) as unknown as Resting<number[]>;
    const foldAt = foldAtOf(W as Channel<unknown>);
    expect(foldAt).toBeDefined();
    const held = [0.4, 1.5, ...about(1, 0.7), 3];
    for (const v of [
      [2, 0.5, ...about(0, 1.1), -3],
      [7, 1, ...about(0, 0), 0],
    ]) {
      const values = new Float64Array(14).fill(9);
      values.set(held, 3);
      foldAt?.(values, 3, v, 0.6);
      const want = (W.fold as (i: number[], v: number[], w: number) => number[])(
        held.slice(),
        v,
        0.6,
      );
      expect([...values.subarray(3, 10)]).toEqual(want);
      expect([...values.subarray(0, 3), ...values.subarray(10)]).toEqual(new Array(7).fill(9));
    }
  });

  it('rejects vector operands short of the stored width', () => {
    expect(() => V.merge([4], [1])).toThrow(/vec needs 6 stored axes/);
  });

  it('rests at either sign of the rotation, and a whole turn round on the angle', () => {
    expect(restsAt(V as Channel<unknown>, [0, 0, 0, 0, -1, TURN])).toBe(true);
    expect(restsAt(V as Channel<unknown>, [0, 0, 0, 0, 1, 0.1])).toBe(false);
    expect(restsAt(V as Channel<unknown>, [0, 0, 0.1, 0, 1, 0])).toBe(false);
  });

  it('types its value as its members laid out', () => {
    const c: Resting<[number, number, number, number, number, number]> = TYPED;
    expect(c.rest?.length).toBe(6);
  });
});

interface Wide {
  v: number[];
}
interface Apart {
  s: number;
  q: number[];
  a: number;
}
interface Part {
  id: number;
}
const KW = kit<Wide>({ v: V });
const KA = kit<Apart>({ s: sum(), q: quat(), a: angle({ turn: TURN }) });
const TIMES = [0, 40, 120, 300, 700, 1500, 4000];
const from = join(1, about(0, 0.2), 0.1);
const to = join(9, about(2, 2.4), TURN - 0.1);

/**
 * The vec's value over `TIMES` for a motion `make` builds on it, beside the same motion on its
 * members as channels of their own, laid out the same way.
 */
function both(
  make: <O>(ch: keyof O, from: unknown, to: unknown) => unknown,
  lanes: boolean,
): { wide: number[][]; apart: number[][] } {
  const mw = mix<Part, Wide>(KW, { lanes });
  const ma = mix<Part, Apart>(KA, { lanes });
  const p = { id: 0 };
  mw.cue({ patch: make<Wide>('v', from, to) as never, subjects: [p] });
  ma.cue({ patch: make<Apart>('s', from[0], to[0]) as never, subjects: [p] });
  ma.cue({ patch: make<Apart>('q', quatOf(from), quatOf(to)) as never, subjects: [p] });
  ma.cue({ patch: make<Apart>('a', from[5], to[5]) as never, subjects: [p] });
  const wide: number[][] = [];
  const apart: number[][] = [];
  for (const t of TIMES) {
    mw.sync(t);
    ma.sync(t);
    wide.push([...(mw.probe(p).v as number[])]);
    const o = ma.probe(p);
    apart.push(join(o.s, [...o.q], o.a));
  }
  return { wide, apart };
}

describe('a motion on a vec with a quat member', () => {
  for (const lanes of [true, false]) {
    it(`springs the rotation on its sphere and the rest axis by axis${lanes ? '' : ', lanes off'}`, () => {
      const { wide, apart } = both(
        (ch, f, t) =>
          spring(ch as never, { from: f as never, to: t as never, stiffness: 90, damping: 12 }),
        lanes,
      );
      for (let i = 0; i < TIMES.length; i++) {
        close(wide[i] as number[], apart[i] as number[]);
        expect(norm(quatOf(wide[i] as number[]))).toBeCloseTo(1, 9);
      }
      const last = wide[wide.length - 1] as number[];
      expect(last[0]).toBeCloseTo(9, 6);
      const q = quatOf(last);
      const dot = q.reduce((s, c, i) => s + c * (about(2, 2.4)[i] as number), 0);
      expect(Math.abs(dot)).toBeCloseTo(1, 6);
      // The heading went the short way, so it lands a whole turn from where it was sent.
      expect(shortWay((last[5] as number) - (TURN - 0.1), TURN)).toBeCloseTo(0, 6);
      expect(last[5]).toBeCloseTo(-0.1, 6);
    });

    it(`tweens it along the rotation's arc${lanes ? '' : ', lanes off'}`, () => {
      const { wide, apart } = both(
        (ch, f, t) => tween(ch as never, { from: f as never, to: t as never, ms: 900 }),
        lanes,
      );
      for (let i = 0; i < TIMES.length; i++) {
        close(wide[i] as number[], apart[i] as number[]);
        expect(norm(quatOf(wide[i] as number[]))).toBeCloseTo(1, 9);
      }
      close(quatOf(wide[wide.length - 1] as number[]), about(2, 2.4), 9);
    });

    it(`glides it on the sphere as far as it is flung${lanes ? '' : ', lanes off'}`, () => {
      const m = mix<Part, Wide>(KW, { lanes });
      const p = { id: 0 };
      m.cue({
        patch: glide<Part, Wide, number[]>('v', {
          from,
          velocity: [3, 0.4, -0.2, 0.3, 0, 2],
          ms: 300,
        }),
        subjects: [p],
      });
      for (const t of TIMES) {
        m.sync(t);
        expect(norm(quatOf(m.probe(p).v))).toBeCloseTo(1, 9);
      }
    });
  }

  it('keeps both quat and ink in their own motion spaces', () => {
    const W = vec([ink(), quat()]) as unknown as Resting<number[]>;
    expect(spaceOf(W)).toBeDefined();
    const m = mix<Part, Wide>(kit<Wide>({ v: W }));
    const p = { id: 0 };
    const paint = [0.5, 0.2, 0, 0.2, 1];
    const opposite = [0.5, -0.2, 0, 0.2, 1];
    const s = spring<Part, Wide, number[]>('v', {
      from: [...paint, 0, 0, 0, 1],
      to: [...opposite, 0, 0, 1, 0],
      stiffness: 90,
      damping: 12,
    });
    m.cue({ patch: s, subjects: [p] });
    for (const t of [0, 40, 120, 300]) {
      m.sync(t);
      m.probe(p);
      const got = (s.read(p, t) as { value: number[] }).value;
      expect(norm(got.slice(5, 9))).toBeCloseTo(1, 9);
      expect(Math.hypot(got[1] as number, got[2] as number)).toBeCloseTo(0.2, 9);
    }
  });

  it('refuses a glide with bounds, which box raw numbers', () => {
    const m = mix<Part, Wide>(KW);
    expect(() =>
      m.cue({
        patch: glide<Part, Wide, number[]>('v', {
          from,
          velocity: [1, 0, 0, 0, 0, 0],
          bounds: [
            [-1, -1, -1, -1, -1, -1],
            [1, 1, 1, 1, 1, 1],
          ],
        }),
        subjects: [{ id: 0 }],
      }),
    ).toThrow(/holds a member that is a rotation/);
  });
});

describe('roles and lanes over a vec with a quat member', () => {
  const members = [
    { value: join(1, about(1, 0.8), 3), weight: 0.7 },
    { value: join(5, about(0, 1.8), -3), weight: 0.6 },
    { value: join(0, about(2, -0.6), 0.5), weight: 0.1 },
  ];

  /** The role's value as a mix gives it, each member a voice of one role. */
  const inMix = (lanes: boolean, axes?: number[][]): number[] => {
    const m = mix<number, Wide>(KW, { lanes });
    m.sync(0);
    for (const [i, mem] of members.entries())
      m.cue({
        patch: patch<number, Wide>(0, () => ({ v: mem.value }), { writes: ['v'] }),
        subjects: [0],
        role: 'r',
        freeze: 'after',
        weight: mem.weight,
        ...(axes?.[i] && { axes: { v: axes[i] } }),
      });
    m.sync(16);
    return [...(m.probe(0).v as number[])];
  };

  /** The same members through `role`. */
  const inRole = (axes?: number[][]): number[] => {
    const f = role(V);
    const k = members.length;
    const values = new Float64Array(6 * k);
    const weights = new Float64Array(6 * k);
    members.forEach((mem, i) => {
      for (let a = 0; a < 6; a++) {
        values[a * k + i] = mem.value[a] as number;
        weights[a * k + i] = mem.weight * (axes?.[i]?.[a] ?? 1);
      }
    });
    const out = new Float64Array(6);
    f(values, weights, k, out, 0);
    return [...out];
  };

  for (const lanes of [true, false])
    it(`role() gives what a mix gives, the rotation folded whole${lanes ? '' : ', lanes off'}`, () => {
      const want = inMix(lanes);
      close(inRole(), want);
      expect(norm(quatOf(want))).toBeCloseTo(1, 9);
    });

  it('weighs a member by axis, the rotation at one weight across its axes', () => {
    const axes = [
      [1, 0, 0, 0, 0, 1],
      [0, 1, 1, 1, 1, 1],
      [1, 1, 1, 1, 1, 0],
    ];
    const want = inMix(false, axes);
    close(inRole(axes), want);
    expect(norm(quatOf(want))).toBeCloseTo(1, 9);
  });

  it('refuses axis weights that split the rotation', () => {
    const m = mix<number, Wide>(KW);
    expect(() =>
      m.cue({
        patch: patch<number, Wide>(0, () => ({ v: members[0]?.value as number[] }), {
          writes: ['v'],
        }),
        subjects: [0],
        axes: { v: [1, 1, 0.5, 1, 1, 1] },
      }),
    ).toThrow(/one member, which weighs as a whole/);
  });

  it('puts keys on it on a lane, folding as with lanes off', () => {
    const read = (lanes: boolean) => {
      const m = mix<Part, Wide>(KW, { lanes });
      m.cue({
        patch: keys<Part, Wide>(800, [
          { at: 0, delta: { v: join(0, about(0, 0.3), 3) } },
          { at: 0.5, delta: { v: join(4, about(1, 2.9), -3) } },
          { at: 1, delta: { v: join(-6, about(2, -1), 0.5) } },
        ]),
        loop: true,
      });
      m.cue({
        patch: keys<Part, Wide>(500, [
          { at: 0, delta: { v: join(1, about(2, 0.5), 1) } },
          { at: 1, delta: { v: join(2, about(0, -0.5), -1) } },
        ]),
        loop: true,
        weight: 0.6,
      });
      const out: number[][] = [];
      let on = false;
      for (const t of [0, 60, 150, 320, 600, 900]) {
        m.sync(t);
        for (const id of [0, 1, 2]) out.push([...(m.probe({ id }).v as number[])]);
        for (const v of m.describe().voices) on ||= v.lane.on;
      }
      return { out, on };
    };
    const laned = read(true);
    const general = read(false);
    expect(laned.on).toBe(true);
    for (let i = 0; i < general.out.length; i++) {
      close(laned.out[i] as number[], general.out[i] as number[]);
      expect(norm(quatOf(laned.out[i] as number[]))).toBeCloseTo(1, 9);
    }
  });
});

/** Angular velocity of `q` moving at `dq`: the vector part of 2 conj(q) ⊗ dq. */
const omegaOf = (q: readonly number[], dq: readonly number[]): number[] => {
  const [x, y, z, w] = q as [number, number, number, number];
  const [bx, by, bz, bw] = dq as [number, number, number, number];
  return [
    2 * (w * bx - x * bw - y * bz + z * by),
    2 * (w * by + x * bz - y * bw - z * bx),
    2 * (w * bz - x * by + y * bx - z * bw),
  ];
};

describe('replaces on a vec with a quat member', () => {
  const frame = (m: { sync(t: number): void; probe(s: Part): unknown }, t: number, p: Part) => {
    m.sync(t);
    m.probe(p);
  };
  const fling = (f: number[], t: number[]) =>
    spring<Part, Wide, number[]>('v', { from: f, to: t, stiffness: 60, damping: 0.4 });

  it('sums the rotation as angular velocity and turns it into a rate where it starts', () => {
    const m = mix<Part, Wide>(KW);
    const p = { id: 0 };
    const one: Handle<Part> = m.cue({
      patch: fling(join(0, about(0, 0.1), 0), join(4, about(0, 2), 1)),
      subjects: [p],
      tags: ['k'],
    });
    const two: Handle<Part> = m.cue({
      patch: fling(join(0, about(1, 1.2), 0), join(-2, about(2, -1.5), -1)),
      subjects: [p],
      tags: ['k'],
    });
    frame(m, 0, p);
    frame(m, 40, p);
    const r1 = one.read(p) as { value: number[]; velocity: number[] };
    const r2 = two.read(p) as { value: number[]; velocity: number[] };
    const w1 = omegaOf(quatOf(r1.value), quatOf(r1.velocity));
    const w2 = omegaOf(quatOf(r2.value), quatOf(r2.velocity));
    const sumW = w1.map((w, i) => w + (w2[i] as number));
    const start = join(3, about(2, 0.9), 2);
    const velocity = m.velocity(p, { tag: 'k' }) as number[];
    // mix.velocity turns the summed angular velocity back at the first voice's rotation.
    close(omegaOf(quatOf(r1.value), quatOf(velocity)), sumW);
    const next = m.cue({
      patch: spring<Part, Wide, number[]>('v', { from: start, to: start }),
      subjects: [p],
      replaces: 'k',
    });
    frame(m, 56, p);
    const got = next.read(p, 0) as { value: number[]; velocity: number[] };
    close(got.value, start);
    close(omegaOf(quatOf(start), quatOf(got.velocity)), sumW);
    expect(got.velocity[0]).toBeCloseTo((r1.velocity[0] as number) + (r2.velocity[0] as number), 9);
    expect(got.velocity[5]).toBeCloseTo((r1.velocity[5] as number) + (r2.velocity[5] as number), 9);
    // The rate is tangent to the sphere where the stretch starts.
    const along = quatOf(start).reduce((s, c, i) => s + c * (quatOf(got.velocity)[i] as number), 0);
    expect(along).toBeCloseTo(0, 9);
  });

  it('does the same for a quat channel alone', () => {
    interface R {
      q: number[];
    }
    const m = mix<Part, R>(kit<R>({ q: quat() }));
    const p = { id: 0 };
    const spin = (f: number[], t: number[]) =>
      spring<Part, R, number[]>('q', { from: f, to: t, stiffness: 60, damping: 0.4 });
    const one = m.cue({ patch: spin(about(0, 0.1), about(0, 2)), subjects: [p], tags: ['k'] });
    const two = m.cue({ patch: spin(about(1, 1.2), about(2, -1.5)), subjects: [p], tags: ['k'] });
    frame(m as never, 0, p);
    frame(m as never, 40, p);
    const r1 = one.read(p) as { value: number[]; velocity: number[] };
    const r2 = two.read(p) as { value: number[]; velocity: number[] };
    const sumW = omegaOf(r1.value, r1.velocity).map(
      (w, i) => w + (omegaOf(r2.value, r2.velocity)[i] as number),
    );
    const start = about(2, 0.9);
    const next = m.cue({
      patch: spring<Part, R, number[]>('q', { from: start, to: start }),
      subjects: [p],
      replaces: 'k',
    });
    frame(m as never, 56, p);
    const got = next.read(p, 0) as { value: number[]; velocity: number[] };
    close(omegaOf(start, got.velocity), sumW);
  });
});

it('composes a one-axis array and a rest-less array as members', () => {
  const one = vec([vec(1, sum()), sum()]);
  expect(one.rest).toEqual([0, 0]);
  expect(one.merge([2, 3], [4, 5])).toEqual([6, 8]);
  const withLast = vec([vec(2, last<number>()), sum()]);
  expect(withLast.merge([1, 2, 3], [4, 5, 6])).toEqual([4, 5, 9]);
  const out = new Float64Array(2);
  role(one)([2, 4, 6, 8], [0.5, 0.5, 0.5, 0.5], 2, out, 0);
  expect(Array.from(out)).toEqual([3, 7]);
});

it('uses member shapes for axis weighting even when zero-width members balance wide ones', () => {
  const channel = vec([vec(0, sum()), vec(2, sum())]);
  const m = mix<Part, { v: [number, number] }>(kit({ v: channel }));
  m.cue({
    patch: patch(100, () => ({ v: [4, 6] }), { writes: ['v'] }),
    axes: { v: [0.5, 0.5] },
  });
  m.sync(0);
  expect(m.probe({ id: 0 }).v).toEqual([2, 3]);
});

it('uses the channel as the receiver of custom scale methods', () => {
  const ch: Resting<number> = {
    ...sum(),
    rest: 1,
    scale(value, w) {
      return (this.rest as number) + (value - (this.rest as number)) * w;
    },
  };
  expect(vec(2, ch).scale?.([3, 5], 0.5)).toEqual([2, 3]);
  expect(vec([ch, ch]).scale?.([3, 5], 0.5)).toEqual([2, 3]);
  const m = mix<Part, { v: [number, number] }>(kit({ v: vec([ch, ch]) }));
  m.cue({
    patch: patch(100, () => ({ v: [3, 5] }), { writes: ['v'] }),
    axes: { v: [0.5, 0.5] },
  });
  m.sync(0);
  expect(m.probe({ id: 0 }).v).toEqual([3, 4]);
});

it('preserves the angular and quaternion arithmetic of nested members', () => {
  const channel = vec([sum(), vec([angle({ turn: 360 }), quat()])]) as unknown as Resting<number[]>;
  expect(restsAt(channel as Channel<unknown>, [0, 360, 0, 0, 0, -1])).toBe(true);
  expect(rotationsOf(channel as Channel<unknown>)).toEqual([2]);
  const linear = vec([sum(), vec([angle({ turn: 360 }), sum()])]) as unknown as Resting<number[]>;
  const m = mix<Part, Wide>(kit({ v: linear }));
  const t = tween<Part, Wide, number[]>('v', {
    from: [0, 350, 0],
    to: [0, 10, 0],
    ms: 100,
    ease: 'linear',
  });
  const p = { id: 0 };
  m.cue({ patch: t, subjects: [p] });
  m.sync(0);
  m.probe(p);
  expect(t.read(p, 50)?.value[1]).toBeCloseTo(360);
});

it.each([true, false])('averages mixed and wide role headings circularly (lanes=%s)', (lanes) => {
  for (const wide of [false, true]) {
    const heading = angle({ turn: 360 });
    const channel = (wide ? vec([heading, quat()]) : vec([heading, mul()])) as unknown as Resting<
      number[]
    >;
    const m = mix<Part, Wide>(kit({ v: channel }), { lanes });
    for (const h of [120, 240, 0])
      m.cue({
        patch: keys<Part, Wide>(100, [{ at: 0, delta: { v: wide ? [h, 0, 0, 0, 1] : [h, 1] } }]),
        role: 'headings',
        axes: wide ? { v: [1, 1, 1, 1, 1] } : undefined,
      });
    m.sync(0);
    expect(m.probe({ id: 0 }).v[0]).toBeCloseTo(0);
    const axes = channel.rest?.length ?? 0;
    const values = [120, 240, 0];
    for (let a = 1; a < axes; a++) values.push(...new Array(3).fill(channel.rest?.[a]));
    const out = new Float64Array(axes);
    role(channel)(values, new Array<number>(values.length).fill(1), 3, out, 0);
    expect(out[0]).toBeCloseTo(0);
  }
});

it.each([true, false])(
  'preserves packed ink through vector folding and roles (lanes=%s)',
  (lanes) => {
    const paint = ink();
    const channel = vec([sum(), paint]) as unknown as Resting<number[]>;
    const red = oklab(0xff0000);
    const contribution = [2, ...(paint.scale?.(red, 1) ?? [])];
    const expected = [2, ...(paint.fold?.(paint.rest?.slice() ?? [], red, 1) ?? [])];
    expect(channel.fold?.(channel.rest?.slice() ?? [], contribution, 1)).toEqual(expected);
    const flat = new Float64Array(6);
    role(channel)(contribution, new Array<number>(6).fill(1), 1, flat, 0);
    expect(Array.from(flat)).toEqual(expected);
    for (const axial of [false, true]) {
      const m = mix<Part, Wide>(kit({ v: channel }), { lanes });
      m.cue({
        patch: patch(100, () => ({ v: contribution }), { writes: ['v'] }),
        role: 'paint',
        axes: axial ? { v: new Array<number>(6).fill(1) } : undefined,
      });
      m.sync(0);
      expect(m.probe({ id: 0 }).v).toEqual(expected);
    }
  },
);

it('keeps the operands of a wide vector callback intact across reentry', () => {
  let outer: Resting<[number, number, number]>;
  const channel: Resting<[number, number]> = {
    ...vec(2, sum()),
    lerp(a, b, u) {
      outer.merge([20, 40, 0], [30, 50, 0]);
      return [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u];
    },
  };
  outer = vec([channel, sum()]);
  expect(outer.lerp([2, 6, 0], [4, 8, 0], 0.5)).toEqual([3, 7, 0]);
});

it.each([false, true])(
  'uses the combined straight distance for length settling (nested=%s)',
  (nested) => {
    const channel = (nested
      ? vec([sum(), vec([quat(), sum()])])
      : vec([sum(), quat(), sum()])) as unknown as Resting<number[]>;
    const m = mix<Part, Wide>(kit({ v: channel }));
    const s = spring<Part, Wide, number[]>('v', {
      from: [0.08, 0, 0, 0, 1, 0.08],
      to: [0, 0, 0, 0, 1, 0],
      settle: 0.1,
      settleBy: 'length',
    });
    const p = { id: 0 };
    m.cue({ patch: s, subjects: [p] });
    m.sync(0);
    m.probe(p);
    expect(s.read(p, 0)?.value).toEqual([0.08, 0, 0, 0, 1, 0.08]);
    expect(s.read(p, 2000)?.value).toEqual([0, 0, 0, 0, 1, 0]);
  },
);

it.each([false, true])('resolves a heading with a replacement member (wide=%s)', (wide) => {
  const heading = angle();
  const channel = (wide
    ? vec([heading, quat(), last<number>()])
    : vec([heading, last<number>()])) as unknown as Resting<number[]>;
  const m = mix<Part, Wide>(kit({ v: channel }), { lanes: false });
  for (const [head, last] of [
    [350, 1],
    [10, 2],
  ] as const) {
    const v = wide ? [head, ...about(0, 0), last] : [head, last];
    m.cue({ patch: patch(100, () => ({ v }), { writes: ['v'] }), role: 'bearing' });
  }
  m.sync(0);
  const out = m.probe({ id: 0 }).v;
  expect(shortWay(out[0] as number, 360)).toBeCloseTo(0);
  expect(out.at(-1)).toBe(2);
});

it('uses the circular mean on an angle held inside a vector member', () => {
  const channel = vec([vec(1, angle()), sum()]) as unknown as Resting<number[]>;
  const m = mix<Part, Wide>(kit({ v: channel }), { lanes: false });
  for (const direction of [120, 240, 0]) {
    m.cue({ patch: patch(100, () => ({ v: [direction, 0] }), { writes: ['v'] }), role: 'bearing' });
  }
  m.sync(0);
  expect(shortWay(m.probe({ id: 0 }).v[0] as number, 360)).toBeCloseTo(0);
});

it.each([
  [false, false],
  [true, false],
  [false, true],
])(
  'refuses a compact ink member that would borrow the next axis (lanes=%s, weighted=%s)',
  (lanes, weighted) => {
    const channel = vec([ink(), sum()]) as unknown as Resting<number[]>;
    const v = [...oklab(0xff0000), 2];
    const m = mix<Part, Wide>(kit({ v: channel }), { lanes });
    m.cue({
      patch: patch(100, () => ({ v }), { writes: ['v'] }),
      axes: weighted ? { v: [1, 1, 1, 1, 1, 1] } : undefined,
    });
    m.sync(0);
    expect(() => m.probe({ id: 0 })).toThrow(/vec needs 6 stored axes/);
  },
);

it('keeps straight axis settling stable around a quaternion', () => {
  const results = [true, false].map((between) => {
    const channel = (between
      ? vec([sum(), quat(), sum()])
      : vec([sum(), sum(), quat()])) as unknown as Resting<number[]>;
    const m = mix<Part, Wide>(kit({ v: channel }));
    const q = about(0, 0);
    const v = (a: number, b: number) => (between ? [a, ...q, b] : [a, b, ...q]);
    const s = spring<Part, Wide, number[]>('v', { from: v(0.08, 0.2), to: v(0, 0), settle: 0.1 });
    const p = { id: 0 };
    m.cue({ patch: s, subjects: [p] });
    m.sync(0);
    m.probe(p);
    return s.read(p, 0)?.value[0];
  });
  expect(results).toEqual([0.08, 0.08]);
});

it('settles using the joint length of the straight and angular solve coordinates', () => {
  const channel = vec([sum(), quat()]) as unknown as Resting<number[]>;
  const m = mix<Part, Wide>(kit({ v: channel }));
  const from = [0.08, ...about(0, 0.08)];
  const to = [0, ...about(0, 0)];
  const s = spring<Part, Wide, number[]>('v', { from, to, settle: 0.1, settleBy: 'length' });
  const p = { id: 0 };
  m.cue({ patch: s, subjects: [p] });
  m.sync(0);
  m.probe(p);
  expect(s.read(p, 0)?.value[0]).toBeCloseTo(from[0] as number);
  expect(s.read(p, 0)?.value[1]).toBeCloseTo(from[1] as number);
  expect(s.read(p, 2000)?.value).toEqual(to);
});

it('requires a stored width for an array replacement member at the type boundary', () => {
  const check = (snap: boolean) => {
    const xy = snap ? last<[number, number]>() : vec(2, sum());
    const reversed = snap ? vec(2, sum()) : last<[number, number]>();
    const lerp = (a: [number, number], _b: [number, number]) => a;
    // @ts-expect-error one arm of the member does not have a stored width
    vec([xy, sum()]);
    // @ts-expect-error the order of the arms does not supply a width
    vec([reversed, sum()]);
    // @ts-expect-error a widthless array mean cannot be packed
    vec([mean({ lerp }), sum()]);
    // @ts-expect-error an optional width does not guarantee storage
    vec([mean({ lerp, width: snap ? 2 : undefined }), sum()]);
    vec([mean({ lerp, width: 2 }), sum()]);
    // @ts-expect-error the widthless mean still needs a width when the other arm has one
    vec([snap ? mean({ lerp, width: 2 }) : mean({ lerp }), sum()]);
    vec([snap ? vec(2, last<number>()) : vec(2, sum()), mean()]);
    // @ts-expect-error a tuple typed as a replacement does not carry a stored width
    vec([last<[number, number]>(), sum()]);
    // @ts-expect-error an open array replacement does not carry a stored width either
    vec([last<number[]>(), sum()]);
  };
  expect(check).toBeTypeOf('function');
});

it('requires a definite width or rest for custom array members', () => {
  const check = () => {
    const open: Channel<number[]> = { merge: (_a, b) => b, lerp: (a) => a };
    const optional: Channel<number[]> & { width?: number } = open;
    // @ts-expect-error no stored width or array rest
    vec([open, sum()]);
    // @ts-expect-error optional width does not establish a layout
    vec([optional, sum()]);
    vec([{ ...open, width: 2 }, sum()]);
    vec([{ ...open, rest: [0, 0] }, sum()]);
    vec([color(last()), ink(last()), sum()]);
  };
  expect(check).toBeTypeOf('function');
});

it('requires each packed member to have a definite rest for required fields', () => {
  const check = (rest: number | undefined) => {
    const maybe = vec([{ ...sum(), rest }, sum()]);
    // @ts-expect-error the packed rest may be absent
    kit<{ v: [number, number] }>({ v: maybe });
    kit<{ v?: [number, number] }>({ v: maybe });
    kit<{ v: [number, number] }>({ v: vec([sum(), sum()]) });
  };
  expect(check).toBeTypeOf('function');
});

it('uses the current scale of a repeated vector member in both folds', () => {
  const axis = sum();
  const channel = vec(2, axis) as unknown as Resting<number[]>;
  axis.scale = (v, w) => v * w * w;
  for (const axes of [undefined, { v: [1, 1] }]) {
    const m = mix<Part, Wide>(kit({ v: channel }), { lanes: false });
    m.cue({ patch: patch(100, () => ({ v: [8, 4] }), { writes: ['v'] }), weight: 0.5, axes });
    m.sync(0);
    expect(m.probe({ id: 0 }).v).toEqual([2, 1]);
  }
});

it('uses the current lerp of a nested vector member', () => {
  const inner = vec(2, sum());
  const outer = vec([inner, sum()]);
  inner.lerp = (a, b, u) => (u < 1 ? a : b);
  expect(outer.lerp([0, 0, 0], [10, 20, 30], 0.5)).toEqual([0, 0, 15]);
});

it.each(['plain', 'lanes', 'axes', 'role'] as const)(
  'initializes a packed custom accumulator with its copier (%s)',
  (path) => {
    const member = vec(2, sum());
    const copied = new WeakSet<number[]>();
    member.copy = (v) => {
      const out: [number, number] = [...v];
      copied.add(out);
      return out;
    };
    member.fold = (out, v) => {
      expect(copied.has(out)).toBe(true);
      out[0] += v[0];
      out[1] += v[1];
      return out;
    };
    const channel = vec([member, sum()]) as unknown as Resting<number[]>;
    if (path === 'role') {
      const out = new Float64Array(3);
      role(channel)([3, 4, 5], [1, 1, 1], 1, out, 0);
      expect(Array.from(out)).toEqual([3, 4, 5]);
      return;
    }
    const m = mix<Part, Wide>(kit({ v: channel }), { lanes: path === 'lanes' });
    m.cue({
      patch: patch(100, () => ({ v: [3, 4, 5] }), { writes: ['v'] }),
      axes: path === 'axes' ? { v: [1, 1, 1] } : undefined,
    });
    m.sync(0);
    expect(m.probe({ id: 0 }).v).toEqual([3, 4, 5]);
  },
);

it.each([false, true])('lets packed members define their own rest (lanes=%s)', (lanes) => {
  const loose = sum();
  loose.equals = (v, rest) => Math.abs(v - rest) < 0.01;
  const strict = vec(2, sum());
  strict.equals = (v, rest) => v[0] === rest[0] && v[1] === rest[1];
  const channel = vec([angle(), vec([loose, strict])]) as unknown as Resting<number[]>;
  expect(restsAt(channel as Channel<unknown>, [360, 0.005, 0, 0])).toBe(true);
  expect(restsAt(channel as Channel<unknown>, [0, 0, 1e-10, 0])).toBe(false);
  const m = mix<Part, Wide>(kit({ v: channel }), { lanes });
  const subject = { id: 0 };
  m.cue({ patch: patch(100, () => ({ v: [0, 0.005, 0, 0] }), { writes: ['v'] }) });
  m.sync(0);
  m.probe(subject);
  expect(m.atRest(subject)).toBe(true);
});

it('settles a drift by the joint speed of its straight and rotation axes', () => {
  const channel = vec([sum(), quat()]) as unknown as Resting<number[]>;
  const launch = (speed: number, settleBy?: 'length') => {
    const m = mix<Part, Wide>(kit({ v: channel }));
    const identity = [0, ...about(0, 0)];
    const s = spring<Part, Wide, number[]>('v', {
      from: identity,
      to: identity,
      velocity: [speed, speed / 2, 0, 0, 0],
      stiffness: 0,
      damping: 0,
      settle: 0.1,
      settleBy,
    });
    const p = { id: 0 };
    m.cue({ patch: s, subjects: [p] });
    m.sync(0);
    m.probe(p);
    return s.read(p, 1000)?.value;
  };
  close(launch(0.08, 'length') as number[], [0.08, ...about(0, 0.08)]);
  close(launch(0.05, 'length') as number[], [0, ...about(0, 0)]);
  close(launch(0.08) as number[], [0, ...about(0, 0)]);
});

it.each([
  [false, false],
  [false, true],
  [true, false],
  [true, true],
])('travels packed ordered colors as one color (hue=%s, lanes=%s)', (hue, lanes) => {
  const member = (hue ? ink : color)(overlay({ layers: 2 })) as unknown as Required<
    Channel<number[]>
  >;
  const channel = vec([sum(), member, quat()]) as unknown as Resting<number[]>;
  const red = member.scale(oklab(0xff0000), 1);
  const blue = member.merge(member.scale(oklab(0x0000ff), 0.5), member.scale(oklab(0x0000ff), 0.5));
  const rotation = about(0, 0);
  const from = [0, ...red, ...rotation];
  const to = [10, ...blue, ...rotation];
  const m = mix<Part, Wide>(kit({ v: channel }), { lanes });
  const p = { id: 0 };
  m.cue({
    patch: tween<Part, Wide, number[]>('v', { from, to, ms: 100, ease: (u) => u }),
    subjects: [p],
  });
  for (const t of [25, 50, 75]) {
    m.sync(t);
    close(m.probe(p).v, [t / 10, ...member.lerp(red, blue, t / 100), ...rotation], 6);
  }
});

it('keeps a packed ordered ink spring continuous through a retarget and seek', () => {
  const member = ink(overlay({ layers: 2 })) as unknown as Required<Channel<number[]>>;
  const channel = vec([member, sum()]) as unknown as Resting<number[]>;
  const red = [...member.scale(oklab(0xff0000), 1), 0];
  const blue = [...member.scale(oklab(0x0000ff), 1), 2];
  const green = [...member.scale(oklab(0x00ff00), 1), 3];
  const m = mix<Part, Wide>(kit({ v: channel }), { history: { ms: 500, tape } });
  const p = { id: 0 };
  const motion = spring<Part, Wide, number[]>('v', { from: red, to: blue });
  m.cue({ patch: motion, subjects: [p] });
  m.sync(0);
  m.probe(p);
  m.sync(50);
  const before = m.probe(p).v;
  motion.to(p, green, 50);
  close(m.probe(p).v, before, 6);
  m.sync(100);
  const after = m.probe(p).v;
  expect(after).not.toEqual(before);
  m.sync(150);
  m.seek(100);
  close(m.probe(p).v, after, 6);
});

it('keeps packed ordered color velocity when set to the channel rest', () => {
  const member = color(overlay({ layers: 2 })) as unknown as Required<Channel<number[]>>;
  const channel = vec([member, sum()]) as unknown as Required<Channel<number[]>>;
  const from = [...member.scale(oklab(0xff0000), 1), 0];
  const to = [...member.scale(oklab(0x0000ff), 1), 0];
  const m = mix<Part, Wide>(kit({ v: channel }));
  const p = { id: 0 };
  const motion = spring<Part, Wide, number[]>('v', { from, to });
  m.cue({ patch: motion, subjects: [p] });
  m.sync(0);
  m.probe(p);
  m.sync(50);
  const before = motion.read(p, 50)?.velocity as number[];
  expect(before.some((v) => v !== 0)).toBe(true);
  motion.set(p, channel.rest, 50);
  close(motion.read(p, 50)?.velocity as number[], before, 6);
});

it('shares a motion between vecs built apart over stacks of one width and way, and no others', () => {
  const packed = (hue: boolean, layers: number) =>
    vec([sum(), (hue ? ink : color)(overlay({ layers }))]) as unknown as Resting<number[]>;
  const onto = (first: Resting<number[]>, second: Resting<number[]>) => {
    const zeros = (first.rest as number[]).slice();
    const motion = spring<Part, Wide, number[]>('v', { from: zeros, to: [1, ...zeros.slice(1)] });
    const p = { id: 0 };
    mix<Part, Wide>(kit({ v: first })).cue({ patch: motion, subjects: [p] });
    return () => mix<Part, Wide>(kit({ v: second })).cue({ patch: motion, subjects: [p] });
  };
  for (const hue of [false, true]) {
    expect(onto(packed(hue, 2), packed(hue, 2))).not.toThrow();
    expect(onto(packed(hue, 2), packed(!hue, 2))).toThrow();
    expect(onto(packed(hue, 2), packed(hue, 3))).toThrow();
  }
});

it('packs a rest-less custom array at its declared width', () => {
  const pair = {
    width: 2,
    merge: (a: number[], b: number[]) => a.slice(0, 1).concat(b.slice(1)),
    lerp: (a: number[], b: number[], u: number) => (u < 0.5 ? a : b),
  };
  const packed = vec([pair, sum()]);
  expect(packed.merge([1, 2, 3], [4, 5, 6])).toEqual([1, 5, 9]);
});

it.each([
  [0.08, 1, false],
  [1, 0.08, false],
  [1, 0.08, true],
])(
  'keeps every axis moving until a packed spring can land (%s, %s, affine=%s)',
  (distance, rotation, transform) => {
    const channel = (transform
      ? vec([sum(), affine()])
      : vec([sum(), quat()])) as unknown as Resting<number[]>;
    const m = mix<Part, Wide>(kit({ v: channel }));
    const value = (x: number, rotate: number) => [
      x,
      ...(transform ? matrix({ rotate }) : about(0, rotate)),
    ];
    const from = value(distance, rotation);
    const to = value(0, 0);
    const s = spring<Part, Wide, number[]>('v', { from, to, settle: 0.1 });
    const p = { id: 0 };
    m.cue({ patch: s, subjects: [p] });
    m.sync(0);
    m.probe(p);
    close(s.read(p, 0)?.value as number[], from);
    close(s.read(p, 2000)?.value as number[], to);
  },
);

it.each([false, true])('settles affine drift in solve coordinates (packed=%s)', (packed) => {
  const channel = (packed ? vec([affine(), quat()]) : affine()) as unknown as Resting<number[]>;
  for (const settleBy of [undefined, 'length'] as const) {
    for (const [scale, speed] of [
      [0.25, 0.2],
      [4, 0.05],
    ] as const) {
      const m = mix<Part, Wide>(kit({ v: channel }));
      const position = (rotate: number) => [
        ...matrix({ scale, rotate }),
        ...(packed ? about(0, 0) : []),
      ];
      const rate = scale * speed;
      const s = spring<Part, Wide, number[]>('v', {
        from: position(0),
        to: position(0),
        velocity: [0, rate, -rate, 0, 0, 0, ...(packed ? [0, 0, 0, 0] : [])],
        stiffness: 0,
        damping: 0,
        settle: 0.1,
        settleBy,
      });
      const p = { id: 0 };
      m.cue({ patch: s, subjects: [p] });
      m.sync(0);
      m.probe(p);
      close(s.read(p, 1000)?.value as number[], position(speed > 0.1 ? speed : 0));
    }
  }
});

it.each([
  [0, 'length'],
  [10, 'length'],
  [0, undefined],
  [10, undefined],
] as const)(
  'estimates joint packed spring landing (damping=%s, settleBy=%s)',
  (damping, settleBy) => {
    const channel = vec([sum(), quat()]) as unknown as Resting<number[]>;
    const m = mix<Part, Wide>(kit({ v: channel }));
    const p = { id: 0 };
    const h = m.cue({
      subjects: [p],
      patch: spring<Part, Wide, number[]>('v', {
        from: [0.08, ...about(0, settleBy === 'length' ? 0.08 : 0)],
        velocity: settleBy === 'length' ? undefined : [0, 0.4, 0, 0, 0],
        to: [0, ...about(0, 0)],
        stiffness: 100,
        mass: 1,
        damping,
        settle: 0.1,
        settleBy,
      }),
    });
    m.sync(0);
    m.probe(p);
    expect(h.landed).toBe(false);
    if (damping === 0) expect(h.landsIn).toBe(Infinity);
    else {
      if (settleBy === 'length') expect(h.landsIn).toBeGreaterThan(0);
      else expect(Number.isFinite(h.landsIn)).toBe(true);
      m.sync(2000);
      m.probe(p);
      expect(h.landed).toBe(true);
    }
  },
);

it('keeps a packed role accumulator separate from a borrowed lerp result', () => {
  const buffer = [0, 0];
  const pair: Resting<number[]> = {
    rest: [0, 0],
    merge: (a, b) => a.map((x, i) => x + (b[i] as number)),
    scale: (a, w) => a.map((x) => x * w),
    lerp(a, b, u) {
      buffer.fill(0);
      for (let i = 0; i < 2; i++) buffer[i] = (a[i] as number) * (1 - u) + (b[i] as number) * u;
      return buffer;
    },
  };
  const channel = vec([angle(), pair]) as unknown as Resting<number[]>;
  const m = mix<Part, Wide>(kit({ v: channel }), { lanes: false });
  for (const x of [3, 6, 9])
    m.cue({
      patch: keys<Part, Wide>(100, [{ at: 0, delta: { v: [0, x, x + 3] } }]),
      role: 'alternatives',
    });
  m.sync(0);
  close(m.probe({ id: 0 }).v, [0, 6, 9]);
  const out = new Float64Array(3);
  role(channel)([0, 0, 0, 3, 6, 9, 6, 9, 12], new Float64Array(9).fill(1), 3, out, 0);
  close(Array.from(out), [0, 6, 9]);
});

it('keeps a packed ink sample when its easing reads another tween', () => {
  const channel = vec([ink(), sum()]) as unknown as Resting<number[]>;
  const paint = ink();
  const stop = (color: number, x: number) => [...(paint.scale?.(oklab(color), 1) ?? []), x];
  const p = { id: 0 };
  const play = (from: number[], to: number[], ease: (u: number) => number) => {
    const m = mix<Part, Wide>(kit({ v: channel }), { lanes: false });
    const motion = tween<Part, Wide, number[]>('v', { from, to, ms: 100, ease });
    m.cue({ patch: motion, subjects: [p] });
    m.sync(0);
    m.probe(p);
    return motion;
  };
  const inner = play(stop(0x00ff00, 4), stop(0x0000ff, 8), (u) => u * u);
  const from = stop(0xff0000, 0);
  const to = stop(0xffff00, 2);
  const expected = play(from, to, (u) => u).read(p, 50);
  const outer = play(from, to, (u) => {
    inner.read(p, 25);
    return u;
  });
  const sample = outer.read(p, 50);
  close(sample?.value as number[], expected?.value as number[]);
  close(sample?.velocity as number[], expected?.velocity as number[]);
});

it.each([false, true])(
  'uses a custom vector lerp only for uniform role weights (uneven=%s)',
  (uneven) => {
    const channel = vec([sum(), sum()]);
    channel.lerp = (a, b, u) => (u < 1 ? a : b);
    const m = mix<Part, Wide>(kit({ v: channel }), { lanes: false, history: { ms: 500, tape } });
    for (const [x, axes] of [
      [2, undefined],
      [10, uneven ? [1, 0.5] : [1, 1]],
      [100, [0, 0]],
    ] as const)
      m.cue({
        patch: keys<Part, Wide>(100, [{ at: 0, delta: { v: [x, x] } }]),
        role: 'alternatives',
        weight: 0.5,
        axes: axes === undefined ? undefined : { v: axes },
      });
    const p = { id: 0 };
    const expected = uneven ? [6, 3.5] : [2, 2];
    m.sync(0);
    close(m.probe(p).v, expected);
    m.sync(125);
    close(m.probe(p).v, [0, 0]);
    m.seek(0);
    close(m.probe(p).v, expected);
    const out = new Float64Array(2);
    role(channel)([2, 10, 100, 2, 10, 100], [0.5, 0.5, 0, 0.5, uneven ? 0.25 : 0.5, 0], 3, out, 0);
    close(Array.from(out), expected);
  },
);

it('uses a nested vector lerp even beside a heading', () => {
  const inner = vec([angle(), sum()]);
  inner.lerp = (a, b, u) => (u < 1 ? a : b);
  const channel = vec([inner, sum()]);
  const m = mix<Part, Wide>(kit({ v: channel }), { lanes: false });
  for (const x of [2, 10])
    m.cue({
      patch: keys<Part, Wide>(100, [{ at: 0, delta: { v: [0, x, 0] } }]),
      role: 'alternatives',
      weight: 0.5,
    });
  m.sync(0);
  close(m.probe({ id: 0 }).v, [0, 2, 0]);
  const out = new Float64Array(3);
  role(channel)([0, 0, 2, 10, 0, 0], new Float64Array(6).fill(0.5), 2, out, 0);
  close(Array.from(out), [0, 2, 0]);
});

it.each([undefined, 'alternatives'])(
  'uses the whole custom fold at equal axis weights (%s)',
  (group) => {
    const channel = vec([angle(), sum()]);
    channel.fold = (_into, [heading, x], w) => [heading * w, x * 10 * w];
    const m = mix<Part, Wide>(kit({ v: channel }), { lanes: false });
    m.cue({
      patch: keys<Part, Wide>(100, [{ at: 0, delta: { v: [0, 2] } }]),
      role: group,
      axes: { v: [0.5, 0.5] },
    });
    m.sync(0);
    close(m.probe({ id: 0 }).v, [0, 10]);
    const flat = new Float64Array(2);
    role(channel)([0, 2], [0.5, 0.5], 1, flat, 0);
    close(Array.from(flat), [0, 10]);
  },
);

it.each([false, true])('gives each custom packed fold its own accumulator (lane=%s)', (lane) => {
  const member = vec(2, sum());
  const seen = new WeakSet<number[]>();
  const channel = vec([member, sum()]);
  member.fold = (out, value) => {
    expect(seen.has(out)).toBe(false);
    seen.add(out);
    out[0] += value[0];
    out[1] += value[1];
    return out;
  };
  const foldAt = foldAtOf(channel as Channel<unknown>);
  for (let i = 0; i < 2; i++) {
    if (lane) {
      const out = new Float64Array(3);
      foldAt?.(out, 0, [3, 4, 5], 1);
      expect(Array.from(out)).toEqual([3, 4, 5]);
    } else expect(channel.fold?.([0, 0, 0], [3, 4, 5], 1)).toEqual([3, 4, 5]);
  }
});

it.each([
  [vec([vec(1, last<number>()), sum()]), 0, 1],
  [vec([vec(2, sum()), vec(1, last<number>())]), 2, 0],
  [vec([sum(), vec([vec(1, last<number>()), sum()])]), 1, 0],
] as const)(
  'retargets packed replacement axes without bending them',
  (channel, discrete, straight) => {
    const subject = { id: 0 };
    type Pose = { v?: number[] };
    const m = mix<Part, Pose>(kit({ v: channel as unknown as Resting<number[]> }));
    const stop = (n: number) => {
      const v = new Array<number>(discrete === 0 ? 2 : 3).fill(0);
      v[discrete] = v[straight] = n;
      return v;
    };
    m.cue({
      role: 'mode',
      patch: patch<Part, Pose>(0, () => ({ v: stop(m.now === 0 ? 0 : 1) }), { writes: ['v'] }),
    });
    for (const t of [0, 16]) {
      m.sync(t);
      m.probe(subject);
    }
    m.cue({
      role: 'mode',
      from: 'current',
      patch: keys<Part, Pose>(100, [{ at: 1, delta: { v: stop(1) }, ease: 'linear' }]),
    });
    m.sync(32);
    const v = m.probe(subject).v;
    expect(v?.[discrete]).toBe(1);
    expect(v?.[straight]).toBeGreaterThan(1);
  },
);

it.each(['length', 'axis'] as const)(
  'keeps an overshot affine form until all packed members settle by %s',
  (settleBy) => {
    const channel = vec([sum(), affine()]) as unknown as Resting<number[]>;
    const subject = { id: 0 };
    const from = [0, ...matrix({ scale: 0.01 })];
    const to = [10, ...matrix({ scale: 0.001 })];
    const turn = Math.PI * 100;
    const run = (retarget: boolean) => {
      const m = mix<Part, Wide>(kit({ v: channel }));
      const motion = spring<Part, Wide, number[]>('v', {
        from,
        to,
        stiffness: 100,
        damping: 0,
        settle: 0.02,
        settleBy,
      });
      m.cue({ patch: motion, subjects: [subject] });
      m.sync(0);
      m.probe(subject);
      m.sync(turn);
      expect(m.probe(subject).v[1]).toBeCloseTo(-0.008, 9);
      if (retarget) motion.to(subject, [15, ...to.slice(1)], turn);
      m.sync(turn + 80);
      return m.probe(subject).v.slice(1);
    };
    close(run(true), run(false), 9);
  },
);

it.each([color, ink])('keeps authored packed layers at rest and at both endpoints', (make) => {
  const member = make(difference({ layers: 2 })) as unknown as Required<Channel<number[]>>;
  const channel = vec([member, sum()]) as unknown as Resting<number[]>;
  const stack = (a: number, b: number) =>
    member.merge(member.scale(oklab(a), 1), member.scale(oklab(b), 1));
  const start = stack(0x000000, 0xffffff);
  const goal = stack(0xffffff, 0xffffff);
  const subject = { id: 0 };
  for (const lanes of [false, true]) {
    for (const travel of [false, true]) {
      const m = mix<Part, Wide>(kit({ v: channel }), { lanes, history: { ms: 1000, tape } });
      const from = [...(travel ? start : goal), 0];
      const to = [...goal, travel ? 10 : 0];
      const motion = tween<Part, Wide, number[]>('v', { from, to, ms: 100, ease: 'linear' });
      m.cue({ patch: motion, subjects: [subject] });
      for (const at of [0, 50, 100, 150]) {
        m.sync(at);
        m.probe(subject);
        const expected = at === 0 ? from : travel && at === 50 ? undefined : to;
        if (expected !== undefined) expect(motion.read(subject)?.value).toEqual(expected);
        else expect(motion.read(subject)?.value[0]).toBeGreaterThanOrEqual(0);
      }
      m.seek(0);
      m.probe(subject);
      expect(motion.read(subject)?.value).toEqual(from);
    }
  }
});

it('holds packed layers while a spring sibling moves and when a glide is retargeted', () => {
  const member = color(difference({ layers: 2 })) as unknown as Required<Channel<number[]>>;
  const channel = vec([member, sum()]) as unknown as Resting<number[]>;
  const white = member.scale(oklab(0xffffff), 1);
  const stack = member.merge(white, white);
  const subject = { id: 0 };
  const from = [...stack, 0];
  const motions = [
    spring<Part, Wide, number[]>('v', { from, to: [...stack, 10], settleBy: 'length' }),
    glide<Part, Wide, number[]>('v', { from }),
  ];
  for (const motion of motions) {
    const m = mix<Part, Wide>(kit({ v: channel }));
    m.cue({ patch: motion, subjects: [subject] });
    m.sync(0);
    m.probe(subject);
    m.sync(30);
    m.probe(subject);
    expect(motion.read(subject)?.value.slice(0, stack.length)).toEqual(stack);
    motion.push(subject, new Array<number>(from.length).fill(0), 30);
    m.sync(60);
    m.probe(subject);
    expect(motion.read(subject)?.value.slice(0, stack.length)).toEqual(stack);
  }
});

it('sleeps an undamped orbit across straight and affine member coordinates', () => {
  const channel = vec([sum(), affine()]) as unknown as Resting<number[]>;
  const a = { id: 0 };
  const m = mix<Part, Wide>(kit({ v: channel }));
  const h = m.cue({
    patch: spring<Part, Wide, number[]>('v', {
      from: [0.8, ...matrix({})],
      to: [0, ...matrix({})],
      velocity: [0, 0, 0, 0, 0, 0.8, 0],
      stiffness: 1,
      damping: 0,
      settle: 1,
      settleBy: 'length',
    }),
  });
  m.sync(0);
  m.probe(a);
  expect(h.landed).toBe(true);
  expect(m.inert).toBe(true);
});

it.each([Infinity, -Infinity])('recognizes a packed numeric rest of %s', (rest) => {
  const channel = vec([{ ...sum(), rest }, angle({ turn: 360 }), quat()]);
  expect(restsAt(channel as Channel<unknown>, [rest, 360, 0, 0, 0, -1])).toBe(true);
  expect(restsAt(channel as Channel<unknown>, [-rest, 360, 0, 0, 0, -1])).toBe(false);
});

it('gives a uniformly weighted vector its own merge result', () => {
  const channel = vec(2, sum());
  const scratch: [number, number] = [0, 0];
  channel.fold = undefined;
  channel.merge = (a, b) => {
    scratch[0] = a[0] + b[0];
    scratch[1] = a[1] + b[1];
    return scratch;
  };
  const weights = Object.assign([0.5, 0.5], { uniform: 0.5 });
  const fold = (value: number[]) =>
    foldAxesApart(channel as Channel<unknown>, [0, 0], value, 1, weights, 'v');
  const first = fold([2, 4]);
  expect(fold([6, 8])).toEqual([3, 4]);
  expect(first).toEqual([1, 2]);
});

it('uses the current scalar member fold in every vector layout', () => {
  const scalar = sum();
  const repeated = vec(2, scalar);
  const narrow = vec([scalar, sum()]);
  const wide = vec([scalar, quat()]);
  scalar.fold = (into, value, weight) => into + value * weight * 2;
  for (const channel of [repeated, narrow, wide]) {
    const input = channel.rest.slice();
    input[0] = 4;
    const packed = channel as unknown as Resting<number[]>;
    expect(
      packed.fold?.(
        input.map((value, i) => (i === 0 ? 0 : value)),
        input,
        0.5,
      )?.[0],
    ).toBe(4);
    expect(
      foldAxesApart(
        packed as Channel<unknown>,
        [...packed.rest],
        input,
        1,
        input.map(() => 0.5),
        'v',
      )[0],
    ).toBe(4);
  }
});
