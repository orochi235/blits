import { afterEach, describe, expect, it, vi } from 'vitest';
import { kit, last, sum, vec } from '../src/engine/fold/channels.js';
import { type Mixer, mix } from '../src/engine/mix/mixer.js';
import { level } from '../src/engine/mix/signals/signals.js';
import type { Channel } from '../src/types.js';
import { angle } from '../src/values/geometry/rotation.js';
import { keys, patch } from '../src/values/motion/patch.js';

interface Pose {
  crawl: number;
  at: number[];
  tag?: string;
  hue?: number;
}
const K = kit<Pose>({ crawl: sum(), at: vec(2, sum()), tag: last<string>(), hue: last<number>() });
// The same channels in another order, whose noter is written out anew.
const K2 = kit<Pose>({ hue: last<number>(), tag: last<string>(), at: vec(2, sum()), crawl: sum() });

interface Part {
  id: string;
}
const part = { id: 'a' };

/** Each frame's probe into the host's own object, around a `from: 'current'` voice cut in at 400. */
const frames = (lanes: boolean, k = K) => {
  const m = mix<Part, Pose>(k, { lanes, retargets: true });
  const own = m.pose();
  const read = () => {
    const p = m.probe(part, own);
    return { crawl: p.crawl, at: [...p.at], tag: p.tag };
  };
  const moving = m.cue({
    patch: keys<Part, Pose>(1000, [
      { at: 0, delta: { crawl: 0, at: [0, 0] } },
      { at: 1, delta: { crawl: 100, at: [100, -50] } },
    ]),
    loop: false,
  });
  m.cue({ patch: patch<Part, Pose>(0, () => ({ tag: 'on' }), { writes: ['tag'] }) });
  const out = [];
  m.sync(384);
  out.push(read());
  m.sync(400);
  out.push(read());
  moving.fade({ over: 0 });
  m.cue({
    patch: keys<Part, Pose>(1000, [{ at: 1, delta: { crawl: 0, at: [0, 0] } }]),
    from: 'current',
  });
  for (const t of [401, 402]) {
    m.sync(t);
    out.push(read());
  }
  return out;
};

describe('probes kept under retargets', () => {
  afterEach(() => vi.unstubAllGlobals());

  for (const lanes of [true, false])
    it(`keep an array channel's speed and a channel holding no number${lanes ? '' : ', without lanes'}`, () => {
      type Read = { crawl: number; at: number[]; tag: string };
      const [, before, a, b] = frames(lanes) as [Read, Read, Read, Read];
      expect(a.crawl - before.crawl).toBeCloseTo(0.1, 2);
      expect(b.crawl - a.crawl).toBeCloseTo(0.1, 2);
      expect((a.at[0] as number) - (before.at[0] as number)).toBeCloseTo(0.1, 2);
      expect((a.at[1] as number) - (before.at[1] as number)).toBeCloseTo(-0.05, 2);
      expect(a.tag).toBe('on');
    });

  // Last in the file: a refusal is remembered for the module's life.
  it('keep the same where Function is refused, as under a content security policy', () => {
    const allowed = frames(true);
    vi.stubGlobal('Function', function refuse() {
      throw new EvalError('refused');
    });
    expect(frames(true, K2)).toEqual(allowed);
  });
});

it('keeps an outer send attributed to its own subject after a nested probe', () => {
  const m = mix<string, { x: number }>(kit({ x: sum() }), { lanes: false });
  m.cue({ patch: patch(100, () => ({ x: 1 }), { writes: ['x'] }), subjects: ['inner'] });
  m.cue({
    patch: patch(
      100,
      (_phase, _subject, setting) => {
        m.probe('inner');
        setting.send('outer');
        return { x: 2 };
      },
      { writes: ['x'] },
    ),
    subjects: ['outer'],
    tags: ['outer-tag'],
  });
  m.sync(0);
  expect(m.probe('outer').x).toBe(2);
  expect(m.drain('outer-tag').map((sent) => sent.subject)).toEqual(['outer']);
});

it.each(['__proto__', 'toString', 'constructor'])('refuses a channel named %s', (name) => {
  const channels = { [name]: sum() } as never;
  expect(() => kit(channels)).toThrow(/cannot be named/);
  expect(() => mix(channels)).toThrow(/cannot be named/);
});

it('leaves at the measured speed after a partial pull and a remapped retarget', () => {
  type XY = { x: number; y: number };
  const m = mix<string, XY>(kit({ x: sum(), y: sum() }), { lanes: false, retargets: true });
  const moving = m.cue({
    patch: keys<string, XY>(1000, [
      { at: 0, delta: { x: 0 } },
      { at: 1, delta: { x: 100 } },
    ]),
  });
  m.sync(0);
  m.probe('s');
  m.sync(10);
  m.probe('s');
  m.sync(11);
  m.pull(['s'], { y: new Float64Array(1) });
  moving.fade({ over: 0 });
  m.cue({
    patch: keys<string, XY>(100, [{ at: 1, delta: { x: 12 } }]),
    from: 'current',
    remap: { window: [0, 100], length: 200 },
  });
  const start = m.probe('s').x;
  m.sync(11.01);
  expect((m.probe('s').x - start) / 0.01).toBeCloseTo(0.1, 3);
});

it('uses the live pose for retargets even after a pre-sync probe', () => {
  type X = { x: number };
  const m = mix<string, X>(kit({ x: sum() }), { lanes: false });
  expect(m.probe('s').x).toBe(0);
  const old = m.cue({ patch: patch(0, () => ({ x: 5 }), { writes: ['x'] }) });
  m.sync(0);
  expect(m.probe('s').x).toBe(5);
  old.fade({ over: 0 });
  m.cue({
    patch: keys<string, X>(100, [{ at: 1, delta: { x: 10 } }]),
    from: 'current',
  });
  expect(m.probe('s').x).toBe(5);
});

it('uses the authored angle slope after a whole-turn change', () => {
  type X = { x: number };
  const unwrapped = angle();
  unwrapped.scale = (value, weight) => value * weight;
  const m = mix<string, X>(kit({ x: unwrapped }), { lanes: false, retargets: true });
  const old = m.cue({
    patch: patch<string, X>(100, (u) => ({ x: u > 0 ? 360 : 0 }), { writes: ['x'] }),
  });
  m.sync(0);
  expect(m.probe('s').x).toBe(0);
  m.sync(10);
  expect(m.probe('s').x).toBe(360);
  old.fade({ over: 0 });
  m.cue({ patch: keys<string, X>(100, [{ at: 1, delta: { x: 90 } }]), from: 'current' });
  const start = m.probe('s').x;
  m.sync(11);
  expect(m.probe('s').x - start).toBeCloseTo(0.9);
});

it('does not give a nested keeper the outer subject’s borrowed record', () => {
  type Pose = { x: number };
  const channel: Channel<number> = { ...sum() };
  const m = mix<string, Pose>(kit({ x: channel }), { lanes: true });
  const owner = {};
  let nested = 0;
  m.cue({
    patch: patch(
      0,
      (_phase, subject, setting) => {
        if (subject === 'a') {
          expect(m.probe('b').x).toBe(2);
          return { x: 1 };
        }
        nested++;
        setting.keep(owner, () => 1);
        return { x: 2 };
      },
      { writes: ['x'] },
    ),
  });
  m.sync(0);
  expect(m.probe('a').x).toBe(1);
  expect(m.probe('b').x).toBe(2);
  expect(nested).toBe(1);
});

it('keeps what an outer and a nested call each keep on a voice that shared one record', () => {
  type Pose = { x: number };
  const channel: Channel<number> = { ...sum() };
  const m = mix<string, Pose>(kit({ x: channel }), { lanes: true });
  const key = {};
  let nests = true;
  m.cue({
    patch: patch(
      1000,
      (_phase, subject, setting) => {
        if (subject === 'a' && nests) {
          nests = false;
          m.probe('b');
        }
        const count = setting.keep(key, () => ({ n: 0 }));
        count.n++;
        return { x: count.n };
      },
      { writes: ['x'] },
    ),
  });
  m.sync(0);
  expect(m.probe('a').x).toBe(1);
  m.sync(10);
  expect([m.probe('a').x, m.probe('b').x]).toEqual([2, 2]);
  expect((m as Mixer<string, Pose>).cued[0]?.seen).toBe(2);
});

it('keeps the outer lane decision when copying a pose makes a nested probe', () => {
  type Pose = { x: number; extra: { id: number } };
  let m: Mixer<string, Pose>;
  let warms = false;
  let nested = false;
  const extra: Channel<Pose['extra']> = {
    rest: { id: 0 },
    merge: (_a, b) => b,
    scale: (a) => a,
    lerp: (a) => a,
    copy(value) {
      if (warms && !nested) {
        nested = true;
        try {
          expect(m.probe('warm').x).toBe(14);
          expect(m.linkedLaned).toBe(true);
        } finally {
          nested = false;
        }
      }
      return { ...value };
    },
  };
  m = mix<string, Pose>(kit({ x: sum(), extra }), { lanes: true }) as Mixer<string, Pose>;
  m.cue({
    patch: keys(100, [
      { at: 0, delta: { x: 4 } },
      { at: 1, delta: { x: 104 } },
    ]),
  });
  m.sync(0);
  m.probe('warm');
  m.probe('another warm subject');
  m.sync(10);
  m.probe('warm');
  warms = true;
  expect(m.folded('cold').x).toBe(14);
});

it('recomputes a function patch after its weight changes within the frame', () => {
  const m = mix<string, { x: number }>(kit({ x: sum() }), { lanes: false });
  const weight = level<string>(0.5);
  m.cue({
    patch: patch(0, (_phase, _subject, setting) => ({ x: 10 * setting.weight }), { writes: ['x'] }),
    weight,
  });
  m.sync(0);
  expect(m.probe('a').x).toBe(2.5);
  weight.set(1);
  expect(m.probe('a').x).toBe(10);
});
