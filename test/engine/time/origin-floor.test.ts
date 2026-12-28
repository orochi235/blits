import { createHistory as tape } from '@weasel-js/history';
import { describe, expect, it } from 'vitest';
import { originOf } from '../../../src/engine/time/map.js';
import { ownerReading, ownerReadingAt } from '../../../src/engine/time/origin.js';
import type { Voice } from '../../../src/engine/voice/voice.js';
import { mixerOf } from '../../../src/gpu/engine.js';
import { kit, type Mix, mix, patch, sum } from '../../../src/index.js';

interface Pose {
  x: number;
}
type M = Mix<object, Pose>;
const K = kit<Pose>({ x: sum() });
const subject = {};
const counted = () =>
  patch<object, Pose, { n: number }>(0, (_u, _s, { state }) => ({ x: state.n }), {
    writes: ['x'],
    state: () => ({ n: 0 }),
    step: (s, dt) => {
      s.n += dt;
    },
  });
const still = () => patch<object, Pose>(1000, () => ({ x: 0 }), { writes: ['x'] });
const voiceOf = (m: M, name: string) =>
  mixerOf(m).cued.find((v) => v.spec.name === name) as unknown as Voice<object, Pose>;

/** An owner whose clock stands at 100 from mix time 100, stopped by its rate or held by its remap. */
const stops = {
  'its rate': (m: M) => {
    const owner = m.owns({ name: 'outer' });
    m.sync(0);
    m.sync(100);
    owner.rate = 0;
    return owner;
  },
  'its remap': (m: M) => {
    const curve = (u: number) => (u < 0.1 ? u : u < 0.9 ? 0.1 : 9 * u - 8);
    const owner = m.owns({ name: 'outer', remap: { window: [0, 1000], length: 1000, curve } });
    m.sync(0);
    // On past the edge, where its speed is still that of either side.
    m.sync(110);
    return owner;
  },
};

describe.each(Object.entries(stops))(
  'a voice an anchor holds to mix time 300 on a clock %s stopped at 100',
  (_, stop) => {
    const scene = () => {
      const m: M = mix(K, { history: { ms: 5000, tape } });
      const outer = stop(m);
      m.cue({ patch: still(), start: 300, name: 'bell', score: 's' });
      return { m, outer, anchor: { start: { with: { name: 'bell', score: 's' } } } } as const;
    };

    it.each([
      [0, 300],
      [50, 250],
    ])('is dated from then, cued %i in', (seek, origin) => {
      const { m, outer, anchor } = scene();
      m.cue({ patch: counted(), owner: outer, anchor, name: 'kid', seek });
      const run = (from: number) => {
        m.sync(from + 250);
        m.sync(from + 340);
        const date = originOf(voiceOf(m, 'kid'), 0, true);
        return [date, m.probe(subject).x];
      };
      const live = run(0);
      expect(live).toEqual([origin, 340 - origin]);
      m.seek(200);
      expect(run(140)).toEqual(live);
    });

    it.each([
      [0, 300],
      [50, 250],
    ])('reads nothing to what it holds till then, cued %i in', (seek, origin) => {
      const { m, outer, anchor } = scene();
      const inner = m.owns({ owner: outer, anchor, name: 'inner', seek });
      m.cue({ patch: counted(), owner: inner, start: 0, name: 'kid' });
      const read = () => {
        const group = voiceOf(m, 'inner');
        return [200, 299, 300, 310].map((t) => ownerReadingAt(group, t));
      };
      const waits = Number.NEGATIVE_INFINITY;
      m.sync(200);
      expect(ownerReading(voiceOf(m, 'inner'), 200)).toBe(waits);
      m.sync(310);
      expect(read()).toEqual([waits, waits, seek, seek]);
      expect(originOf(voiceOf(m, 'kid'), 0, true)).toBe(origin);
      const live = m.probe(subject).x;
      expect(live).toBe(310 - origin);
      m.seek(200);
      expect(ownerReading(voiceOf(m, 'inner'), 200)).toBe(waits);
      m.sync(420);
      expect(read()).toEqual([waits, waits, seek, seek]);
      expect(m.probe(subject).x).toBe(live);
    });
  },
);

it('keeps a child hidden when it fades before its anchored start floor', () => {
  const m: M = mix(K);
  m.sync(0);
  const owner = m.owns({ rate: 0 });
  m.cue({ patch: still(), start: 500, name: 'bell', score: 's' });
  m.sync(50);
  const child = m.cue({
    owner,
    patch: patch<object, Pose>(100, () => ({ x: 1 }), { writes: ['x'] }),
    anchor: { start: { with: { name: 'bell', score: 's' } } },
  });
  expect(child.state).toBe('pending');
  child.fade({ over: 100 });
  m.sync(75);
  expect(m.probe(subject).x).toBe(0);
  m.close();
});

it('places a taped child again before deciding whether its anchored cue starts', () => {
  const m: M = mix(K, { history: { ms: 5000, tape } });
  m.sync(0);
  const owner = m.owns({ rate: 0 });
  m.cue({ patch: still(), start: 500, name: 'bell', score: 's' });
  m.sync(50);
  const child = m.cue({
    owner,
    patch: still(),
    anchor: { start: { with: { name: 'bell', score: 's' } } },
  });
  m.sync(100);
  expect(child.state).toBe('pending');
  m.seek(0);
  m.sync(200);
  expect(m.now).toBe(100);
  expect(child.state).toBe('pending');
  m.sync(600);
  expect(child.state).toBe('live');
  m.close();
});
