import { expect, it } from 'vitest';
import { kit, sum } from '../../../src/engine/fold/channels.js';
import { mix } from '../../../src/engine/mix/mixer.js';
import { transport } from '../../../src/engine/time/transport/transport.js';
import type { Mix } from '../../../src/types.js';
import { patch } from '../../../src/values/motion/patch.js';

// The contract of docs/decisions.md, "A callback that runs inside a read may read its mix but not
// change it" (2026-12-08).

type Pose = { x: number };
const K = kit<Pose>({ x: sum() });
const hold = (x: number) => patch<object, Pose>(1000, () => ({ x }), { writes: ['x'] });

/** A mix whose patch runs `inside` once, on subject `a`'s first read; `b` also takes a voice of 2. */
function scene(inside: (m: Mix<object, Pose>, b: object) => void, lanes = true) {
  const a = {};
  const b = {};
  const m = mix<object, Pose>(K, { lanes });
  let armed = true;
  m.cue({
    patch: patch<object, Pose>(
      1000,
      (_p, subject) => {
        if (armed && subject === a) {
          armed = false;
          inside(m, b);
        }
        return { x: 1 };
      },
      { writes: ['x'] },
    ),
  });
  m.cue({ patch: hold(2), subjects: [b] });
  m.sync(0);
  return { m, a };
}

it.each([false, true])('refuses a cue from a patch, and reads on after, lanes %s', (lanes) => {
  const { m, a } = scene((m) => m.cue({ patch: hold(5) }), lanes);
  expect(() => m.probe(a)).toThrow('blits: cannot cue inside a patch, easing or signal');
  expect(m.probe(a).x).toBe(1);
});

it('refuses a transport sync from a patch of a mix on it', () => {
  const t = transport();
  const a = {};
  let syncing = true;
  const m = mix<object, Pose>(K, { transport: t });
  m.cue({
    patch: patch<object, Pose>(
      1000,
      () => {
        if (syncing) t.sync(16);
        return { x: 1 };
      },
      { writes: ['x'] },
    ),
  });
  t.sync(0);
  expect(() => m.probe(a)).toThrow('blits: cannot sync inside a patch, easing or signal');
  syncing = false;
  expect(m.probe(a).x).toBe(1);
});

it.each([false, true])(
  'lets a patch probe, pull and ask atRest of its own mix, lanes %s',
  (lanes) => {
    let read: unknown[] = [];
    const { m, a } = scene((m, b) => {
      const x = new Float64Array(1);
      m.pull([b], { x });
      read = [m.probe(b).x, x[0], m.atRest(b)];
    }, lanes);
    expect(m.probe(a).x).toBe(1);
    expect(read).toEqual([3, 3, false]);
  },
);

it('tells onWake of a retarget made inside a read once the read ends, free to cue', async () => {
  const { tween } = await import('../../../src/index.js');
  const a = {};
  const m = mix<object, Pose>(K);
  const p = tween<object, Pose>('x', { from: 0, to: 10, ms: 100, ease: 'linear' });
  m.cue({ patch: p, subjects: [a] });
  let armed = false;
  m.cue({
    patch: patch<object, Pose>(
      1000,
      () => {
        if (armed) {
          armed = false;
          p.to(a, 20, 100);
        }
        return { x: 0 };
      },
      { writes: ['x'] },
    ),
    subjects: [a],
  });
  m.sync(0);
  m.probe(a);
  let cued = 0;
  m.onWake(() => {
    m.cue({ patch: hold(1), subjects: [a] });
    cued++;
  });
  m.sync(16);
  armed = true;
  m.probe(a);
  expect(cued).toBe(1);
});
