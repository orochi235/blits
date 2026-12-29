import { describe, expect, it } from 'vitest';
import { kit, sum } from '../../../../src/engine/fold/channels.js';
import { mix } from '../../../../src/engine/mix/mixer.js';
import { slew } from '../../../../src/engine/mix/signals/follow.js';
import { reading } from '../../../../src/engine/mix/signals/reading.js';
import { input, level } from '../../../../src/engine/mix/signals/signals.js';
import { patch } from '../../../../src/values/motion/patch.js';

interface Pose {
  crawl: number;
}
const K = kit<Pose>({ crawl: sum() });
interface Part {
  id: string;
}
const holds = (v: number) => patch<Part, Pose>(0, () => ({ crawl: v }), { writes: ['crawl'] });

describe('atRest after a probe this frame', () => {
  for (const lanes of [true, false])
    it(`answers for the pose the probe gave, though an input changed since (lanes ${lanes})`, () => {
      const m = mix<Part, Pose>(K, { name: 'rest', lanes });
      const k = level<Part>(1);
      const a = { id: 'a' };
      m.sync(0);
      m.cue({ patch: holds(10), weight: k });
      for (let t = 16; t <= 64; t += 16) {
        m.sync(t);
        m.probe(a);
        m.atRest(a);
      }
      m.sync(80);
      expect(m.probe(a).crawl).toBe(10);
      k.set(0);
      expect(m.atRest(a)).toBe(false);
    });

  it('answers for its own subject when a patch asks about another mid-fold', () => {
    const m = mix<Part, Pose>(K, { name: 'nested', lanes: false });
    const a = { id: 'a' };
    const b = { id: 'b' };
    m.sync(0);
    m.cue({
      patch: patch<Part, Pose>(0, (_p, s) => (s.id === 'a' ? { crawl: 5 } : {}), {
        writes: ['crawl'],
      }),
    });
    m.cue({
      patch: patch<Part, Pose>(
        0,
        (_p, s) => {
          if (s.id === 'a') m.atRest(b);
          return {};
        },
        { writes: ['crawl'] },
      ),
    });
    m.sync(16);
    expect(m.atRest(a)).toBe(false);
    expect(m.probe(a).crawl).toBe(5);
  });
});

it('does not reuse a speculative rest result after an input changes', () => {
  const m = mix<Part, Pose>(K, { lanes: false });
  const k = level<Part>(0);
  const a = { id: 'a' };
  m.cue({ patch: holds(10), weight: k });
  m.sync(0);
  expect(m.atRest(a)).toBe(true);
  k.set(1);
  expect(m.atRest(a)).toBe(false);
});

it.each([true, false])('answers for the latest delivered pose after pull, lanes %s', (lanes) => {
  const m = mix<Part, Pose>(K, { lanes });
  const k = level<Part>(0);
  const a = { id: 'a' };
  m.cue({ patch: holds(10), weight: k });
  m.sync(0);
  m.atRest(a);
  expect(m.probe(a).crawl).toBe(0);
  k.set(1);
  const crawl = new Float64Array(1);
  m.pull([a], { crawl });
  expect(crawl[0]).toBe(10);
  k.set(0);
  expect(m.atRest(a)).toBe(false);
});

it('leaves a settled follower still after an isolated handle read', () => {
  const m = mix<Part, Pose>(K, { lanes: false });
  const a = { id: 'a' };
  const b = { id: 'b' };
  const target = input<Part>((subject) => (subject === a ? 1 : 0.5));
  target.touch();
  const h = m.cue({
    patch: patch<Part, Pose>(100, () => ({ crawl: 10 }), {
      writes: ['crawl'],
      velocity: () => ({ crawl: 0 }),
    }),
    weight: slew(target, { from: 1, fallMs: 100 }),
    freeze: 'after',
  });
  m.sync(0);
  m.probe(a);
  m.sync(200);
  m.probe(a);
  expect(h.read(b, 10)?.value).toBe(10);
  expect(m.inert).toBe(true);
});

it('suspends role routing across a callback into another live mix', () => {
  const a = mix<Part, Pose>(K, { lanes: false });
  const b = mix<Part, Pose>(K, { lanes: false });
  const outer = { id: 'outer' };
  const inner = { id: 'inner' };
  const routes: boolean[] = [];
  b.cue({
    patch: patch<Part, Pose>(
      0,
      () => {
        a.probe(inner);
        a.pull([inner], { crawl: new Float64Array(1) });
        a.atRest(inner);
        throw new Error('nested read');
      },
      { writes: ['crawl'] },
    ),
  });
  a.cue({
    role: 'role',
    patch: patch<Part, Pose>(
      0,
      (_phase, subject) => {
        if (subject === outer) {
          expect(() => b.probe(inner)).toThrow('nested read');
          expect(reading.roleCopies?.has(a)).toBe(true);
          a.probe(inner);
        } else routes.push(Object.is(reading.mix, a));
        return { crawl: 10 };
      },
      { writes: ['crawl'] },
    ),
  });
  a.sync(0);
  b.sync(0);
  expect(a.probe(outer, undefined, { role: 'role' }).crawl).toBe(10);
  expect(routes).toContain(true);
});
