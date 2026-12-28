import { describe, expect, it } from 'vitest';
import { kit, sum } from '../../../../src/engine/fold/channels.js';
import { mix } from '../../../../src/engine/mix/mixer.js';
import { motionOf, tween } from '../../../../src/values/motion/motion.js';

interface Pose {
  x: number;
}
const K = kit<Pose>({ x: sum() });
interface Part {
  start: number;
}

describe("a motion patch's number for a subject, kept on the record", () => {
  it('is asked for again once the patch has given a number up', () => {
    const patch = tween<Part, Pose>('x', {
      from: (s) => s.start,
      to: (s) => s.start + 1,
      ms: 1000,
    });
    // Two mixes play the one patch, so a drop in one gives up a number the other's record kept.
    const one = mix<Part, Pose>(K, { lanes: false });
    const two = mix<Part, Pose>(K, { lanes: false });
    one.cue({ patch });
    two.cue({ patch });
    const a = { start: 10 };
    const b = { start: 50 };
    const c = { start: 100 };
    one.sync(0);
    two.sync(0);
    expect(one.probe(a).x).toBe(10);
    expect(one.probe(b).x).toBe(50);
    two.drop(a);
    // `c` takes the number `a` had.
    expect(one.probe(c).x).toBe(100);
    one.sync(16);
    two.sync(16);
    const x = one.probe(a).x;
    expect(x).toBeGreaterThanOrEqual(10);
    expect(x).toBeLessThan(11);
    expect(one.probe(b).x).toBeLessThan(51);
  });
});

it('keeps an unread motion’s first stretch private to the projection', () => {
  const part = { start: 0 };
  const m = mix<Part, Pose>(K);
  let starts = 0;
  const patch = tween<Part, Pose>('x', {
    from(subject) {
      starts++;
      return subject.start;
    },
    to: 100,
    ms: 100,
    ease: 'linear',
  });
  m.cue({ patch });
  m.sync(0);
  const projection = m.project(50);
  expect(projection.probe(part).x).toBe(50);
  expect(motionOf(patch)?.known(part)).toBeUndefined();
  expect(patch.read(part)).toBeUndefined();
  part.start = 20;
  expect(projection.probe(part).x).toBe(50);
  expect(starts).toBe(1);
  expect(m.probe(part).x).toBe(20);
  expect(starts).toBe(2);
});
