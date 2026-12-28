import { createHistory as tape } from '@weasel-js/history';
import { expect, it } from 'vitest';
import { kit, sum } from '../../../src/engine/fold/channels.js';
import { mix } from '../../../src/engine/mix/mixer.js';
import { transport } from '../../../src/engine/time/transport/transport.js';
import type { Mix } from '../../../src/types.js';
import { tween } from '../../../src/values/motion/motion.js';
import { patch } from '../../../src/values/motion/patch.js';
import { memoryStore } from '../../store.js';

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

/** A tween on `x` for subject `a`, cued on a mix of its own, and a patch of that mix that runs `inside` once armed. */
function retargeting(inside: (p: ReturnType<typeof tween<object, Pose>>, a: object) => void) {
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
          inside(p, a);
        }
        return { x: 0 };
      },
      { writes: ['x'] },
    ),
    subjects: [a],
  });
  m.sync(0);
  m.probe(a);
  m.sync(16);
  return { m, a, p, arm: () => (armed = true) };
}

it("refuses a motion patch's own retarget from a read of a mix it plays on, and reads on after", () => {
  const { m, a, arm } = retargeting((p, a) => p.to(a, 20, 100));
  arm();
  expect(() => m.probe(a)).toThrow('blits: cannot retarget inside a patch, easing or signal');
  expect(m.probe(a).x).toBeCloseTo(1.6);
});

it('lets a patch of one mix retarget a motion that plays on another', () => {
  const { m, a, p } = retargeting(() => {});
  const other = mix<object, Pose>(K);
  other.cue({
    patch: patch<object, Pose>(
      1000,
      () => {
        p.to(a, 20, 100);
        return { x: 0 };
      },
      { writes: ['x'] },
    ),
    subjects: [a],
  });
  other.sync(0);
  expect(() => other.probe(a)).not.toThrow();
  m.sync(32);
  expect(m.probe(a).x).toBeGreaterThan(3.2);
});

it("refuses a write from a store's pack as a sync pages out a subject's leaving", () => {
  const a = { id: 'a' };
  const b = { id: 'b' };
  const m = mix<{ id: string }, Pose>(K, {
    history: { ms: 100, every: 50, tape, store: memoryStore() },
    stepMs: 4,
    keyOf: (p: { id: string }) => p.id,
  });
  let armed = false;
  const h = m.cue({
    patch: patch<{ id: string }, Pose, { n: number }>(0, (_p, _s, st) => ({ x: st.state.n }), {
      writes: ['x'],
      state: () => ({ n: 0 }),
      step: (s) => {
        s.n++;
      },
      pack: (s) => {
        if (armed) m.cue({ patch: hold(1), subjects: [a] });
        return { ...s };
      },
      unpack: (d) => ({ ...(d as { n: number }) }),
    }),
  });
  let threw: unknown;
  for (let t = 0; t <= 600 && threw === undefined; t += 16) {
    armed = true;
    try {
      m.sync(t);
    } catch (e) {
      threw = e;
    }
    armed = false;
    m.probe(a);
    if (t < 208) m.probe(b);
    if (t === 96) h.fade({ subject: b, over: 50 });
    if (t === 208) m.drop(b);
  }
  expect(String(threw)).toContain('blits: cannot cue inside a patch, easing or signal');
});

it("refuses a write from a store's unpack as a seek brings a record back", async () => {
  const a = { id: 'a' };
  const m = mix<{ id: string }, Pose>(K, {
    history: { ms: 100, every: 50, tape, store: memoryStore() },
    stepMs: 4,
    keyOf: (p: { id: string }) => p.id,
  });
  let armed = false;
  m.cue({
    patch: patch<{ id: string }, Pose, { n: number }>(0, (_p, _s, st) => ({ x: st.state.n }), {
      writes: ['x'],
      state: () => ({ n: 0 }),
      step: (s) => {
        s.n++;
      },
      pack: (s) => ({ ...s }),
      unpack: (d) => {
        if (armed) m.cue({ patch: hold(1), subjects: [a] });
        return { ...(d as { n: number }) };
      },
    }),
  });
  for (let t = 0; t <= 600; t += 16) {
    m.sync(t);
    m.probe(a);
  }
  await m.prepare(200);
  armed = true;
  expect(() => m.seek(200)).toThrow('blits: cannot cue inside a patch, easing or signal');
});

it("refuses a write from a motion's duration as inert asks whether it landed", () => {
  const a = {};
  const b = {};
  const m = mix<object, Pose>(K);
  let armed = false;
  const ms = () => {
    if (armed) m.cue({ patch: hold(1), subjects: [a] });
    return 100;
  };
  m.sync(0);
  m.cue({
    patch: tween<object, Pose>('x', { from: 0, to: 10, ms }),
    subjects: [a, b],
    stagger: (subject) => (subject === b ? 50 : 0),
  });
  m.probe(a);
  m.probe(b);
  // Both would have landed, and b, met inside its stagger, is unread since: inert asks the duration
  // of the stretch its first read would start.
  m.sync(400);
  m.probe(a);
  armed = true;
  expect(() => m.inert).toThrow('blits: cannot cue inside a patch, easing or signal');
  armed = false;
  expect(m.inert).toBe(true);
});

it("answers inert for a tween without asking its easing, through a retarget's stretch", () => {
  const a = {};
  const m = mix<object, Pose>(K);
  let asking = false;
  let asked = 0;
  const ease = (u: number) => {
    if (asking) asked++;
    return u;
  };
  const p = tween<object, Pose>('x', { from: 0, to: 10, ms: 100, ease });
  m.cue({ patch: p, subjects: [a] });
  m.sync(0);
  m.probe(a);
  const rested: number[] = [];
  for (let t = 16; t <= 240; t += 16) {
    m.sync(t);
    asking = true;
    if (m.inert) rested.push(t);
    asking = false;
    m.probe(a);
    if (t === 48) p.to(a, 20, 100);
  }
  expect(asked).toBe(0);
  // The retarget takes effect at 100 and lands at 200.
  expect(rested).toEqual([208, 224, 240]);
});
