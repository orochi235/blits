import { afterEach, describe, expect, it, vi } from 'vitest';
import { kit, last, mul, sum, vec } from '../../../../src/engine/fold/channels.js';
import { type Mixer, mix } from '../../../../src/engine/mix/mixer.js';
import type { Channel } from '../../../../src/types.js';
import { color, ink, oklab } from '../../../../src/values/color/color.js';
import { keys } from '../../../../src/values/motion/patch.js';

interface Pose {
  x: number;
  'we"ird\\name': number;
  p: [number, number, number];
  l?: number;
  q?: [number, number];
}
interface Part {
  id: number;
}

const K = kit<Pose>({
  x: sum(),
  'we"ird\\name': mul(),
  p: vec(3, sum()),
  l: last<number>(),
  q: vec(2, last<number>()),
});

// The same channels in another order, whose copier is written out anew.
const K2 = kit<Pose>({
  q: vec(2, last<number>()),
  p: vec(3, sum()),
  l: last<number>(),
  'we"ird\\name': mul(),
  x: sum(),
});

const poses = (lanes: boolean, out: boolean, k = K) => {
  const m = mix<Part, Pose>(k, { lanes });
  m.cue({
    patch: keys<Part, Pose>(1000, [
      { at: 0, delta: { x: 0, 'we"ird\\name': 1, p: [0, 0, 0] } },
      { at: 0.5, delta: { x: 4, 'we"ird\\name': 0.5, p: [1, 2, 3], l: 7, q: [1, 2] } },
      { at: 1, delta: { x: 0, 'we"ird\\name': 1, p: [0, 0, 0] } },
    ]),
    loop: true,
  });
  const parts = [{ id: 1 }, { id: 2 }, { id: 3 }];
  const seen: Pose[] = [];
  const into = {} as Pose;
  for (let t = 0; t <= 2000; t += 125) {
    m.sync(t);
    for (const s of parts) seen.push(structuredClone(out ? m.probe(s, into) : m.probe(s)));
  }
  return seen;
};

describe('copying laned values into a pose', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('writes what the general path writes, into a host out and into a pose of its own', () => {
    for (const out of [true, false]) expect(poses(true, out)).toEqual(poses(false, out));
  });

  it('writes the same where Function is refused, as under a content security policy', () => {
    vi.stubGlobal('Function', function refuse() {
      throw new EvalError('refused');
    });
    const refused = poses(true, true, K2);
    vi.unstubAllGlobals();
    expect(refused).toEqual(poses(false, true, K2));
  });

  it('makes a plain object holding only the channels it has values for', () => {
    const m = mix<Part, Pose>(K, { lanes: true });
    m.sync(0);
    const pose = m.probe({ id: 1 });
    expect(Object.getPrototypeOf(pose)).toBe(Object.prototype);
    expect(Object.keys(pose)).toEqual(['x', 'we"ird\\name', 'p']);
  });
});

describe('mix.pose', () => {
  it('makes a new plain object each call, holding each channel with a rest in kit order', () => {
    for (const k of [K, K2]) {
      const m = mix<Part, Pose>(k, { lanes: true });
      const a = m.pose();
      expect(a).not.toBe(m.pose());
      expect(Object.getPrototypeOf(a)).toBe(Object.prototype);
      const order = Object.keys(k).filter((n) => n !== 'l' && n !== 'q');
      expect(Object.keys(a)).toEqual(order);
      expect(a.x).toBe(0);
      expect(a['we"ird\\name']).toBe(1);
      expect(a.p).toEqual([0, 0, 0]);
      expect(a.p).not.toBe(m.pose().p);
    }
  });

  it('takes the values probing into {} gives, with lanes on and off', () => {
    for (const lanes of [true, false]) {
      const m = mix<Part, Pose>(K, { lanes });
      m.cue({
        patch: keys<Part, Pose>(1000, [
          { at: 0, delta: { x: 0, p: [0, 0, 0] } },
          { at: 0.5, delta: { x: 4, p: [1, 2, 3], l: 7, q: [1, 2] } },
          { at: 1, delta: { x: 0, p: [0, 0, 0] } },
        ]),
        loop: true,
      });
      const parts = [{ id: 1 }, { id: 2 }];
      const own = m.pose();
      const host = {} as Pose;
      for (let t = 0; t <= 2000; t += 250) {
        m.sync(t);
        for (const s of parts) {
          const a = structuredClone(m.probe(s, own));
          const b = structuredClone(m.probe(s, host));
          expect({ ...a }).toMatchObject(b);
          for (const key of Object.keys(a) as (keyof Pose)[])
            if (!(key in b)) expect(a[key]).toBeUndefined();
        }
      }
    }
  });
});

it.each([false, true])('owns its output arrays with generated copy %s', (generated) => {
  if (!generated)
    vi.stubGlobal('Function', function refuse() {
      throw new EvalError('refused');
    });
  try {
    type Poses = { tint: number[]; spot: [number, number] };
    const m = mix<Part, Poses>(kit({ tint: ink(), spot: vec(2, sum()) }), { lanes: true });
    m.cue({ patch: keys(1000, [{ at: 0, delta: { tint: oklab(0x707070), spot: [2, 3] } }]) });
    const parts = Array.from({ length: 16 }, (_, id) => ({ id }));
    for (const t of [0, 10, 20]) {
      m.sync(t);
      for (const s of parts) m.probe(s);
    }
    const palette = [0, 0, 0, 0, 0];
    Object.freeze(palette);
    const proto = m.pose();
    const out = Object.create(proto) as Poses;
    out.tint = palette;
    m.probe(parts[0] as Part, out);
    expect(out.tint).not.toBe(palette);
    expect(out.tint[4]).toBe(1);
    expect(Object.hasOwn(out, 'spot')).toBe(true);
    expect(out.spot).toEqual([2, 3]);
    expect(proto.spot).toEqual([0, 0]);
  } finally {
    vi.unstubAllGlobals();
  }
});

it.each([false, true])('refuses a folded ink pose in ink replacement, lanes %s', (lanes) => {
  type Poses = { tint?: number[] };
  const m = mix<Part, Poses>(kit({ tint: ink(last()) }), { lanes });
  const stops = keys<Part, Poses>(100, [
    { at: 0, delta: { tint: [0, 0, 0, 1] } },
    { at: 1, delta: { tint: [1, 0, 0, 0, 1] } },
  ]);
  m.cue({ patch: stops, freeze: 'after' });
  const parts = Array.from({ length: 16 }, (_, id) => ({ id }));
  m.sync(0);
  for (const s of parts) m.probe(s);
  expect(() => {
    m.sync(100);
    m.probe(parts[0] as Part);
  }).toThrow(/four-number color contributions/);
});

/** The names of the channels a mix holds on lanes. */
const lanedIn = (m: unknown): string[] =>
  (m as Mixer<unknown, unknown>).lanes?.laned.map((ch) => ch.name) ?? [];

/** A mix whose modules are loaded anew, as `written` keeps each source it made and any refusal. */
const freshMix = async (generated: boolean): Promise<typeof mix> => {
  vi.resetModules();
  if (!generated)
    vi.stubGlobal('Function', function refuse() {
      throw new EvalError('refused');
    });
  return (await import('../../../../src/engine/mix/mixer.js')).mix;
};

it.each([
  [true, true],
  [true, false],
  [false, true],
])(
  'covers an inherited value no voice contributes, lanes %s, generated copy %s',
  async (lanes, made) => {
    const mix = await freshMix(made);
    try {
      type Poses = { x: number; tint?: number[] };
      const m = mix<Part, Poses>(kit<Poses>({ x: sum(), tint: color(last()) }), { lanes });
      m.cue({ patch: keys(1000, [{ at: 0, delta: { x: 3 } }]), loop: true });
      const tint = m.cue({
        patch: keys(1000, [{ at: 0, delta: { tint: oklab(0x707070) } }]),
        loop: true,
      });
      const parts = Array.from({ length: 16 }, (_, id) => ({ id }));
      const out = Object.create({ tint: [9, 9, 9, 1] }) as Poses;
      const frame = (t: number) => {
        m.sync(t);
        for (const s of parts) m.probe(s, out);
      };
      for (const t of [0, 10, 20]) frame(t);
      expect(out.tint).toEqual([...oklab(0x707070)]);
      tint.weight = 0;
      for (const t of [30, 40]) {
        frame(t);
        expect(lanedIn(m)).toEqual(lanes ? ['x', 'tint'] : []);
        expect(out.x).toBe(3);
        expect(out.tint).toBeUndefined();
        expect(Object.keys(out)).toEqual(['x']);
      }
      tint.weight = 1;
      frame(50);
      expect(out.tint).toEqual([...oklab(0x707070)]);
      expect(Object.keys(out).sort()).toEqual(['tint', 'x']);
    } finally {
      vi.unstubAllGlobals();
    }
  },
);

it.each([
  [true, true],
  [true, false],
  [false, true],
])('makes arrays with the channel’s own copy, lanes %s, generated copy %s', async (lanes, made) => {
  const mix = await freshMix(made);
  try {
    type Poses = { p: [number, number] };
    const channel = vec(2, sum());
    const known = new WeakSet<Poses['p']>();
    channel.copy = (v) => {
      const out = [...v] as Poses['p'];
      known.add(out);
      return out;
    };
    const m = mix<Part, Poses>(kit<Poses>({ p: channel }), { lanes });
    m.cue({ patch: keys(1000, [{ at: 0, delta: { p: [3, 4] } }]), loop: true });
    const parts = Array.from({ length: 16 }, (_, id) => ({ id }));
    const out = m.pose();
    for (const t of [0, 10, 20]) {
      m.sync(t);
      for (const s of parts)
        for (const pose of [m.probe(s), m.probe(s, out)]) {
          expect(pose.p).toEqual([3, 4]);
          expect(known.has(pose.p)).toBe(true);
        }
    }
    expect(lanedIn(m)).toEqual(lanes ? ['p'] : []);
  } finally {
    vi.unstubAllGlobals();
  }
});

it.each([
  [true, true],
  [true, false],
  [false, true],
])(
  'hands a replacing channel’s own copy its values, lanes %s, generated copy %s',
  async (lanes, made) => {
    const mix = await freshMix(made);
    try {
      type Poses = { tint?: readonly number[] };
      const channel = color(last()) as Channel<readonly number[]>;
      const given: number[][] = [];
      const known = new WeakSet<readonly number[]>();
      channel.copy = (v) => {
        given.push([...v]);
        const out = Object.freeze([...v]);
        known.add(out);
        return out;
      };
      const m = mix<Part, Poses>(kit<Poses>({ tint: channel }), { lanes });
      const gray = oklab(0x707070);
      m.cue({ patch: keys(1000, [{ at: 0, delta: { tint: gray } }]), loop: true });
      const parts = Array.from({ length: 16 }, (_, id) => ({ id }));
      const out = m.pose();
      for (const t of [0, 10, 20]) {
        m.sync(t);
        for (const s of parts)
          for (const { tint } of [m.probe(s), m.probe(s, out)]) {
            expect(tint).toEqual([...gray]);
            expect(known.has(tint as readonly number[])).toBe(true);
          }
      }
      for (const v of given) expect(v).toEqual([...gray]);
      expect(lanedIn(m)).toEqual(lanes ? ['tint'] : []);
    } finally {
      vi.unstubAllGlobals();
    }
  },
);

it.each([true, false])('uses a channel copy installed after qualification, lanes %s', (lanes) => {
  const p = vec(2, sum());
  const m = mix<string, { p: [number, number] }>(kit({ p }), { lanes });
  const out: { p: [number, number] } = { p: [0, 0] };
  m.cue({ patch: keys(100, [{ at: 0, delta: { p: [2, 3] } }]), loop: true });
  m.sync(0);
  expect(m.probe('a', out).p).toEqual([2, 3]);
  const copied = new WeakSet<object>();
  p.copy = (v) => {
    const next: [number, number] = [...v];
    copied.add(next);
    return next;
  };
  expect(copied.has(m.pose().p)).toBe(true);
  m.sync(10);
  expect(copied.has(m.probe('a', out).p)).toBe(true);
  expect(out.p).toEqual([2, 3]);
});
