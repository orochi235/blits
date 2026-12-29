import { describe, expect, it } from 'vitest';
import { kit, sum } from '../../../../src/engine/fold/channels.js';
import { mix } from '../../../../src/engine/mix/mixer.js';
import { lag, slew } from '../../../../src/engine/mix/signals/follow.js';
import { level } from '../../../../src/engine/mix/signals/signals.js';
import type { Signal } from '../../../../src/types.js';
import { keys } from '../../../../src/values/motion/patch.js';

interface Pose {
  crawl: number;
}
const K = kit<Pose>({ crawl: sum() });
interface Part {
  id: string;
}
const part: Part = { id: 'a' };

/** A mix playing crawl 10, frozen after 100 ms, at the weight given. */
function rig(name: string, weight: Signal<Part>) {
  const m = mix<Part, Pose>(K, { name });
  m.sync(0);
  m.cue({
    patch: keys<Part, Pose>(100, [
      { at: 0, delta: { crawl: 10 } },
      { at: 1, delta: { crawl: 10 } },
    ]),
    weight,
    freeze: 'after',
  });
  const frame = (t: number) => {
    m.sync(t);
    return m.probe(part).crawl;
  };
  return { m, frame };
}

describe('one follower weighting two mixes on their own clocks', () => {
  it('counts one mix’s wake from that mix alone', () => {
    const k = level<Part>(0);
    const w = slew<Part>(k, { riseMs: 1000 });
    const a = rig('a', w);
    const b = rig('b', w);
    a.frame(200);
    expect(a.m.inert).toBe(true);
    for (let t = 0; t <= 284; t += 16) b.frame(t);
    k.set(1);
    a.frame(60_000);
    const first = b.frame(300);
    expect(first).toBeGreaterThan(0);
    expect(b.frame(316)).toBeGreaterThan(first);
  });

  it('keeps one mix from sleeping on another’s landed read', () => {
    const k = level<Part>(0);
    const w = slew<Part>(k, { riseMs: 1000 });
    const a = rig('a', w);
    a.frame(0);
    k.set(1);
    expect(a.frame(100)).toBeGreaterThan(0);
    const b = rig('b', w);
    b.frame(200);
    expect(b.frame(216)).toBeCloseTo(10, 9);
    a.m.sync(216);
    expect(a.m.inert).toBe(false);
  });
});

describe('a follower meeting a new subject', () => {
  for (const make of ['slew', 'lag'] as const)
    it(`keeps the mix awake while a ${make} started at from climbs`, () => {
      const opts = { riseMs: 100, from: 0 };
      const w =
        make === 'slew' ? slew<Part>(level<Part>(1), opts) : lag<Part>(level<Part>(1), opts);
      const { m } = rig('m', w);
      const landed = { id: 'landed' };
      for (let t = 0; t <= 1600; t += 16) {
        m.sync(t);
        m.probe(landed);
      }
      expect(m.inert).toBe(true);
      m.sync(1616);
      m.probe(landed);
      expect(m.probe({ id: 'new' }).crawl).toBe(0);
      expect(m.inert).toBe(false);
    });
});

it('lets a paused follower sleep when a later frame lands back on its input', () => {
  const k = level<Part>(0);
  const { m, frame } = rig('paused', slew<Part>(k, { riseMs: 100 }));
  frame(0);
  m.rate = 0;
  k.set(1);
  expect(frame(16)).toBe(0);
  expect(m.inert).toBe(false);
  k.set(0);
  expect(frame(32)).toBe(0);
  expect(frame(48)).toBe(0);
  expect(m.inert).toBe(true);
});

it.each([slew, lag])(
  'counts a projected follower’s wake from the projected frame (%#)',
  (follow) => {
    const k = level<Part>(0);
    const { m, frame } = rig('projected', follow(k, { riseMs: 1000 }));
    expect(frame(200)).toBe(0);
    expect(m.inert).toBe(true);
    k.set(1);
    expect(m.project(60_000).probe(part).crawl).toBe(frame(60_000));
    expect(frame(60_016)).toBeGreaterThan(0);
  },
);

it.each([slew, lag])('carries the first projected wake through later stops (%#)', (follow) => {
  const k = level<Part>(0);
  const { m, frame } = rig('staged', follow(k, { riseMs: 1000 }));
  expect(frame(200)).toBe(0);
  expect(m.inert).toBe(true);
  k.set(1);
  m.announce('wake', { at: 60_000 });
  const ahead = m.project(60_016).probe(part).crawl;
  expect(m.probe(part).crawl).toBe(0);
  expect(frame(60_000)).toBe(0);
  const live = frame(60_016);
  expect(live).toBeGreaterThan(0);
  expect(ahead).toBeCloseTo(live, 9);
});
