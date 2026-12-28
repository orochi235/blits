import { describe, expect, it } from 'vitest';
import { firstUnder, nextReach, ownerRead } from '../../../src/engine/time/map.js';
import type { Voice } from '../../../src/engine/voice/voice.js';
import { mixerOf } from '../../../src/gpu/engine.js';
import { type Handle, kit, type Mix, mix, patch, sum } from '../../../src/index.js';

interface Pose {
  x: number;
}
type M = Mix<object, Pose>;
const K = kit<Pose>({ x: sum() });
const FADE = 50;
const steady = () => patch<object, Pose>(1e6, () => ({ x: 1 }), { writes: ['x'] });

interface Case {
  /** Where on the owner's clock the sibling starts, the owner's own start, and when the child is cued. */
  sibling: number;
  start?: number;
  cued: number;
  /** What is done to the owner, or the one above it, at 100. */
  change: (owner: Handle<object>, above: Handle<object>) => void;
  /** When the sibling started, and what the owner read `FADE` before. */
  at: number;
  reads: number;
}
const doubled: Case['change'] = (o) => {
  o.rate = 2;
};
const cases: Record<string, Case> = {
  'a rate change it reaches back over': {
    ...{ sibling: 140, cued: 100, change: doubled, at: 120, reads: 70 },
  },
  'a rate change after the sibling started': {
    ...{ sibling: 60, cued: 110, change: doubled, at: 60, reads: 10 },
  },
  'a ramp': {
    ...{ sibling: 140, cued: 130, change: (o) => o.ramp(3, 40), at: 124.721, reads: 74.721 },
  },
  'a seek forward past the sibling': {
    ...{ sibling: 180, cued: 130, at: 120, reads: 70 },
    change: (o) => void o.seek(160, { state: 'keep' }),
  },
  'a seek back past the sibling': {
    ...{ sibling: 60, cued: 130, at: 60, reads: 10 },
    change: (o) => void o.seek(20, { state: 'keep' }),
  },
  'the owner’s start': {
    ...{ sibling: 20, start: 80, cued: 110, change: doubled, at: 100, reads: -30 },
  },
  'a rate change above its owner': {
    ...{ sibling: 60, cued: 110, at: 60, reads: 10 },
    change: (_, above) => {
      above.rate = 2;
    },
  },
};

describe('a child whose fade in ends at a sibling’s start', () => {
  it.each(Object.entries(cases))('starts that long before it, across %s', (_, c) => {
    const m: M = mix(K);
    m.sync(0);
    const above = m.owns({});
    const owner = m.owns({ owner: above, start: c.start ?? 0 });
    m.cue({ patch: steady(), owner, start: c.sibling, name: 'sibling' });
    for (let t = 10; t <= c.cued; t += 10) {
      m.sync(t);
      if (t === 100) c.change(owner, above);
    }
    m.cue({
      ...{ patch: steady(), owner, name: 'kid', fade: { in: FADE } },
      anchor: { in: { with: 'sibling' } },
    });
    m.sync(c.cued + 10);
    const kid = mixerOf(m).cued.find((v) => v.spec.name === 'kid') as unknown as Voice<
      object,
      Pose
    >;
    expect(kid.start).toBeCloseTo(c.reads, 3);
    const under = kid.owner as Voice<object, Pose>;
    expect(firstUnder(under, c.sibling)).toBeCloseTo(c.at, 3);
    expect(firstUnder(under, kid.start)).toBeCloseTo(c.at - FADE, 3);
  });
});

it.each([
  [280, 310],
  [200, 250],
])('maps both ramp legs through a reversal at %s', (reverse, at) => {
  const m: M = mix(K);
  m.sync(0);
  const outer = m.owns({});
  const inner = m.owns({ owner: outer, name: 'turning' });
  m.sync(100);
  inner.ramp(-1, 200);
  const turning = mixerOf(m).cued.find((v) => v.spec.name === 'turning');
  if (turning === undefined) throw new Error('missing turning owner');
  const { anchorNow, anchorElapsed, rate, ramp } = turning;
  m.sync(reverse);
  outer.rate = -1;
  m.cue({ patch: steady(), owner: inner, start: 137.5, name: 'pending' });
  const voice = mixerOf(m).cued.find((v) => v.spec.name === 'pending') as unknown as Voice<
    object,
    Pose
  >;
  // Project with the original ramp still in force. Sync can split it at its turn.
  Object.assign(turning, { anchorNow, anchorElapsed, rate, ramp });
  expect(nextReach(voice, 0)).toBeCloseTo(at);
});

it.each([0, 1, 2])('subtracts an inherited anchor hold once with %s extra owners', (depth) => {
  const m: M = mix(K);
  m.sync(0);
  const root = m.owns({
    remap: {
      window: [0, 400],
      length: 400,
      curve: (u) => (u < 0.25 ? u : u < 0.75 ? 0.25 : 3 * u - 2),
    },
  });
  let owner = m.owns({ owner: root, start: 100, name: 'held0' });
  const held = mixerOf(m).cued.find((v) => v.spec.name === 'held0');
  if (held === undefined) throw new Error('missing held owner');
  held.startFloor = 200;
  for (let i = 0; i < depth; i++) owner = m.owns({ owner, name: `held${i + 1}` });
  m.sync(200);
  const voice = mixerOf(m).cued.find((v) => v.spec.name === `held${depth}`) as unknown as Voice<
    object,
    Pose
  >;
  expect(ownerRead(voice, 150)).toBeCloseTo(-50);
});
