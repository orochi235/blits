import { afterEach, describe, expect, it, vi } from 'vitest';
import { kit, last, sum, vec } from '../src/engine/fold/channels.js';
import { mix } from '../src/engine/mix/mixer.js';
import { angle } from '../src/values/geometry/rotation.js';
import { keys, patch } from '../src/values/motion/patch.js';

interface Pose {
  crawl: number;
  at: number[];
  tag: string;
  hue: number;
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

it('keeps a prototype-named channel as an own property', () => {
  const m = mix<string, { __proto__: number }>(kit({ ['__proto__']: sum() }));
  expect(Object.hasOwn(m.pose(), '__proto__')).toBe(true);
  expect(Object.getOwnPropertyDescriptor(m.pose(), '__proto__')?.value).toBe(0);
  m.sync(0);
  const pose = m.probe('subject', {} as { __proto__: number });
  expect(Object.getOwnPropertyDescriptor(pose, '__proto__')?.value).toBe(0);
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
