import { createHistory as tape } from '@weasel-js/history';
import { describe, expect, expectTypeOf, it } from 'vitest';
import { kit, last, mul, sum, vec } from '../../../src/engine/fold/channels.js';
import { mix } from '../../../src/engine/mix/mixer.js';
import type { Channel, Easing, Keyframe, Resting } from '../../../src/types.js';
import { mixHex } from '../../../src/values/color/color.js';
import { angle, quat } from '../../../src/values/geometry/rotation.js';
import { curve } from '../../../src/values/motion/easing/easing.js';
import { wave } from '../../../src/values/motion/easing/wave.js';
import { builtOf, evalKeys, keys, patch, readKeys } from '../../../src/values/motion/patch.js';

interface Pose {
  a: number;
  b: number;
  p: number[];
}

/** The evaluator as it stood before stops were built ahead of time: a sort on every read. */
function reference(
  stops: readonly Keyframe<Pose>[],
  writes: readonly (keyof Pose)[],
  phase: number,
  duration: number,
  opts: {
    ease?: (u: number) => number;
    easeBy?: (c: keyof Pose) => ((u: number) => number) | undefined;
    delayBy?: (c: keyof Pose) => number;
  },
  base?: Partial<Pose>,
): Partial<Pose> {
  const lerp = (x: unknown, y: unknown, u: number): unknown => {
    if (u === 0) return x;
    if (u === 1) return y;
    if (typeof x === 'number' && typeof y === 'number') return x + (y - x) * u;
    if (Array.isArray(x) && Array.isArray(y)) return x.map((v, i) => lerp(v, y[i], u));
    return u < 0.5 ? x : y;
  };
  const out: Record<string, unknown> = {};
  for (const channel of writes) {
    const delay = opts.delayBy?.(channel) ?? 0;
    const ph =
      delay === 0 || duration === 0
        ? phase
        : delay >= duration
          ? phase >= 1
            ? 1
            : 0
          : Math.max(0, (phase * duration - delay) / (duration - delay));
    const held: { at: number; value: unknown; ease?: (u: number) => number }[] = [];
    if (base?.[channel] !== undefined) held.push({ at: 0, value: base[channel] });
    for (const stop of stops) {
      const value = stop.delta[channel];
      if (value === undefined) continue;
      if (base?.[channel] !== undefined && stop.at === 0) continue;
      held.push({ at: stop.at, value, ease: stop.ease as ((u: number) => number) | undefined });
    }
    if (held.length === 0) continue;
    held.sort((x, y) => x.at - y.at);
    const first = held[0] as (typeof held)[number];
    const last = held[held.length - 1] as (typeof held)[number];
    if (ph >= last.at) out[channel] = last.value;
    else if (ph <= first.at) out[channel] = first.value;
    else
      for (let i = 0; i < held.length - 1; i++) {
        const x = held[i] as (typeof held)[number];
        const y = held[i + 1] as (typeof held)[number];
        if (ph < x.at || ph > y.at) continue;
        const span = y.at - x.at;
        const u = span === 0 ? 1 : (ph - x.at) / span;
        const ease = y.ease ?? opts.easeBy?.(channel) ?? opts.ease;
        out[channel] = lerp(x.value, y.value, ease ? ease(u) : u);
        break;
      }
  }
  return out as Partial<Pose>;
}

function* random(seed: number): Generator<number> {
  let s = seed;
  for (;;) {
    s = (s * 1103515245 + 12345) & 0x7fffffff;
    yield s / 0x7fffffff;
  }
}

const square = (u: number) => u * u;
const root = (u: number) => Math.sqrt(u);

describe('keys', () => {
  it('reads every channel as the sorting evaluator did, across random stops', () => {
    const r = random(7);
    const next = () => r.next().value as number;
    for (let trial = 0; trial < 200; trial++) {
      const stops: Keyframe<Pose>[] = [];
      const count = 1 + Math.floor(next() * 6);
      for (let s = 0; s < count; s++) {
        const delta: Partial<Pose> = {};
        if (next() < 0.7) delta.a = next() * 10;
        if (next() < 0.5) delta.b = next() * 10;
        if (next() < 0.4) delta.p = [next(), next(), next()];
        const at = next() < 0.2 ? 0 : next() < 0.1 ? 1 : Math.round(next() * 8) / 8;
        stops.push({ at, delta, ease: next() < 0.3 ? square : undefined });
      }
      const opts = {
        ease: next() < 0.5 ? root : undefined,
        easeBy: next() < 0.3 ? (c: keyof Pose) => (c === 'b' ? square : undefined) : undefined,
        delayBy: next() < 0.3 ? (c: keyof Pose) => (c === 'a' ? 120 : 0) : undefined,
      };
      const p = keys<unknown, Pose>(500, stops, opts);
      const base = next() < 0.5 ? { a: -3, p: [9, 9, 9] } : undefined;
      for (let k = 0; k <= 16; k++) {
        const phase = k / 16;
        const want = reference(stops, p.writes, phase, 500, opts, base);
        expect(evalKeys(stops, p.writes, phase, 500, opts, base)).toEqual(want);
        if (base === undefined) expect(p.at(phase, {}, undefined as never)).toEqual(want);
      }
    }
  });

  it('takes an easing as data: names, a bezier, and steps', () => {
    expect(curve('linear')(0.3)).toBe(0.3);
    expect(curve('ease-in-out')(0.5)).toBeCloseTo(0.5, 6);
    expect(curve({ bezier: [0, 0, 1, 1] })(0.37)).toBeCloseTo(0.37, 6);
    expect(curve('ease')(0.25)).toBeCloseTo(0.4085, 3);
    expect(curve({ steps: 4 })(0.3)).toBe(0.25);
    expect(curve({ steps: 4, jump: 'start' })(0.3)).toBe(0.5);
    expect(curve({ steps: 4 })(1)).toBe(1);
    const p = keys<unknown, Pose>(
      100,
      [
        { at: 0, delta: { a: 0 } },
        { at: 1, delta: { a: 10 }, ease: { steps: 2 } },
      ],
      {},
    );
    expect(p.at(0.4, {}, undefined as never).a).toBe(0);
    expect(p.at(0.6, {}, undefined as never).a).toBe(5);
  });

  it('hands a host the curve a keys patch eases by, from the package index', async () => {
    const { curve: published } = await import('../../../src/index.js');
    const p = keys<unknown, Pose>(
      100,
      [
        { at: 0, delta: { a: 0 } },
        { at: 1, delta: { a: 10 }, ease: 'ease-in' },
      ],
      {},
    );
    expect(published('ease-in')(0.3) * 10).toBeCloseTo(
      p.at(0.3, {}, undefined as never).a as number,
      9,
    );
    const steps = { steps: 3 } as const;
    expect(published(steps)).toBe(published(steps));
  });

  it('a fold writes into nothing it was handed: stops, deltas and returned poses stay as they were', () => {
    const stops: Keyframe<Pose>[] = [
      { at: 0, delta: { p: [1, 2, 3] } },
      { at: 0.5, delta: { p: [4, 5, 6] } },
      { at: 1, delta: { p: [1, 2, 3] } },
    ];
    const frozen = JSON.stringify(stops);
    const m = mix<object, Pose>(kit({ a: sum(), b: mul(), p: vec(3, sum()) }));
    m.cue({ patch: keys<object, Pose>(100, stops), weight: 0.5 });
    m.cue({ patch: keys<object, Pose>(100, stops), start: 30 });
    const subject = {};
    const out = {} as Pose;
    const seen: number[][] = [];
    for (let t = 0; t <= 300; t += 10) {
      m.sync(t);
      const pose = m.probe(subject, out);
      seen.push([...pose.p]);
      const held = pose.p;
      m.probe({}, out);
      expect(held).toEqual(seen[seen.length - 1]);
    }
    expect(JSON.stringify(stops)).toBe(frozen);
  });

  it('a keyed array read into a reused array never reaches a stop, a held pose or another reader', () => {
    interface Rig {
      a: number;
      p: number[];
      q?: number[];
    }
    const freeze = (stops: Keyframe<Rig>[]): Keyframe<Rig>[] => {
      for (const stop of stops) {
        for (const v of Object.values(stop.delta)) Object.freeze(v);
        Object.freeze(stop.delta);
        Object.freeze(stop);
      }
      return Object.freeze(stops) as Keyframe<Rig>[];
    };
    const loop = freeze([
      { at: 0, delta: { a: 0, p: [1, 2, 3], q: [0, 0, 0] } },
      { at: 0.5, delta: { a: 4, p: [4, -5, 6], q: [2, 4, 8] }, ease: 'ease-in' },
      { at: 1, delta: { a: 0, p: [1, 2, 3], q: [0, 0, 0] } },
    ]);
    const retarget = freeze([
      { at: 0.5, delta: { p: [9, 9, 9] } },
      { at: 1, delta: { p: [0, 1, 0] } },
    ]);
    const frozen = JSON.stringify([loop, retarget]);
    const stock: Resting<number[]> = vec(3, sum());
    // Borrows vec's lerp, but its merge hands the contribution itself to the pose, so a read must not
    // reuse that array.
    const stockLast: Channel<number[]> = { lerp: stock.lerp, merge: (_a, b) => b };
    // The same arithmetic through lerps with no in-place form, which allocate as reads used to.
    const lerp = (a: number[], b: number[], u: number) => stock.lerp(a, b, u);
    const run = (fresh: boolean) => {
      const m = mix<{ id: number }, Rig>(
        kit<Rig>({
          a: sum(),
          p: fresh ? { ...stock, lerp } : stock,
          q: fresh ? { ...stockLast, lerp } : stockLast,
        }),
        { history: { ms: 2000 } },
      );
      const shared = keys<{ id: number }, Rig>(1000, loop);
      m.cue({ patch: shared, stagger: (s) => s.id * 130 });
      m.cue({ patch: shared, start: 250, weight: 0.75 });
      const subjects = [{ id: 0 }, { id: 1 }];
      const out = {} as Rig;
      const frames: unknown[] = [];
      const kept: { pose: Rig; was: Rig }[] = [];
      for (let t = 0; t <= 2000; t += 25) {
        if (t === 400)
          m.cue({ patch: keys<{ id: number }, Rig>(600, retarget), from: 'current', loop: false });
        m.sync(t);
        for (const s of subjects) {
          frames.push(structuredClone(m.probe(s, out)));
          const pose = m.probe(s);
          kept.push({ pose, was: structuredClone(pose) });
          frames.push(m.atRest(s));
          frames.push(structuredClone(m.project(t + 300).probe(s)));
          if (t >= 100) frames.push(structuredClone(m.project(t - 100).probe(s)));
        }
        // A repeat probe in the same frame hands back each subject's delta from earlier.
        for (const s of subjects) frames.push(structuredClone(m.probe(s)));
      }
      for (const { pose, was } of kept) expect(pose).toEqual(was);
      return frames;
    };
    expect(run(false)).toEqual(run(true));
    expect(JSON.stringify([loop, retarget])).toBe(frozen);
  });
});

describe('keyed stops interpolate through the channel', () => {
  interface Lit {
    color?: number;
    angle?: number;
  }
  // Takes the short way round: 0.1 and 2π − 0.1 meet at 0, not at π.
  const wrapped: Channel<number> = {
    merge: (_a, b) => b,
    lerp: (a, b, u) => {
      let d = (b - a) % (2 * Math.PI);
      if (d > Math.PI) d -= 2 * Math.PI;
      if (d < -Math.PI) d += 2 * Math.PI;
      return a + d * u;
    },
  };
  const LIT = kit<Lit>({ color: last<number>({ lerp: mixHex }), angle: wrapped });
  const subject = { id: 'a' };

  it("reads a keyed color through the mix's hex lerp, not as a packed integer", () => {
    const m = mix<{ id: string }, Lit>(LIT);
    m.cue({
      patch: keys<{ id: string }, Lit>(100, [
        { at: 0, delta: { color: 0xff0000 } },
        { at: 1, delta: { color: 0x0000ff } },
      ]),
      loop: false,
    });
    m.sync(0);
    m.probe(subject);
    m.sync(50);
    expect(m.probe(subject).color).toBe(mixHex(0xff0000, 0x0000ff, 0.5));
  });

  it("retargets from the current value through the channel's lerp", () => {
    const m = mix<{ id: string }, Lit>(LIT);
    m.cue({
      patch: keys<{ id: string }, Lit>(0, [{ at: 0, delta: { angle: 2 * Math.PI - 0.1 } }]),
    });
    m.sync(0);
    m.probe(subject);
    m.cue({
      patch: keys<{ id: string }, Lit>(100, [{ at: 1, delta: { angle: 0.1 } }]),
      from: 'current',
      loop: false,
    });
    m.sync(50);
    expect(m.probe(subject).angle).toBeCloseTo(2 * Math.PI, 9);
  });

  it('a lerpBy the patch names wins over the channel', () => {
    const m = mix<{ id: string }, Lit>(LIT);
    m.cue({
      patch: keys<{ id: string }, Lit>(
        100,
        [
          { at: 0, delta: { angle: 0 } },
          { at: 1, delta: { angle: 1 } },
        ],
        { lerpBy: () => (_a: number, b: number) => b },
      ),
      loop: false,
    });
    m.sync(0);
    m.probe(subject);
    m.sync(50);
    expect(m.probe(subject).angle).toBe(1);
  });

  it('read outside a mix, uses the kit the patch names', () => {
    const p = keys<{ id: string }, Lit>(
      100,
      [
        { at: 0, delta: { color: 0xff0000 } },
        { at: 1, delta: { color: 0x0000ff } },
      ],
      { kit: { color: last<number>({ lerp: mixHex }) } },
    );
    expect(p.at(0.5, subject, undefined as never).color).toBe(mixHex(0xff0000, 0x0000ff, 0.5));
  });
});

describe('a retarget from the current pose under an easing with no starting slope', () => {
  type P = { x: number };
  const K1 = kit<P>({ x: sum() });
  const s = { id: 1 };
  it.each([
    [{ steps: 4, jump: 'start' } as const],
    [{ bezier: [0, 1, 0, 1] } as const],
    [{ steps: 4 } as const],
    ['linear' as const],
    [(u: number) => 0.01 * Math.sqrt(u) + 0.99 * u],
  ])('stays between where it was and where it goes, with %j', (ease) => {
    const m = mix<typeof s, P>(K1, { lanes: false });
    const mover = m.cue({
      patch: patch<typeof s, P>(10_000, (ph) => ({ x: ph * 10_000 }), { writes: ['x'] }),
    });
    for (let t = 0; t <= 32; t += 16) {
      m.sync(t);
      m.probe(s);
    }
    mover.fade({ over: 0 });
    m.cue({
      patch: keys<typeof s, P>(1000, [{ at: 1, delta: { x: 100 } }], { ease }),
      from: 'current',
      loop: false,
      freeze: 'after',
    });
    for (const dt of [16, 100, 250, 500, 1000]) {
      m.sync(32 + dt);
      const x = m.probe(s).x;
      expect(x).toBeGreaterThan(-50);
      expect(x).toBeLessThan(250);
    }
  });
});

it('retargets a subject at rest toward its target from the first frame, under an easing that starts at rest', () => {
  type P = { x: number };
  const s = { id: 1 };
  const m = mix<typeof s, P>(kit<P>({ x: sum() }), {});
  m.cue({ patch: patch<typeof s, P>(0, () => ({ x: 0 }), { writes: ['x'] }), role: 'r' });
  m.sync(0);
  m.probe(s);
  m.sync(16);
  m.probe(s);
  m.cue({
    patch: keys<typeof s, P>(1000, [{ at: 1, delta: { x: 1000 } }], { ease: (u) => u ** 1.1 }),
    from: 'current',
    role: 'r',
    loop: false,
  });
  let last = 0;
  for (const dt of [0.01, 0.1, 1, 10, 100]) {
    m.sync(16 + dt);
    const { x } = m.probe(s);
    expect(x).toBeGreaterThan(last);
    last = x;
  }
});

describe.each([true, false])('a retarget under an easing that dives, lanes %s', (lanes) => {
  type P = { x: number };
  const s = { id: 1 };
  const travel = (speed: number, ease: Easing) => {
    const m = mix<typeof s, P>(kit<P>({ x: sum() }), { lanes });
    const mover = m.cue({
      patch: patch<typeof s, P>(0, () => ({ x: speed * m.now }), { writes: ['x'] }),
      role: 'r',
    });
    let t = 0;
    for (; t <= 144; t += 16) {
      m.sync(t);
      m.probe(s);
    }
    const start = m.probe(s).x;
    mover.weight = 0;
    m.cue({
      patch: keys<typeof s, P>(500, [{ at: 1, delta: { x: start + 20 } }], { ease }),
      from: 'current',
      role: 'r',
    });
    const out: number[] = [];
    for (; t <= 144 + 512; t += 32) {
      m.sync(t);
      out.push(m.probe(s).x - start);
    }
    return out;
  };
  it.each([
    ['a bezier diving by its first point', { bezier: [0, -0.5, 0.5, 1] } as const],
    ['a bezier diving by its second point', { bezier: [0, 0, 0, -0.5] } as const],
    ['a function', ((u: number) => u - 2 * Math.sqrt(u) * (1 - u)) as Easing],
  ])('leaves a barely moving subject as it leaves a still one, with %s', (_, ease) => {
    const still = travel(0, ease);
    const moving = travel(0.0001, ease);
    for (const [i, x] of moving.entries()) expect(x).toBeCloseTo(still[i] as number, 1);
  });
});

describe.each([true, false])('a channel given a delay, lanes %s', (lanes) => {
  it('waits, then travels in the time left and lands with the rest', () => {
    type P = { x: number; y: number };
    const m = mix<{ id: number }, P>(kit<P>({ x: sum(), y: sum() }), { lanes });
    m.cue({
      patch: keys<{ id: number }, P>(
        1000,
        [
          { at: 0, delta: { x: 0, y: 0 } },
          { at: 1, delta: { x: 100, y: 100 } },
        ],
        { delayBy: (c) => (c === 'x' ? 200 : 0) },
      ),
      loop: false,
      freeze: 'after',
    });
    const s = { id: 1 };
    m.sync(0);
    m.probe(s);
    m.sync(200);
    expect(m.probe(s).x).toBeCloseTo(0);
    m.sync(600);
    expect(m.probe(s).x).toBeCloseTo(50);
    m.sync(1000);
    expect(m.probe(s)).toEqual({ x: 100, y: 100 });
    m.sync(1500);
    expect(m.probe(s)).toEqual({ x: 100, y: 100 });
  });
});

describe.each([true, false])('a copy of a keys patch, lanes %s', (lanes) => {
  type P = { x: number; y: number };
  const s = { id: 1 };
  const made = keys<typeof s, P>(
    1000,
    [
      { at: 0, delta: { x: 0, y: 0 } },
      { at: 1, delta: { x: 100, y: 100 } },
    ],
    { ease: 'ease-in', delayBy: (c) => (c === 'x' ? 200 : 0) },
  );
  const at = (p: typeof made, t: number): P => {
    const m = mix<typeof s, P>(kit<P>({ x: sum(), y: sum() }), { lanes });
    m.cue({ patch: p, start: 0, loop: false, freeze: 'after' });
    m.sync(t);
    return m.probe(s);
  };
  const alone = (p: typeof made, phase: number) => p.at(phase, s, undefined as never);

  it('carries its options as fields, and only those it was given', () => {
    expect(made.ease).toBe('ease-in');
    expect(made.delayBy?.('x')).toBe(200);
    expect('easeBy' in made).toBe(false);
    expect('ease' in keys<typeof s, P>(1000, [{ at: 0, delta: { x: 0 } }])).toBe(false);
  });

  it('keeps its easing and delay under a new duration', () => {
    const long = { ...made, duration: 2000 };
    const want = keys<typeof s, P>(2000, made.keys ?? [], {
      ease: 'ease-in',
      delayBy: (c) => (c === 'x' ? 200 : 0),
    });
    for (const t of [100, 600, 1100, 1900]) {
      expect(at(long, t)).toEqual(at(want, t));
      expect(alone(long, t / 2000)).toEqual(alone(want, t / 2000));
    }
    expect(at(long, 1000).y).toBeLessThan(40);
  });

  it('plays by a field the copy changed', () => {
    const straight = { ...made, ease: 'linear' as const, delayBy: undefined };
    expect(at(straight, 500)).toEqual({ x: 50, y: 50 });
    expect(alone(straight, 0.5)).toEqual({ x: 50, y: 50 });
    expect(at(made, 500).y).toBeLessThan(40);
  });
});

describe.each([true, false])('a host editing a pose probe handed it, lanes %s', (lanes) => {
  type P = { x: number };
  const s = { id: 1 };
  it('leaves what a retarget from the current pose starts at', () => {
    const m = mix<typeof s, P>(kit<P>({ x: sum() }), { lanes });
    const mover = m.cue({
      patch: patch<typeof s, P>(10_000, (ph) => ({ x: ph * 10_000 }), { writes: ['x'] }),
    });
    for (let t = 0; t <= 32; t += 16) {
      m.sync(t);
      m.probe(s).x = 500;
    }
    mover.fade({ over: 0 });
    m.cue({
      patch: keys<typeof s, P>(1000, [{ at: 1, delta: { x: 100 } }]),
      from: 'current',
      loop: false,
    });
    expect(m.probe(s).x).toBeCloseTo(32, 9);
  });
});

it('does not invent inherited stops on sparse keyframe channels', () => {
  const p = keys<null, { toString: number; opacity: number }>(100, [
    { at: 0, delta: { toString: 0 } },
    { at: 0.5, delta: { opacity: 1 } as Partial<{ toString: number; opacity: number }> },
    { at: 1, delta: { toString: 10 } },
  ]);
  expect(p.at(0.5, null, {} as never)).toEqual({ toString: 5, opacity: 1 });
});

it('writes a __proto__ keyframe channel as an own delta property', () => {
  const p = keys<null, { __proto__: number }>(100, [{ at: 0, delta: { ['__proto__']: 5 } }]);
  const delta = p.at(0, null, {} as never);
  expect(Object.hasOwn(delta, '__proto__')).toBe(true);
  expect(Object.getOwnPropertyDescriptor(delta, '__proto__')?.value).toBe(5);
  expect(Object.getPrototypeOf(delta)).toBe(Object.prototype);
});

it('jumps at a phase two stops share: it reads the first there and leaves from the last', () => {
  const p = keys<null, { x: number }>(100, [
    { at: 0, delta: { x: 0 } },
    { at: 0.5, delta: { x: 10 } },
    { at: 0.5, delta: { x: 20 } },
    { at: 1, delta: { x: 30 } },
  ]);
  const sample = (u: number) => p.at(u, null, {} as never);
  expect(sample(0.25).x).toBe(5);
  expect(sample(0.5).x).toBe(10);
  expect(sample(0.75).x).toBe(25);
});

it('isolates standalone keyframe outputs from subsequent playback', () => {
  const p = keys<null, { x: number[] }>(100, [
    { at: 0, delta: { x: [0, 2] } },
    { at: 1, delta: { x: [10, 12] } },
  ]);
  const start = p.at(0, null, {} as never).x as number[];
  const end = p.at(1, null, {} as never).x as number[];
  start[0] = 90;
  end[1] = 90;
  expect(p.at(0, null, {} as never).x).toEqual([0, 2]);
  expect(p.at(0.5, null, {} as never).x).toEqual([5, 7]);
  expect(p.at(1, null, {} as never).x).toEqual([10, 12]);
});

it('passes reflected numeric channel names as strings to keyframe options', () => {
  const p = keys<null, { 0: number; 1: number }>(
    1000,
    [
      { at: 0, delta: { 0: 0, 1: 0 } },
      { at: 1, delta: { 0: 10, 1: 10 } },
    ],
    {
      delayBy: (channel) => {
        expectTypeOf(channel).toEqualTypeOf<'0' | '1'>();
        return channel === '0' ? 200 : 0;
      },
      easeBy: (channel) => {
        expectTypeOf(channel).toEqualTypeOf<'0' | '1'>();
        return channel === '1' ? 'linear' : undefined;
      },
    },
  );
  expectTypeOf<NonNullable<typeof p.lerpBy>>().parameter(0).toEqualTypeOf<'0' | '1'>();
  expect(p.at(0.1, null, {} as never)).toEqual({ 0: 0, 1: 1 });
});

it.each([false, true])('uses the receiving mix lerp without an override, lanes %s', (lanes) => {
  const scalar = sum();
  const stops = [
    { at: 0, delta: { x: 0 } },
    { at: 1, delta: { x: 10 } },
  ];
  const squared = (a: number, b: number, u: number) => a + (b - a) * u * u;
  const p = keys<string, { x: number }>(100, stops, {
    kit: { x: { ...scalar, lerp: squared } },
  });
  const m = mix<string, { x: number }>(kit({ x: scalar }), { lanes });
  expect(p.at(0.5, 'dot', {} as never).x).toBe(2.5);
  m.cue({ patch: p, start: 0 });
  m.sync(0);
  m.sync(50);
  expect(m.probe('dot').x).toBe(5);
  if (lanes) expect(m.describe().voices[0]?.lane).toEqual({ on: true });
});

it('keeps copied keyframe patches independent of the authored stop list', () => {
  const ease = { linear: [0, 1] };
  const start = { at: 0, delta: { x: [0] } };
  const end = { at: 1, delta: { x: [10] }, ease };
  const stops = [start, end];
  const p = keys<null, { x: number[] }>(100, stops);
  end.delta.x[0] = 20;
  end.at = 0.8;
  ease.linear[1] = 0.5;
  stops.push({ at: 1, delta: { x: [40] } });
  const copied = { ...p };
  expect(copied.at(0.5, null, {} as never)).toEqual(p.at(0.5, null, {} as never));
  expect(copied.at(0.5, null, {} as never).x).toEqual([5]);
  expect(copied.at(1, null, {} as never).x).toEqual([10]);
});

it('continues the incoming velocity when the keyframe channel lerp is nonlinear', () => {
  const x = { ...sum(), lerp: (a: number, b: number, u: number) => a + (b - a) * u * u };
  const m = mix<string, { x: number }>(kit({ x }), { lanes: false });
  const mover = m.cue({
    patch: patch<string, { x: number }>(0, () => ({ x: (m.now - 100) / 100 }), { writes: ['x'] }),
    role: 'move',
  });
  m.sync(0);
  m.probe('dot');
  m.sync(100);
  const start = m.probe('dot').x;
  mover.weight = 0;
  m.cue({
    patch: keys<string, { x: number }>(1000, [{ at: 1, delta: { x: 100 } }]),
    from: 'current',
    role: 'move',
    freeze: 'after',
  });
  m.sync(100.1);
  const next = m.probe('dot').x;
  expect((next - start) / 0.1).toBeCloseTo(0.01, 3);
  m.sync(1100);
  expect(m.probe('dot').x).toBe(100);
});

it("refuses an edit to a built patch's stops, which its copies would play and it would not", () => {
  const p = keys<string, Pose>(1000, [
    { at: 0, delta: { a: 0 } },
    { at: 1, delta: { a: 100 } },
  ]);
  const stop = p.keys?.[1];
  if (stop === undefined) throw new Error('no stop');
  // @ts-expect-error: a stop's delta is read-only.
  stop.delta.a = 200;
  // @ts-expect-error: and so is its phase.
  stop.at = 0.5;
  expectTypeOf(stop.ease).toEqualTypeOf<Easing | undefined>();
});

it('types a stop’s value read-only at every depth, and takes an editable one', () => {
  class Paint {
    fill = 'red';
    mix() {
      this.fill = 'blue';
    }
  }
  type P = {
    rows: number[][];
    look: { fill: string; dots: number[] };
    bytes: Uint8Array;
    paint: Paint;
    any: unknown;
  };
  const rows = [[1, 2]];
  const fixed = [[1, 2]] as const;
  const look = { fill: 'red', dots: [1] };
  const p = keys<string, P>(1000, [
    { at: 0, delta: { rows, look, bytes: new Uint8Array(1), paint: new Paint(), any: 1 } },
    { at: 1, delta: { rows: fixed, look: { fill: 'red', dots: [1] } as const } },
  ]);
  const delta = p.keys?.[0]?.delta;
  if (delta?.rows === undefined || delta.look === undefined) throw new Error('no stop');
  // @ts-expect-error: a matrix's row is read-only.
  const push = () => delta.rows?.[0]?.push(9);
  // @ts-expect-error: and so is each number in it.
  const set = () => ((delta.rows?.[0] as NonNullable<(typeof delta.rows)[0]>)[0] = 9);
  // @ts-expect-error: a plain object's field is.
  const fill = () => ((delta.look as NonNullable<typeof delta.look>).fill = 'blue');
  // @ts-expect-error: and an array it holds.
  const dot = () => delta.look?.dots.push(9);
  expect([push, set, fill, dot]).toHaveLength(4);
  expectTypeOf(delta.bytes).toEqualTypeOf<Uint8Array | undefined>();
  expectTypeOf(delta.paint).toEqualTypeOf<Paint | undefined>();
});

it.each([false, true])(
  'gives an interior key its authored value despite its easing (lanes %s)',
  (lanes) => {
    const m = mix<object, { a: number }>(kit({ a: sum() }), { lanes });
    const p = keys<object, { a: number }>(100, [
      { at: 0, delta: { a: 0 } },
      { at: 0.5, delta: { a: 10 }, ease: { linear: [0, 0.5] } },
      { at: 1, delta: { a: 20 } },
    ]);
    const s = {};
    m.sync(0);
    m.cue({ patch: p, subjects: [s] });
    m.sync(50);
    expect(p.at(0.5, s, {} as never).a).toBe(10);
    expect(m.probe(s).a).toBe(10);
  },
);

it('snapshots default easing data with the same samples as the built keyframes', () => {
  const linear = [0, 1];
  const p = keys<object, { a: number }>(
    100,
    [
      { at: 0, delta: { a: 0 } },
      { at: 1, delta: { a: 100 } },
    ],
    { ease: { linear } },
  );
  linear[1] = 0.5;
  expect(p.at(0.5, {}, {} as never).a).toBe(50);
  expect(p.ease).toEqual({ linear: [0, 1] });
  expect({ ...p }.at(0.5, {}, {} as never).a).toBe(50);
});

it.each([true, false])('holds infinite keyframes through a channel delay (lanes %s)', (lanes) => {
  const m = mix<object, { a: number }>(kit({ a: sum() }), { lanes });
  const s = {};
  const p = keys<object, { a: number }>(
    Infinity,
    [
      { at: 0, delta: { a: 5 } },
      { at: 1, delta: { a: 10 } },
    ],
    { delayBy: () => 100 },
  );
  m.sync(0);
  m.cue({ patch: p, subjects: [s] });
  m.sync(300);
  expect(m.probe(s).a).toBe(5);
});

it('preserves an interpolated vector when the next track probes another subject', () => {
  const a = { delay: 0 };
  const b = { delay: 100 };
  const m = mix<typeof a, { p: number[]; x: number }>(kit({ p: vec(2, sum()), x: sum() }), {
    lanes: false,
  });
  let nested = false;
  m.sync(0);
  m.cue({
    patch: keys<typeof a, { p: number[]; x: number }>(
      500,
      [
        { at: 0, delta: { p: [0, 0], x: 0 } },
        { at: 1, delta: { p: [10, 10], x: 10 } },
      ],
      {
        easeBy: (channel) =>
          channel === 'x'
            ? (u) => {
                if (!nested) {
                  nested = true;
                  m.probe(b);
                  nested = false;
                }
                return u;
              }
            : undefined,
      },
    ),
    stagger: (subject) => subject.delay,
  });
  m.sync(250);
  expect(m.probe(a).p).toEqual([5, 5]);
});

it('snapshots nested keyframe arrays before their author changes them', () => {
  const start = [
    [1, 2],
    [3, 4],
  ];
  const p = keys<object, { a: number[][] }>(100, [
    { at: 0, delta: { a: start } },
    {
      at: 1,
      delta: {
        a: [
          [0, 0],
          [0, 0],
        ],
      },
    },
  ]);
  (start[0] as number[])[0] = 9;
  expect(p.at(0, {}, {} as never).a).toEqual([
    [1, 2],
    [3, 4],
  ]);
});

it('samples a detached keys or wave callback from its original build', () => {
  const k = keys<object, { a: number }>(100, [{ at: 0, delta: { a: 3 } }]);
  const w = wave<object, { a: number }>(100, { depth: { a: 4 } });
  for (const p of [k, w]) {
    const at = p.at;
    expect(at(0.25, {}, {} as never)).toEqual(p.at(0.25, {}, {} as never));
  }
});

it('takes a stop’s own channels, one not enumerable too, and its own handles only', () => {
  type P = { p: number[]; toString: number[] };
  const delta = Object.defineProperty({ p: [0, 0] }, 'a', { value: 5, enumerable: false });
  const hidden = keys<null, { a: number; p: number[] }>(100, [{ at: 0, delta }]);
  expect(hidden.writes).toEqual(['p', 'a']);
  expect(hidden.at(0, null, {} as never)).toEqual({ p: [0, 0], a: 5 });
  // `toString` is a channel here with no handles, though every handles map inherits one.
  const stops = [0, 1].map((at) => ({
    at,
    delta: { p: [at, 0], toString: [at, at] },
    handles: { p: { out: [0, 1] } },
  }));
  const patched = keys<null, P>(100, stops as unknown as Keyframe<P>[], {
    lerpBy: (c) => (c === 'toString' ? (_a: number[], b: number[]) => b : undefined),
  });
  expect(patched.at(0.5, null, {} as never).toString).toEqual([1, 1]);
});

it('shares no plain-object stop value with its author or with a standalone sample', () => {
  class Paint {
    fill = 'red';
  }
  type Look = { fill: string; stops: { at: number }[] };
  type P = { look: Look; paint: Paint };
  const red = (): Look => ({ fill: 'red', stops: [{ at: 0 }] });
  const look = red();
  const paint = new Paint();
  const p = keys<null, P>(100, [
    { at: 0, delta: { look, paint } },
    { at: 1, delta: { look: { fill: 'green', stops: [] }, paint } },
  ]);
  const sample = (phase: number) => p.at(phase, null, {} as never) as P;
  const edit = (l: Look) => {
    l.fill = 'blue';
    (l.stops[0] as { at: number }).at = 9;
  };
  // The author's object, a sample at the stop, and one held between two stops.
  edit(look);
  edit(sample(0).look);
  edit(sample(0.25).look);
  expect([sample(0).look, sample(0.25).look]).toEqual([red(), red()]);
  expect(({ ...p }.at(0, null, {} as never) as P).look).toEqual(red());
  // A class instance is kept, as a mix keeps one.
  expect(sample(0).paint).toBe(paint);
});

it('takes options a class gives as methods, on the patch and on a copy alike', () => {
  type P = { x: number; y: number };
  class Options {
    wait = 50;
    delayBy(channel: 'x' | 'y') {
      return channel === 'x' ? this.wait : 0;
    }
    easeBy(channel: 'x' | 'y'): Easing | undefined {
      return channel === 'x' ? { steps: 2 } : undefined;
    }
    lerpBy(channel: 'x' | 'y') {
      return channel === 'y' ? (_a: number, b: number) => b : undefined;
    }
  }
  const stops = [
    { at: 0, delta: { x: 0, y: 0 } },
    { at: 1, delta: { x: 100, y: 100 } },
  ];
  const options = new Options();
  const p = keys<null, P>(100, stops, options);
  options.wait = 0;
  for (const made of [p, { ...p }]) {
    expect(made.at(0.6, null, {} as never)).toEqual({ x: 0, y: 100 });
    expect(made.at(0.8, null, {} as never)).toEqual({ x: 50, y: 100 });
  }
});

describe('a rotation retargeted while it turns', () => {
  type P = { q: number[] };
  const turn = (axis: 0 | 1, by: number) => {
    const q = [0, 0, 0, Math.cos(by / 2)];
    q[axis] = Math.sin(by / 2);
    return q;
  };
  const rate = 0.004;
  /** How the subject turns between two readings, in radians a ms about each of its own axes. */
  const spin = (a: number[], b: number[], ms: number) => {
    const [ax, ay, az, aw] = a as [number, number, number, number];
    const [bx, by, bz, bw] = b as [number, number, number, number];
    return [
      aw * bx - ax * bw - ay * bz + az * by,
      aw * by + ax * bz - ay * bw - az * bx,
      aw * bz - ax * by + ay * bx - az * bw,
    ].map((h) => (2 * h) / ms);
  };
  const quarter = turn(1, Math.PI / 2);
  it.each([
    ['its own channel', kit<P>({ q: quat() as never }), 0, quarter],
    ['the stop given as its negation', kit<P>({ q: quat() as never }), 0, quarter.map((x) => -x)],
    ['a vec beside a number', kit<P>({ q: vec([sum(), quat() as never]) }), 1, quarter],
  ])('keeps to unit length from the speed it had, in %s', (_what, channels, o, to) => {
    const s = {};
    const m = mix<object, P>(channels);
    const wide = (q: number[]) => (o === 0 ? q : [5, ...q]);
    const mover = m.cue({
      patch: patch<object, P>(1e6, (u) => ({ q: wide(turn(0, rate * u * 1e6)) }), {
        writes: ['q'],
      }),
      start: 0,
    });
    const read = (t: number) => {
      m.sync(t);
      return [...m.probe(s).q].slice(o, o + 4);
    };
    read(99);
    const from = read(100);
    mover.fade({ over: 0 });
    m.cue({
      patch: keys<object, P>(1000, [{ at: 1, delta: { q: wide(to) }, ease: 'ease-in' }]),
      from: 'current',
      loop: false,
      freeze: 'after',
    });
    expect(spin(from, read(100), 1).every((w) => Math.abs(w) < 1e-9)).toBe(true);
    const near = spin(from, read(100.5), 0.5);
    expect(near[0]).toBeCloseTo(rate, 4);
    expect(Math.hypot(near[1] as number, near[2] as number)).toBeLessThan(rate / 50);
    for (let t = 150; t <= 1100; t += 50) expect(Math.hypot(...read(t))).toBeCloseTo(1, 9);
    const end = read(1100);
    const side = Math.sign((end[3] as number) * (to[3] as number));
    end.forEach((x, i) => {
      expect(x * side).toBeCloseTo(to[i] as number, 9);
    });
  });
});

it('keeps a function patch’s writes when the caller reuses the array', () => {
  const writes: ('x' | 'y')[] = ['x'];
  const p = patch<null, { x: number; y: number }>(100, () => ({ x: 1 }), { writes });
  writes[0] = 'y';
  expect(p.writes).toEqual(['x']);
});

it('returns the complete destination when a standalone array reaches eased progress one', () => {
  for (const [a, b] of [
    [[0], [10, 20]],
    [[10, 20], [0]],
  ] as const) {
    const p = keys<null, { x: readonly number[] }>(100, [
      { at: 0, delta: { x: a } },
      { at: 1, delta: { x: b }, ease: { steps: 1, jump: 'start' } },
    ]);
    expect(p.at(0.5, null, {} as never).x).toEqual(b);
  }
});

it.each([undefined, 'path'] as const)(
  'holds the last of coincident terminal stops with pace %s',
  (pace) => {
    const p = keys<null, { x: number; v: number[] }>(
      100,
      [
        { at: 0, delta: {} },
        { at: 1, delta: { x: 10, v: [10, 0] } },
        { at: 1, delta: { x: 20, v: [20, 0] } },
      ],
      { pace },
    );
    expect(p.at(0.999, null, {} as never)).toEqual({ x: 10, v: [10, 0] });
    expect(p.at(1, null, {} as never)).toEqual({ x: 20, v: [20, 0] });
  },
);

it('reads and binds class-backed patch options on originals and copies', () => {
  class FunctionOptions {
    readonly writes = ['x'] as const;
    #initial = 4;
    state() {
      return this.#initial;
    }
  }
  const p = patch<null, { x: number }, number>(100, () => ({ x: 1 }), new FunctionOptions());
  for (const made of [p, { ...p }]) expect(made.state?.(null)).toBe(4);

  class Handle {
    #out = [0, 10];
    get out() {
      return this.#out;
    }
  }
  class Face {
    #channel = 'r' as const;
    get channel() {
      return this.#channel;
    }
    get along() {
      return 'v' as const;
    }
  }
  class Ease {
    #linear = [0, 0, 1];
    get linear() {
      return this.#linear;
    }
  }
  const stops = [
    { at: 0, delta: { v: [0, 0] }, handles: { v: new Handle() } },
    { at: 1, delta: { v: [10, 0] } },
  ];
  const options = { face: new Face(), ease: new Ease() };
  const q = keys<null, { v: number[]; r: number }>(100, stops, options);
  for (const made of [q, { ...q }]) {
    expect(made.at(0.25, null, {} as never).v).toEqual([0, 0]);
    const sample = made.at(0.75, null, {} as never);
    expect(sample.v).toEqual([5, 3.75]);
    expect(sample.r).toBeTypeOf('number');
  }
});

it.each([true, false])(
  'holds coincident terminal stops through freeze and seek with lanes %s',
  (lanes) => {
    const s = { id: 1 };
    const m = mix<typeof s, { x: number; p: number[] }>(
      { x: sum(), p: vec(2, sum()) },
      { lanes, history: { ms: 1000, tape } },
    );
    m.sync(0);
    m.cue({
      loop: false,
      freeze: 'after',
      patch: keys(100, [
        { at: 0, delta: {} },
        { at: 1, delta: { x: 10, p: [10, 0] } },
        { at: 1, delta: { x: 20, p: [20, 0] } },
      ]),
    });
    m.sync(99);
    expect(m.probe(s)).toEqual({ x: 10, p: [10, 0] });
    m.sync(100);
    expect(m.probe(s)).toEqual({ x: 20, p: [20, 0] });
    m.sync(120);
    expect(m.probe(s)).toEqual({ x: 20, p: [20, 0] });
    m.seek(99);
    expect(m.probe(s)).toEqual({ x: 10, p: [10, 0] });
  },
);

it.each(['step', 'jump'] as const)('leaves a retarget unbent through a %s lerp', (kind) => {
  const subject = { id: 1 };
  type P = { x?: number };
  const m = mix<typeof subject, P>({ x: last<number>() });
  m.cue({
    role: 'mode',
    patch: patch<typeof subject, P>(0, () => ({ x: m.now === 0 ? 0 : 1 }), { writes: ['x'] }),
  });
  for (const t of [0, 16]) {
    m.sync(t);
    m.probe(subject);
  }
  m.cue({
    role: 'mode',
    from: 'current',
    patch: keys<typeof subject, P>(100, [{ at: 1, delta: { x: 0 } }], {
      lerpBy:
        kind === 'jump' ? () => (a: number, b: number, u: number) => (u === 0 ? a : b) : undefined,
    }),
  });
  m.sync(32);
  expect(m.probe(subject).x).toBe(kind === 'step' ? 1 : 0);
});

it('copies enumerable symbol metadata in stop values', () => {
  const token = Symbol('theme');
  const p = keys(100, [{ at: 0, delta: { paint: { fill: 'red', [token]: 'accent' } } }]);
  expect(p.at(0, {}, undefined as never)).toEqual({ paint: { fill: 'red', [token]: 'accent' } });
});

it('omits undefined stops from the patch writes', () => {
  const p = keys(100, [{ at: 0, delta: { x: 1, angle: undefined } }]);
  expect(p.writes).toEqual(['x']);
});

it('passes nullable stops to a channel lerp', () => {
  type Pose = { label: string | null; optional?: number; opaque: unknown };
  const lerps: import('../../../src/types.js').KeyLerps<Pose> = {
    label: (a, b, u) => {
      expectTypeOf(a).toEqualTypeOf<string | null>();
      return u < 0.5 ? a : b;
    },
    optional: (a) => {
      expectTypeOf(a).toEqualTypeOf<number>();
      return a;
    },
    opaque: (a) => {
      expectTypeOf(a).toEqualTypeOf<never>();
      return a;
    },
  };
  const p = keys<unknown, Pose>(
    100,
    [
      { at: 0, delta: { label: null } },
      { at: 1, delta: { label: 'ready' } },
    ],
    { lerpBy: (channel) => lerps[channel] },
  );
  expect(p.at(0.25, {}, undefined as never)).toEqual({ label: null });
});

it('keeps its authored bytes when a patch carries the same stops into a copy', () => {
  type Pose = { bytes?: Uint8Array };
  const p = keys<object, Pose>(100, [{ at: 0, delta: { bytes: new Uint8Array([1]) } }]);
  const bytes = p.keys?.[0]?.delta.bytes;
  if (bytes === undefined) throw new Error('missing stop');
  bytes[0] = 9;
  for (const copy of [{ ...p }, { ...p, duration: 200 }]) {
    expect(copy.at(0, {}, undefined as never).bytes?.[0]).toBe(1);
    const subject = {};
    const m = mix<object, Pose>(kit<Pose>({ bytes: last<Uint8Array>() }));
    m.sync(0);
    m.cue({ patch: copy });
    expect(m.probe(subject)?.bytes?.[0]).toBe(1);
  }
  const replaced = { ...p, keys: [{ at: 0, delta: { bytes } }] };
  expect(replaced.at(0, {}, undefined as never).bytes?.[0]).toBe(9);
});

it('bends a retarget whose lerp reuses its result', () => {
  const result = [0, 0];
  const p = keys<unknown, { p: number[] }>(
    100,
    [
      { at: 0, delta: { p: [0, 0] } },
      { at: 1, delta: { p: [10, 20] } },
    ],
    {
      lerpBy: () => (a: number[], b: number[], u: number) => {
        result[0] = (a[0] as number) + ((b[0] as number) - (a[0] as number)) * u;
        result[1] = (a[1] as number) + ((b[1] as number) - (a[1] as number)) * u;
        return result;
      },
    },
  );
  const read = readKeys(builtOf(p), 0.5, {}, { p: [0, 0] }, undefined, { p: [0.1, 0.2] });
  expect((read.p as number[])[0]).toBeCloseTo(5, 8);
  expect((read.p as number[])[1]).toBeCloseTo(10, 8);
});

it.each([
  ['a delayed ramp', (u: number) => Math.max(0, Math.min(1, (u - 0.3) / 0.1)), undefined, true],
  ['a midpoint step', (u: number) => Number(u >= 0.5), undefined, false],
  [
    'a diving clamped lerp',
    (u: number) => Math.max(0, Math.min(1, u)),
    (u: number) => 2 * u * u - u,
    true,
  ],
] as const)('retargets through %s with its effective departure speed', (_kind, f, ease, bends) => {
  const p = keys<null, { x: number }>(100, [{ at: 1, delta: { x: 10 } }], {
    ...(ease === undefined ? {} : { ease }),
    lerpBy: () => (a: number, b: number, u: number) => a + (b - a) * f(u),
  });
  const { x } = readKeys(builtOf(p), 0.0001, {}, { x: 1 }, undefined, { x: 1 / 16 });
  expect(((x as number) - 1) / 0.01).toBeCloseTo(bends ? 1 / 16 : 0, 4);
});

it('keeps rotational departure speed for equivalent keyed angles and quaternions', () => {
  type P = { q: number[]; a: number };
  const p = keys<null, P>(100, [{ at: 1, delta: { q: [0, 0, 0, -1], a: 360 } }], {
    kit: kit<P>({ q: quat(), a: angle() }),
  });
  const { q, a } = readKeys(
    builtOf(p),
    0.0001,
    {},
    { q: [0, 0, 0, 1], a: 0 },
    undefined,
    { q: [0, 0, 0.25, 0], a: 2 },
    undefined,
    undefined,
    undefined,
    [[0], []],
  );
  expect((q as number[])[2]).toBeCloseTo(0.0025, 5);
  expect(a).toBeCloseTo(0.02, 5);
});

it('keeps a function patch’s reads when the caller reuses the array', () => {
  const reads = ['gain'];
  const p = patch<null, { x: number }>(100, () => ({ x: 1 }), { writes: ['x'], reads });
  reads[0] = 'pan';
  expect(p.reads).toEqual(['gain']);
});

it('samples prototype-named channels omitted by a partial patch kit', () => {
  type Rig = { __proto__: number[]; other: number; heading: number };
  const other = sum();
  const p = keys<object, Rig>(
    100,
    [
      { at: 0, delta: { ['__proto__']: [0, 0] } },
      { at: 1, delta: { ['__proto__']: [2, 4] } },
    ],
    { kit: { other }, pace: 'path', face: { along: '__proto__', channel: 'heading' } },
  );
  const replaced = { ...p, kit: { other } };
  expect(Object.getOwnPropertyDescriptor(p.at(0.5, {}, {} as never), '__proto__')?.value).toEqual([
    1, 2,
  ]);
  expect(replaced.at(0.5, {}, {} as never).heading).toBeCloseTo(63.434949);
});

it('keeps mutable values nested in authored arrays and records private to keyframes', () => {
  const date = new Date(0);
  const map = new Map([['gain', 1]]);
  const p = keys<
    null,
    { x: { date: Date; nested: [Date, Map<string, number>]; map: Map<string, number> } }
  >(100, [{ at: 0, delta: { x: { date, map, nested: [date, map] } } }]);
  date.setTime(1000);
  map.set('gain', 2);
  for (const value of [p.at(0, null, {} as never).x, p.keys?.[0]?.delta.x]) {
    value?.date.setTime(2000);
    value?.nested[1].set('gain', 3);
  }
  for (const patch of [p, { ...p }]) {
    const x = patch.at(0, null, {} as never).x;
    expect(x?.date.getTime()).toBe(0);
    expect(x?.nested[0].getTime()).toBe(0);
    expect(x?.map.get('gain')).toBe(1);
    expect(x?.nested[1].get('gain')).toBe(1);
  }
});

it('paces overshoot along the first and last moving spans past repeated endpoints', () => {
  for (const curved of [false, true]) {
    const a = {
      at: 0,
      delta: { x: [0, 0] },
      ...(curved ? { handles: { x: { out: [3, 1] } } } : {}),
    };
    const b = { at: 1, delta: { x: [10, 0] } };
    for (const [ease, phase] of [
      ['easeInBack', 0.3],
      ['easeOutBack', 0.7],
    ] as const) {
      const opts = { pace: 'path', ease, face: { along: 'x', channel: 'heading' } } as const;
      const plain = keys<null, { x: number[]; heading: number }>(100, [a, b], opts);
      const repeated = keys<null, { x: number[]; heading: number }>(
        100,
        [{ at: 0, delta: a.delta }, { ...a, at: 0.2 }, { ...b, at: 0.8 }, b],
        opts,
      );
      expect(repeated.at(phase, null, {} as never)).toEqual(plain.at(phase, null, {} as never));
    }
  }
});

it('lets a paced straight span honor its channel’s overshoot clamp', () => {
  const x: Channel<number[]> = {
    ...last<number[]>(),
    lerp: (a, b, u) =>
      a.map((value, axis) => value + ((b[axis] as number) - value) * Math.max(0, Math.min(1, u))),
  };
  const p = keys<null, { x: number[] }>(
    100,
    [
      { at: 0, delta: { x: [0, 0] } },
      { at: 1, delta: { x: [10, 0] } },
    ],
    { pace: 'stop', ease: 'easeOutBack', kit: { x } },
  );
  expect(p.at(0.7, null, {} as never).x).toEqual([10, 0]);
});

it('curves a custom straight channel into one retarget destination', () => {
  const x: Channel<number[]> = {
    ...last<number[]>(),
    lerp: (a, b, u) => a.map((value, axis) => value + ((b[axis] as number) - value) * u),
  };
  const stop = { at: 1, delta: { x: [10, 0] }, handles: { x: { in: [0, 4] } } };
  const opts = { face: { along: 'x', channel: 'heading' } } as const;
  for (const patchKit of [undefined, { x }]) {
    const p = keys<object, { x: number[]; heading: number }>(100, [stop], {
      ...opts,
      kit: patchKit,
    });
    const m = mix<object, { x?: number[]; heading: number }>(kit({ x, heading: sum() }));
    const subject = {};
    m.cue({ patch: keys(100, [{ at: 0, delta: { x: [0, 0] } }]), start: 0 });
    m.sync(50);
    m.probe(subject);
    m.cue({ patch: p, from: 'current' });
    m.sync(100);
    expect(m.probe(subject).x).toEqual([5, 1.5]);
  }
});

it('calls a custom channel lerp with its receiver standalone and on a mix', () => {
  const x = {
    exponent: 2,
    merge: (_a: number, b: number) => b,
    lerp(a: number, b: number, u: number) {
      return a + (b - a) * u ** this.exponent;
    },
  };
  const stops = [
    { at: 0, delta: { x: 0 } },
    { at: 1, delta: { x: 100 } },
  ];
  expect(keys<null, { x: number }>(100, stops, { kit: { x } }).at(0.5, null, {} as never).x).toBe(
    25,
  );
  const m = mix<object, { x?: number }>(kit<{ x?: number }>({ x }));
  m.cue({ patch: keys(100, stops), start: 0 });
  m.sync(50);
  expect(m.probe({}).x).toBe(25);
});

it('keeps each track’s sample when a lerp returns shared scratch', () => {
  const scratch = [0, 0];
  const lerp = (a: number[], b: number[], u: number) => {
    scratch[0] = (a[0] as number) + ((b[0] as number) - (a[0] as number)) * u;
    scratch[1] = (a[1] as number) + ((b[1] as number) - (a[1] as number)) * u;
    return scratch;
  };
  const p = keys<object, { x: number[]; y: number[] }>(
    100,
    [
      { at: 0, delta: { x: [0, 0], y: [0, 0] } },
      { at: 1, delta: { x: [10, 0], y: [0, 20] } },
    ],
    { lerpBy: () => lerp },
  );
  const expected = { x: [5, 0], y: [0, 10] };
  expect(p.at(0.5, {}, {} as never)).toEqual(expected);
  const m = mix<object, { x: number[]; y: number[] }>(kit({ x: vec(2, sum()), y: vec(2, sum()) }));
  m.cue({ patch: p, start: 0 });
  m.sync(50);
  expect(m.probe({})).toMatchObject(expected);
});
