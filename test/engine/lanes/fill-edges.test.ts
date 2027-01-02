import { createHistory as tape } from '@weasel-js/history';
import { expect, it, vi } from 'vitest';
import { kit, last, mul, sum, vec } from '../../../src/engine/fold/channels.js';
import { Lane, Per, Row } from '../../../src/engine/lanes/lane.js';
import { Owed } from '../../../src/engine/lanes/subjects/owed.js';
import { type Mixer, mix } from '../../../src/engine/mix/mixer.js';
import { level } from '../../../src/engine/mix/signals/signals.js';
import { wholeRecord } from '../../../src/engine/voice/records/record.js';
import type { Voice } from '../../../src/engine/voice/voice.js';
import type { Mix } from '../../../src/types.js';
import { color, oklab } from '../../../src/values/color/color.js';
import { angle, quat } from '../../../src/values/geometry/rotation.js';
import { glide, motionOf, spring, tween } from '../../../src/values/motion/motion.js';
import { keys, patch } from '../../../src/values/motion/patch.js';

type Part = { id: number };
type Pose = { x: number };

const K = kit<Pose>({ x: sum() });

function scene(lanes: boolean, channels = K) {
  const parts: Part[] = [{ id: 0 }, { id: 1 }, { id: 2 }];
  const m = mix<Part, Pose>(channels, { lanes }) as Mixer<Part, Pose>;
  const x = new Float64Array(parts.length);
  const read = (time: number) => {
    m.sync(time);
    m.pull(parts, { x });
    return [...x];
  };
  return { m, parts, x, read };
}

it('retries a keys fill that threw at the current time', () => {
  const { m, parts, read } = scene(true);
  let failing = false;
  m.cue({
    weight: () => 1,
    patch: keys<Part, Pose>(100, [
      { at: 0, delta: { x: 0 } },
      {
        at: 1,
        delta: { x: 100 },
        ease(u) {
          if (failing) {
            failing = false;
            throw new Error('easing failed');
          }
          return u;
        },
      },
    ]),
  });
  read(0);
  read(10);
  failing = true;
  expect(() => read(20)).toThrow('easing failed');
  expect(m.lanes?.holding).toBe(false);
  expect(m.lanes?.subjects.every((subject) => subject === undefined)).toBe(true);
  expect(m.probe(parts[0] as Part).x).toBeCloseTo(20);
});

it.each([false, true])('applies the channel interpolation to named keys, lanes %s', (lanes) => {
  const quadratic = Object.assign(sum(), {
    lerp: (a: number, b: number, u: number) => a + (b - a) * u * u,
  });
  const { m, parts, read } = scene(lanes, kit<Pose>({ x: quadratic }));
  for (const part of parts)
    m.cue({
      subjects: [part],
      patch: keys<Part, Pose>(100, [
        { at: 0, delta: { x: 0 } },
        { at: 1, delta: { x: 100 } },
      ]),
    });
  read(0);
  read(10);
  if (lanes) expect(m.lanes?.crowds.some((crowd) => !crowd.idle)).toBe(true);
  expect(read(50)).toEqual([25, 25, 25]);
});

it.each([false, true])('refreshes a paused custom easing on a new frame, lanes %s', (lanes) => {
  const { m, parts, read } = scene(lanes);
  let exponent = 1;
  const handles = parts.map((part) =>
    m.cue({
      subjects: [part],
      patch: keys<Part, Pose>(100, [
        { at: 0, delta: { x: 0 } },
        { at: 1, delta: { x: 100 }, ease: (u) => u ** exponent },
      ]),
    }),
  );
  read(0);
  read(10);
  expect(read(50)).toEqual([50, 50, 50]);
  for (const h of handles) h.rate = 0;
  exponent = 2;
  expect(read(60)).toEqual([25, 25, 25]);
});

it.each([false, true])('uses the previous keys read time in a signal, lanes %s', (lanes) => {
  const { m, parts, read } = scene(lanes);
  for (const part of parts)
    m.cue({
      subjects: [part],
      patch: keys<Part, Pose>(100, [{ at: 0, delta: { x: 100 } }]),
      weight: (_, { dt }) => Math.min(0.1 + dt / 100, 1),
    });
  read(0);
  for (const t of [16, 32, 48, 64]) expect(read(t)).toEqual([26, 26, 26]);
});

it.each([false, true])(
  'rejects an out-of-bound signal in a crowd and on a wide tween, crowd %s',
  (crowd) => {
    vi.stubEnv('NODE_ENV', 'production');
    try {
      const { m, parts, read } = scene(true);
      m.plot(parts, new Float64Array(parts.length * 2));
      const within = { x: 0, r: 1 };
      if (crowd) {
        for (const part of parts)
          m.cue({
            subjects: [part],
            patch: keys<Part, Pose>(100, [{ at: 0, delta: { x: 10 } }]),
            within,
            weight: () => 1,
          });
      } else {
        m.cue({
          patch: tween<Part, Pose>('x', { from: 10, to: 10, ms: 100 }),
          within,
          weight: () => 1,
        });
      }
      read(0);
      expect(read(10)).toEqual([10, 10, 10]);
      m.put(parts[0] as Part, 2, 0);
      expect(read(20)).toEqual([0, 10, 10]);
    } finally {
      vi.unstubAllEnvs();
    }
  },
);

it.each([false, true])('applies an immediate set after a silent lane read, crowd %s', (crowd) => {
  const { m, parts, read } = scene(true);
  const glide = tween<Part, Pose>('x', { from: 10, to: 40, ms: 100, ease: 'linear' });
  const first = parts[0] as Part;
  const h = m.cue({ patch: glide, ...(crowd ? { subjects: [first] } : {}) });
  if (crowd)
    for (const part of parts.slice(1))
      m.cue({ patch: tween<Part, Pose>('x', { from: 0, to: 10, ms: 100 }), subjects: [part] });
  read(0);
  read(10);
  expect(read(20)[0]).toBeCloseTo(16);
  h.weight = 0;
  expect(read(30)[0]).toBe(0);
  glide.set(first, 90);
  h.weight = 1;
  expect(m.probe(first).x).toBe(90);
});

it.each([false, true])(
  'settles silent motions after the stagger reaches their first read, crowd %s',
  (crowd) => {
    const { m, parts, read } = scene(true);
    const cue = (subjects?: Part[]) =>
      m.cue({
        patch: spring<Part, Pose>('x', { from: 1, to: 2 }),
        stagger: () => 100,
        weight: 0,
        subjects,
      });
    if (crowd) for (const part of parts) cue([part]);
    else cue();
    expect(read(0)).toEqual([0, 0, 0]);
    expect(m.inert).toBe(false);
    expect(read(400)).toEqual([0, 0, 0]);
    expect(m.inert).toBe(true);
  },
);

it('refreshes both named voices sharing a tween after retargeting the first', () => {
  const { m, parts, read } = scene(true);
  const glide = tween<Part, Pose>('x', { from: 10, to: 40, ms: 100, ease: 'linear' });
  for (const part of parts) m.cue({ patch: glide, subjects: [part] });
  read(0);
  read(10);
  expect(read(20)).toEqual([16, 16, 16]);
  glide.set(parts[0] as Part, 90);
  // Set at 20 on its own voice's clock, though a later voice plays the patch elsewhere.
  expect(read(30)).toEqual([85, 19, 19]);
});

it.each([false, true])('keeps crowd motion signal dt at the probe interval, lanes %s', (lanes) => {
  const { m, parts, read } = scene(lanes);
  for (const part of parts)
    m.cue({
      subjects: [part],
      patch: tween<Part, Pose>('x', { from: 100, to: 100, ms: 100 }),
      weight: (_, { dt }) => Math.min(0.1 + dt / 100, 1),
    });
  read(0);
  for (const t of [16, 32, 48, 64]) expect(read(t)).toEqual([26, 26, 26]);
});

it.each([false, true])(
  'refuses a patch setting a crowd tween of its own mix, and reads on after, lanes %s',
  (lanes) => {
    const { m, parts, read } = scene(lanes);
    const first = parts[0] as Part;
    const glide = tween<Part, Pose>('x', { from: 10, to: 40, ms: 100, ease: 'linear' });
    let change = false;
    m.cue({
      patch: patch<Part, Pose>(
        100,
        (_, part) => {
          if (part === first && change) {
            change = false;
            glide.set(first, 90, 30);
          }
          return { x: 1 };
        },
        { writes: ['x'] },
      ),
    });
    for (const part of parts) m.cue({ patch: glide, subjects: [part] });
    read(0);
    read(10);
    expect(read(20)).toEqual([17, 17, 17]);
    change = true;
    expect(() => read(30)).toThrow('blits: cannot set inside a patch, easing or signal');
    expect(read(30)).toEqual([20, 20, 20]);
  },
);

it('queues a stale stretch only once before the next crowd fill', () => {
  const { m, parts, read } = scene(true);
  const first = parts[0] as Part;
  const glide = tween<Part, Pose>('x', { from: 10, to: 40, ms: 100, ease: 'linear' });
  for (const part of parts) m.cue({ patch: glide, subjects: [part] });
  read(0);
  read(10);
  expect(read(20)).toEqual([16, 16, 16]);
  const crowd = m.lanes?.crowds[0];
  if (crowd === undefined) throw new Error('missing crowd');
  const lanes = m.lanes;
  if (lanes === null) throw new Error('missing lanes');
  const motion = motionOf<Part>(glide);
  if (motion === undefined) throw new Error('missing motion');
  for (let i = 0; i < 1000; i++) lanes.stretchChanged(motion, 0);
  glide.set(first, 999, 30);
  expect([...crowd.staleRows]).toHaveLength(3);
  expect(read(30)).toEqual([999, 19, 19]);
});

it('refills after a patch changes a level an earlier lane already read', () => {
  const { m, parts, read } = scene(true);
  const amplitude = level(1);
  const changes = parts[0] as Part;
  let changing = false;
  m.cue({ patch: keys<Part, Pose>(100, [{ at: 0, delta: { x: 10 } }]), weight: amplitude });
  m.cue({
    patch: patch<Part, Pose>(
      100,
      (_, part) => {
        if (part === changes && changing) {
          changing = false;
          amplitude.set(0);
        }
        return { x: 1 };
      },
      { writes: ['x'] },
    ),
  });
  read(0);
  read(10);
  expect(read(20)).toEqual([11, 11, 11]);
  m.sync(30);
  changing = true;
  m.probe(changes);
  expect(m.probe(parts[1] as Part).x).toBe(1);
});

it('retries a trailing lane whose first fold threw', () => {
  const { m, parts, read } = scene(true);
  const a = parts[0] as Part;
  m.cue({ patch: keys<Part, Pose>(100, [{ at: 0, delta: { x: 1 } }]) });
  read(0);
  read(10);
  let failing = true;
  m.cue({
    stagger: () => 0,
    patch: patch<Part, Pose>(
      100,
      () => {
        if (failing) {
          expect(m.lanes?.meeting).toBe(true);
          failing = false;
          throw new Error('first fold failed');
        }
        return { x: 2 };
      },
      { writes: ['x'] },
    ),
  });
  expect(() => m.probe(a)).toThrow('first fold failed');
  expect(m.probe(a).x).toBe(3);
});

it('keeps the outer first-fold voices when a patch probes another subject', () => {
  const { m, parts } = scene(true);
  const [a, b, c] = parts as [Part, Part, Part];
  const d = { id: 3 };
  m.cue({ patch: keys<Part, Pose>(100, [{ at: 0, delta: { x: 1 } }]) });
  for (const t of [0, 10, 20]) {
    m.sync(t);
    m.probe(a);
    m.probe(c);
  }
  const write = (x: number) => patch<Part, Pose>(100, () => ({ x }), { writes: ['x'] });
  m.cue({ patch: write(8), subjects: [b, d] });
  let nested = false;
  m.cue({
    stagger: () => 0,
    patch: patch<Part, Pose>(
      100,
      (_, part) => {
        if (part === a) {
          expect(m.lanes?.meeting).toBe(true);
          nested = true;
          expect(m.probe(b).x).toBe(11);
        }
        return { x: 2 };
      },
      { writes: ['x'] },
    ),
  });
  m.cue({ patch: write(4), subjects: [a, c] });
  expect(m.probe(a).x).toBe(7);
  expect(nested).toBe(true);
});

it('reads the full pose when a first lane fold probes its own subject', () => {
  const { m, parts } = scene(true);
  const [a, , c] = parts as [Part, Part, Part];
  m.cue({ patch: keys<Part, Pose>(100, [{ at: 0, delta: { x: 1 } }]) });
  for (const t of [0, 10, 20]) {
    m.sync(t);
    m.probe(a);
    m.probe(c);
  }
  expect(m.lanes?.folding).toBeNull();
  expect(m.lanes?.rec).toBeNull();
  let inside = false;
  let nested: number | undefined;
  m.cue({
    stagger: () => 0,
    patch: patch<Part, Pose>(
      100,
      (_, part) => {
        if (part === a && !inside) {
          inside = true;
          nested = m.probe(a).x;
          inside = false;
        }
        return { x: 2 };
      },
      { writes: ['x'] },
    ),
  });
  expect(m.probe(a).x).toBe(3);
  expect(nested).toBe(3);
  expect(m.lanes?.folding).toBeNull();
  expect(m.lanes?.rec).toBeNull();
});

it('keeps a bounded touch queue when voices expire without any probes', () => {
  const { m, parts } = scene(true);
  const k = keys<Part, Pose>(1, [{ at: 0, delta: { x: 1 } }]);
  m.sync(0);
  for (let i = 1; i <= 1000; i++) {
    m.cue({ patch: k, loop: 1 });
    m.sync(i * 2);
  }
  expect(m.lanes?.touched.length).toBeLessThanOrEqual(256);
  m.cue({ patch: k, loop: 1 });
  expect(m.probe(parts[0] as Part).x).toBe(1);
});

it('reads another lane row’s last probed weight before that row runs', () => {
  const { m, parts, read } = scene(true);
  const second = parts[1] as Part;
  let inspect = false;
  let seen: number | undefined;
  let weight = 1;
  const h = m.cue({
    patch: keys<Part, Pose>(100, [{ at: 0, delta: { x: 10 } }]),
    weight: (s) => {
      if (inspect && s.id === 0 && m.lanes?.filling) seen = h.weightOf(second);
      return s === second ? weight : 1;
    },
  });
  read(0);
  weight = 0.5;
  expect(read(10)).toEqual([10, 5, 10]);
  inspect = true;
  weight = 0.25;
  expect(read(20)).toEqual([10, 2.5, 10]);
  expect(seen).toBe(0.5);
});

it.each([0, 2])('refuses a weight that fades its subject mid-fill, slot %s', (leaving) => {
  const { m, read } = scene(true);
  let armed = false;
  const h = m.cue({
    patch: keys<Part, Pose>(100, [{ at: 0, delta: { x: 10 } }]),
    weight: (s) => {
      if (armed && s.id === leaving && m.lanes?.filling) h.fade({ subject: s, over: 0 });
      return 1;
    },
  });
  expect(read(0)).toEqual([10, 10, 10]);
  armed = true;
  expect(() => read(10)).toThrow('blits: cannot fade inside a patch, easing or signal');
  armed = false;
  expect(read(20)).toEqual([10, 10, 10]);
});

it('refuses a drop from a weight signal mid-fill', () => {
  const { m, parts, read } = scene(true);
  const target = parts[0] as Part;
  let armed = false;
  m.cue({
    patch: keys<Part, Pose>(100, [{ at: 0, delta: { x: 10 } }]),
    weight: (s) => {
      if (armed && s === target && m.lanes?.filling) m.drop(s);
      return 1;
    },
  });
  expect(read(0)).toEqual([10, 10, 10]);
  armed = true;
  expect(() => read(10)).toThrow('blits: cannot drop inside a patch, easing or signal');
  armed = false;
  expect(read(20)).toEqual([10, 10, 10]);
});

it.each([0, 2])('keeps the live row mapped when a recycled motion number is on row %s', (old) => {
  const { m, parts, read } = scene(true);
  const h = m.cue({ patch: tween<Part, Pose>('x', { from: 1, to: 2, ms: 100 }) });
  read(0);
  read(10);
  const lane = m.lanes?.byId.get(h.id);
  const [drop, live, last] = parts.map((part) => m.chains.get(part)?.slot as number);
  if (lane === undefined || drop === undefined || live === undefined || last === undefined)
    throw new Error('expected three laned positions');
  const stale = lane.positionOf(old === 0 ? drop : last);
  const current = lane.positionOf(live);
  const motion = 4;
  lane.data[stale * Row.STRIDE + Row.MSLOT] = motion;
  lane.numbered(stale, motion);
  lane.data[current * Row.STRIDE + Row.MSLOT] = motion;
  lane.numbered(current, motion);
  lane.remove(drop);
  expect(lane.positionOfMotion(motion)).toBe(lane.positionOf(live));
});

it('clears a dropped subject’s lane debt even above the signed 32-bit fill boundary', () => {
  const { m, parts } = scene(true);
  const lanes = m.lanes;
  if (lanes === null) throw new Error('expected lanes');
  const [a, b] = parts as [Part, Part, Part];
  const slot = lanes.number(a);
  const firstWideFill = 2 ** 31;
  lanes.fills = firstWideFill;
  lanes.owed.begin(firstWideFill);
  lanes.owed.owe(slot, [1], 1);
  expect(lanes.owes(slot)).toBe(true);
  expect(lanes.owesVoice(slot, 1)).toBe(true);
  lanes.release(slot);
  expect(lanes.owes(slot)).toBe(false);
  expect(lanes.number(b)).toBe(slot);
  expect(lanes.owesVoice(slot, 1)).toBe(false);
});

it('refuses a crowd row whose weight fades its own subject, and keeps the crowd', () => {
  const { m, parts, read } = scene(true);
  let armed = false;
  for (const part of parts) {
    const h = m.cue({
      subjects: [part],
      patch: keys<Part, Pose>(100, [{ at: 0, delta: { x: 10 } }]),
      weight: (subject) => {
        if (armed && part.id === 1 && m.lanes?.filling) h.fade({ subject, over: 0 });
        return 1;
      },
    });
  }
  expect(read(0)).toEqual([10, 10, 10]);
  expect(m.lanes?.crowds.some((c) => c.size === 3)).toBe(true);
  armed = true;
  expect(() => read(10)).toThrow('blits: cannot fade inside a patch, easing or signal');
  armed = false;
  expect(read(20)).toEqual([10, 10, 10]);
});

it('uses the vector member interpolator in busy named keys crowds', () => {
  type VectorPose = { p: [number, number] };
  const axis = sum();
  const p = vec(2, axis);
  axis.lerp = (a, b, u) => a + (b - a) * u * u;
  const m = mix<Part, VectorPose>(kit({ p }), { lanes: true }) as Mixer<Part, VectorPose>;
  const parts = Array.from({ length: 10 }, (_, id) => ({ id }));
  const delta = keys<Part, VectorPose>(100, [
    { at: 0, delta: { p: [0, 0] } },
    { at: 1, delta: { p: [8, 8] } },
  ]);
  for (const subject of parts) m.cue({ subjects: [subject], patch: delta });
  const out = new Float64Array(20);
  for (const t of [0, 10, 50]) {
    m.sync(t);
    m.pull(parts, { p: out });
  }
  expect(m.lanes?.crowds.some((crowd) => !crowd.idle)).toBe(true);
  expect([...out]).toEqual(new Array(20).fill(2));
});

it('folds a mixed angle and multiplier vector at its keys weight', () => {
  type VectorPose = { p: number[] };
  const m = mix<Part, VectorPose>(kit({ p: vec([angle(), mul()]) }), { lanes: true });
  const parts = Array.from({ length: 16 }, (_, id) => ({ id }));
  m.cue({
    patch: keys(100, [{ at: 0, delta: { p: [40, 2] } }]),
    weight: 0.5,
  });
  for (const t of [0, 10, 20]) {
    m.sync(t);
    for (const subject of parts) expect(m.probe(subject).p).toEqual([20, 1.5]);
  }
});

it('keeps the first lane read stamped when a nested probe grows the subject table', () => {
  const parts = Array.from({ length: 64 }, (_, id) => ({ id }));
  const first = parts[0] as Part;
  const m = mix<Part, Pose>(K) as Mixer<Part, Pose>;
  m.cue({ patch: keys<Part, Pose>(100, [{ at: 0, delta: { x: 1 } }]), loop: true });
  for (const t of [0, 10, 20]) {
    m.sync(t);
    m.pull(parts, { x: new Float64Array(parts.length) });
  }
  let grew = false;
  const h = m.cue({
    patch: patch<Part, Pose>(
      100,
      (_, subject) => {
        if (subject === first && !grew) {
          grew = true;
          m.probe({ id: 64 });
        }
        return { x: 2 };
      },
      { writes: ['x'] },
    ),
    stagger: () => 0,
  });
  expect(m.probe(first).x).toBe(3);
  expect(grew).toBe(true);
  expect(h.weightOf(first)).toBe(1);
});

it('does not refill the outer position during its first patch call', () => {
  const { m, parts, read } = scene(true);
  const [a, b] = parts as [Part, Part, Part];
  const weight = level(1);
  m.cue({ patch: keys<Part, Pose>(100, [{ at: 0, delta: { x: 10 } }]), weight });
  read(0);
  read(10);
  read(20);
  let called = false;
  m.cue({
    stagger: () => 0,
    patch: patch<Part, Pose>(
      100,
      (_, subject) => {
        if (subject === a && !called) {
          called = true;
          weight.set(0);
          expect(m.probe(b).x).toBe(2);
        }
        return { x: 2 };
      },
      { writes: ['x'] },
    ),
  });
  expect(m.probe(a).x).toBe(12);
  expect(called).toBe(true);
  expect(m.probe(a).x).toBe(2);
});

it('restores the outer fold weight after a nested first fold', () => {
  const { m, parts, read } = scene(true);
  const [a, b] = parts as [Part, Part, Part];
  m.cue({ patch: keys<Part, Pose>(100, [{ at: 0, delta: { x: 1 } }]) });
  read(0);
  read(10);
  read(20);
  let nested = false;
  m.cue({
    stagger: () => 0,
    patch: patch<Part, Pose>(
      100,
      (_, subject) => {
        if (subject === a && !nested) {
          nested = true;
          expect(m.probe(b).x).toBe(5);
        }
        return { x: 2 };
      },
      { writes: ['x'] },
    ),
  });
  m.cue({
    subjects: [b, parts[2] as Part],
    weight: 0.25,
    patch: patch(100, () => ({ x: 8 }), { writes: ['x'] }),
  });
  expect(m.probe(a).x).toBe(3);
  expect(nested).toBe(true);
});

it('finds the signless rest inside a vector with a heading', () => {
  type Rotation = [number, number, number, number, number];
  const m = mix<Part, { rotation: Rotation }>(kit({ rotation: vec([angle(), quat()]) }), {
    lanes: true,
  }) as Mixer<Part, { rotation: Rotation }>;
  const p = patch<Part, { rotation: Rotation }>(100, () => ({ rotation: [0, 0, 0, 1, 0] }), {
    writes: ['rotation'],
  });
  const subjects = [{ id: 0 }, { id: 1 }, { id: 2 }];
  m.sync(0);
  m.cue({ patch: p, loop: true });
  m.cue({ patch: p, loop: true });
  for (const t of [0, 10, 20]) {
    m.sync(t);
    for (const subject of subjects) m.probe(subject);
  }
  m.sync(30);
  expect(m.atRest(subjects[0] as Part)).toBe(true);
  expect(m.lanes?.laned).toHaveLength(1);
});

it('keeps a crowd sample across a silent same-frame refill and a retarget', () => {
  const { m, parts, read } = scene(true);
  const first = parts[0] as Part;
  const weight = level(1);
  const p = tween<Part, Pose>('x', { from: 0, to: 20, ms: 200, ease: 'linear' });
  m.sync(0);
  for (const part of parts) m.cue({ patch: p, subjects: [part], weight });
  read(0);
  read(10);
  read(20);
  expect(m.lanes?.crowds.some((c) => !c.idle)).toBe(true);
  m.sync(100);
  expect(m.probe(first).x).toBe(10);
  weight.set(0);
  expect(m.probe(first).x).toBe(0);
  p.to(first, 100, 50);
  weight.set(1);
  expect(m.probe(first).x).toBe(10);
});

it('invalidates prepared motion rows on both mixes sharing a patch', () => {
  const a = scene(true);
  const b = scene(true);
  const subject = a.parts[0] as Part;
  b.parts[0] = subject;
  const p = glide<Part, Pose>('x', { from: 0, velocity: 1 });
  for (const { m, parts, read } of [a, b]) {
    m.sync(0);
    for (const cell of parts) m.cue({ patch: p, subjects: [cell] });
    read(0);
    read(10);
    read(20);
    expect(m.lanes?.crowds.some((c) => !c.idle)).toBe(true);
  }
  p.set(subject, 10, 100);
  expect(b.read(100)[0]).toBe(10);
  expect(a.read(100)[0]).toBe(10);
});

it('does not initialize a silent subject when another subject triggers a refill', () => {
  const { m, parts, read } = scene(true);
  const first = parts[0] as Part;
  const other = parts[1] as Part;
  const asked: Part[] = [];
  const p = tween<Part, Pose>('x', {
    from: (part) => {
      asked.push(part);
      return 4;
    },
    to: 20,
    ms: 100,
    ease: 'linear',
  });
  m.sync(0);
  const h = m.cue({ patch: p, weight: 0 });
  read(0);
  read(10);
  read(20);
  expect(asked).toEqual([]);
  h.weight = 1;
  m.probe(other);
  expect(asked).toEqual([other]);
  m.probe(first);
  expect(asked).toEqual([other, first]);
});

it('shows an arc motion’s frozen first frame before a named subject’s delay', () => {
  const { m, parts, read } = scene(true);
  const first = parts[0] as Part;
  const second = parts[1] as Part;
  m.sync(0);
  m.arc({
    active: {
      patch: tween<Part, Pose>('x', { from: 4, to: 8, ms: 100, ease: 'linear' }),
      subjects: [first, second],
      stagger: (subject) => (subject === first ? 0 : 100),
    },
    hold: 200,
  });
  for (const t of [0, 10, 20, 30]) expect(read(t)[1]).toBe(4);
});

it('keeps a bounded mark when a nested finder probe grows the lane table', () => {
  type XY = Pose & { y: number };
  const parts = Array.from({ length: 64 }, (_, id) => ({ id }));
  const first = parts[0] as Part;
  const m = mix<Part, XY>(kit({ x: sum(), y: sum() }), { lanes: true }) as Mixer<Part, XY>;
  m.plot(parts, Float64Array.from(parts.flatMap((part) => [part.id, 0])));
  m.sync(0);
  m.cue({ patch: keys(100, [{ at: 0, delta: { x: 1 } }]), loop: true });
  let armed = false;
  m.cue({
    patch: patch<Part, XY>(100, () => ({ y: 8 }), { writes: ['y'], state: () => 0 }),
    weight: (part) => Number(part === first),
    within: {
      find(out) {
        if (armed) {
          armed = false;
          m.probe({ id: 64 });
        }
        out[0] = 0;
        return 1;
      },
    },
    loop: true,
  });
  for (const t of [0, 10, 20]) {
    m.sync(t);
    m.pull(parts, { x: new Float64Array(64), y: new Float64Array(64) });
  }
  expect(m.lanes?.offBounds).toHaveLength(1);
  armed = true;
  m.sync(30);
  expect(m.probe(first).y).toBe(8);
  expect(armed).toBe(false);
});

it('drops expired event finders when the touch queue compacts', () => {
  const parts = [{ id: 0 }, { id: 1 }];
  const m = mix<Part, Pose>(K, { lanes: true }) as Mixer<Part, Pose>;
  m.plot(parts, Float64Array.from(parts.flatMap((part) => [part.id, 0])));
  m.sync(0);
  m.cue({ patch: keys(1000, [{ at: 0, delta: { x: 1 } }]), loop: true });
  const event = patch<Part, Pose>(20, () => ({}), { writes: [] });
  const old = vi.fn(() => 0);
  for (let i = 0; i < 150; i++)
    m.cue({ patch: event, loop: false, weight: () => 0, within: { find: old } });
  m.pull(parts, { x: new Float64Array(2) });
  expect(m.lanes?.offBounds).toHaveLength(150);
  old.mockClear();
  m.sync(100);
  m.cue({ patch: event, loop: false, weight: () => 0, within: { find: () => 0 } });
  m.pull(parts, { x: new Float64Array(2) });
  expect(old).not.toHaveBeenCalled();
  expect(m.lanes?.offBounds).toHaveLength(1);
});

it('clears a last lane weight after a late bound and an off-lane transition', () => {
  type XY = Pose & { y: number };
  const parts = [{ id: 0 }, { id: 1 }];
  const target = parts[0] as Part;
  const m = mix<Part, XY>(kit({ x: sum(), y: sum() }), { lanes: true }) as Mixer<Part, XY>;
  const ball = { x: 0, r: 4 };
  m.sync(0);
  const h = m.cue({
    patch: keys(100, [{ at: 0, delta: { x: 1 } }]),
    weight: m.around(ball),
    loop: true,
  });
  m.cue({ patch: keys(100, [{ at: 0, delta: { y: 2 } }]), loop: true });
  m.probe(target);
  m.probe(parts[1] as Part);
  expect(m.cued[0]?.laned).toBe(true);
  m.plot(parts, Float64Array.from(parts.flatMap((part) => [part.id, 0])));
  m.sync(10);
  m.probe(target);
  expect(h.weightOf(target)).toBe(1);
  ball.x = 10;
  m.cue({
    patch: patch<Part, XY>(100, () => ({ x: 10 }), { writes: ['x'], state: () => 0 }),
    subjects: [parts[1] as Part],
  });
  m.sync(20);
  m.probe(target);
  expect(m.cued[0]?.laned).toBe(false);
  expect(h.weightOf(target)).toBe(0);
});

it('reads outside a bounded off-lane voice when its fade is waiting at rest', () => {
  type XY = Pose & { y: number };
  const parts = [{ id: 0 }, { id: 1 }];
  const m = mix<Part, XY>(kit({ x: sum(), y: sum() })) as Mixer<Part, XY>;
  const ball = { x: 0, r: 4 };
  m.plot(parts, Float64Array.from(parts.flatMap((part) => [part.id, 0])));
  m.sync(0);
  m.cue({ patch: keys(100, [{ at: 0, delta: { x: 1 } }]), loop: true });
  const h = m.cue({
    patch: patch<Part, XY>(100, () => ({ y: 0 }), { writes: ['y'], state: () => 0 }),
    weight: m.around(ball),
    loop: true,
  });
  const read = (t: number) => {
    m.sync(t);
    m.pull(parts, { x: new Float64Array(2), y: new Float64Array(2) });
  };
  read(0);
  read(10);
  ball.x = 100;
  read(20);
  read(30);
  expect(h.weightOf(parts[0] as Part)).toBe(0);
  h.fade({ at: 'rest' });
  read(40);
  read(50);
  expect(h.state).toBe('done');
});

it('preserves the current bare sample if its stretch changes during the fill', () => {
  const { m, parts, read } = scene(true);
  const first = parts[0] as Part;
  const p = tween<Part, Pose>('x', { from: 10, to: 40, ms: 100, ease: 'linear' });
  const source = motionOf<Part>(p);
  if (source === undefined) throw new Error('missing motion');
  const weight = level(1);
  let armed = false;
  m.sync(0);
  for (const subject of parts) m.cue({ patch: p, subjects: [subject] });
  m.cue({
    patch: patch<Part, Pose>(
      100,
      (_, subject) => {
        // Exercises a stretch invalidation at this point in the fill. Public writes are refused in a patch.
        if (subject === first && armed) {
          armed = false;
          source.change(first, { at: 30, x: [90] });
        }
        return { x: 1 };
      },
      { writes: ['x'] },
    ),
    weight,
  });
  read(0);
  read(10);
  read(20);
  expect(m.lanes?.crowds.some((c) => !c.idle)).toBe(true);
  armed = true;
  m.sync(30);
  expect(m.probe(first).x).toBe(20);
  expect(armed).toBe(false);
  weight.set(0);
  expect(m.probe(first).x).toBe(19);
});

it('checks crowd stretch flags again after computing the row weight', () => {
  const { m, parts, read } = scene(true);
  const first = parts[0] as Part;
  const p = tween<Part, Pose>('x', { from: 10, to: 40, ms: 100, ease: 'linear' });
  const source = motionOf<Part>(p);
  if (source === undefined) throw new Error('missing motion');
  let armed = false;
  m.sync(0);
  for (const subject of parts)
    m.cue({
      patch: p,
      subjects: [subject],
      weight: (part) => {
        if (part === first && armed) {
          armed = false;
          source.change(first, { at: 30, x: [90] });
        }
        return 1;
      },
    });
  read(0);
  read(10);
  read(20);
  expect(m.lanes?.crowds.some((c) => !c.idle)).toBe(true);
  armed = true;
  m.sync(30);
  expect(m.probe(first).x).toBe(90);
  expect(armed).toBe(false);
});

it('forgets a slot’s debt without forgetting others sharing its list', () => {
  const owed = new Owed();
  owed.grow(3);
  owed.begin(1);
  owed.owe(0, [42], 1);
  owed.owe(1, [42], 1);
  owed.owe(1, [42], 1);
  owed.forget(0);
  expect(owed.any()).toBe(true);
  expect(owed.owesVoice(1, 42)).toBe(true);
  owed.forget(1);
  expect(owed.any()).toBe(false);
});

it('initializes new slots by their own named off-lane reach', () => {
  type Pair = { x: number; y: number };
  const m = mix<Part, Pair>(kit({ x: sum(), y: { ...sum() } }), { lanes: true }) as Mixer<
    Part,
    Pair
  >;
  const a = { id: 0 };
  const b = { id: 1 };
  m.cue({ patch: keys<Part, Pair>(100, [{ at: 0, delta: { x: 1 } }]) });
  m.cue({
    patch: patch<Part, Pair>(0, () => ({ y: 2 }), { writes: ['y'] }),
    subjects: [a],
  });
  m.sync(0);
  m.probe(a);
  m.probe(b);
  const lanes = m.lanes;
  expect(lanes?.whole).toBe(false);
  expect(lanes?.alone(m.chain(a).slot)).toBe(false);
  expect(lanes?.alone(m.chain(b).slot)).toBe(true);
});

/** A role of two looping members at 0 and 8, half weight each, pulled over a crowd of subjects. */
function rolePull<T extends number | [number, number]>(
  m: Mix<Part, { p: T }>,
  at: (v: number) => T,
  pull: (parts: Part[], out: Float64Array) => void,
): number[] {
  const parts = Array.from({ length: 8 }, (_, id) => ({ id }));
  for (const v of [0, 8])
    m.cue({
      patch: keys(100, [{ at: 0, delta: { p: at(v) } }]),
      loop: true,
      role: 'r',
      weight: 0.5,
    });
  const out = new Float64Array(parts.length * 2);
  for (const t of [0, 10, 20]) {
    m.sync(t);
    pull(parts, out);
  }
  return [...out];
}

it('travels a qualified lane role by the current scalar interpolation', () => {
  const run = (lanes: boolean) => {
    const p = sum();
    const lerp = p.lerp;
    const m = mix<Part, { p: number }>(kit({ p }), { lanes });
    return rolePull(
      m,
      (v) => v,
      (parts, out) => {
        m.pull(parts, { p: out });
        p.lerp = (a, b, u) => lerp(a, b, u * u);
      },
    );
  };
  const general = run(false);
  expect(general.slice(0, 8)).toEqual(new Array(8).fill(2));
  expect(run(true)).toEqual(general);
});

it('travels a lane role by the interpolation of a vector member changed after it was built', () => {
  const make = () => {
    const axis = sum();
    const p = vec(2, axis);
    axis.lerp = (a, b, u) => a + (b - a) * u * u;
    return p;
  };
  const at = (v: number): [number, number] => [v, v];
  const run = (lanes: boolean) => {
    const m = mix<Part, { p: [number, number] }>(kit({ p: make() }), { lanes });
    return rolePull(m, at, (parts, out) => m.pull(parts, { p: out }));
  };
  const general = run(false);
  expect(general).toEqual(new Array(16).fill(2));
  expect(run(true)).toEqual(general);
});

it.each([false, true])('lands exactly on a named interior key, lanes %s', (lanes) => {
  const { m, parts, read } = scene(lanes);
  for (const part of parts)
    m.cue({
      subjects: [part],
      patch: keys<Part, Pose>(100, [
        { at: 0, delta: { x: 0 } },
        { at: 0.5, delta: { x: 10 }, ease: { linear: [0, 0.5] } },
        { at: 1, delta: { x: 20 } },
      ]),
    });
  read(0);
  read(10);
  if (lanes) expect(m.lanes?.crowds.some((crowd) => !crowd.idle)).toBe(true);
  expect(read(50)).toEqual([10, 10, 10]);
});

it.each(['ball', 'finder'] as const)('marks a newly numbered subject within a %s', (kind) => {
  type XY = Pose & { y: number };
  const runs = [false, true].map((lanes) => {
    const parts = [{ id: 0 }, { id: 1 }, { id: 2 }];
    const first = parts[0] as Part;
    const target = parts[1] as Part;
    const m = mix<Part, XY>(kit({ x: sum(), y: sum() }), { lanes });
    const weight = level(1);
    m.plot(parts, new Float64Array([0, 0, 10, 0, 0, 0]));
    m.cue({ patch: keys(1000, [{ at: 0, delta: { x: 1 } }]), weight });
    m.cue({
      patch: patch<Part, XY>(1000, () => ({ y: 8 }), { writes: ['y'], state: () => 0 }),
      weight: (part) => Number(part === target),
      within:
        kind === 'ball'
          ? { x: 10, r: 1 }
          : {
              find: (out) => {
                out[0] = 1;
                return 1;
              },
            },
    });
    for (const t of [0, 10, 20]) {
      m.sync(t);
      m.probe(first);
      m.probe(parts[2] as Part);
    }
    m.sync(30);
    m.probe(first);
    const firstRead = m.probe(target).y;
    weight.set(0.5);
    return [firstRead, m.probe(target).y];
  });
  expect(runs).toEqual([
    [8, 8],
    [8, 8],
  ]);
});

it.each(['crowd', 'wide'] as const)(
  'folds a bare %s tween into the current buffer after a nested probe grows it',
  (kind) => {
    const parts = Array.from({ length: 64 }, (_, id) => ({ id }));
    const m = mix<Part, Pose>(K, { lanes: true }) as Mixer<Part, Pose>;
    let grow = false;
    const authored = tween('x', {
      from: 0,
      to: 100,
      ms: 100,
      ease(u) {
        if (grow) {
          grow = false;
          m.probe({ id: 64 });
        }
        return u;
      },
    });
    if (kind === 'crowd') {
      for (const part of parts) m.cue({ subjects: [part], patch: authored });
    } else m.cue({ patch: authored });
    const x = new Float64Array(parts.length);
    for (const t of [0, 10, 20]) {
      m.sync(t);
      m.pull(parts, { x });
    }
    expect(m.lanes?.cap).toBe(64);
    grow = true;
    m.sync(30);
    expect(m.probe(parts[0] as Part).x).toBeCloseTo(30);
    expect(m.lanes?.cap).toBeGreaterThan(64);
  },
);

it.each([
  'lane retirement',
  'lane requalification',
  'crowd retirement',
  'crowd requalification',
] as const)('retries qualification after a throwing %s', (kind) => {
  const { m, parts, read } = scene(true);
  const first = parts[0] as Part;
  let failing = false;
  const motion = tween('x', { from: 0, to: 100, ms: 100, ease: 'linear' });
  m.cue({
    patch: motion,
    ...(kind.startsWith('crowd') ? { subjects: [first] } : {}),
  });
  m.cue({ patch: keys(100, [{ at: 0, delta: { x: 1 } }]) });
  for (const t of [0, 10, 20, 30]) read(t);
  const lanes = m.lanes;
  if (lanes === null) throw new Error('missing lanes');
  const voice = m.cued[0];
  if (voice === undefined) throw new Error('missing voice');
  const seat = lanes.seatFor(voice);
  const position = seat ? seat.crowd : lanes.byId.get(voice.id);
  if (position === undefined) throw new Error('missing position');
  const fix = position.fix.bind(position);
  position.fix = (p) => {
    if (failing) {
      failing = false;
      throw new Error('retirement easing failed');
    }
    fix(p);
  };
  const idle = m.chain(first).slot * Per.SLOT + Per.IDLE;
  const idleBefore = lanes.per[idle] as number;
  if (seat !== undefined) {
    seat.crowd.idle = true;
    lanes.per[idle] = idleBefore + 1;
  }
  if (kind !== 'lane requalification') {
    voice.state = 'done';
    lanes.touch(voice);
  }
  if (kind === 'lane requalification')
    m.cue({
      subjects: [first],
      patch: patch<Part, Pose>(100, () => ({ x: 3 }), { writes: ['x'], state: () => 0 }),
    });
  if (kind === 'crowd requalification') {
    lanes.qualifiedVersion = Number.NaN;
  }
  failing = true;
  expect(() => lanes.begin(m.sampled, m.version)).toThrow('retirement easing failed');
  expect(lanes.qualifiedVersion).toBeNaN();
  if (seat !== undefined) expect(lanes.per[idle]).toBe(idleBefore + 1);
  lanes.begin(m.sampled, m.version);
  if (seat !== undefined) expect(lanes.per[idle]).toBe(idleBefore);
  const run = voice.motion as NonNullable<typeof voice.motion>;
  expect(m.lanes?.motionSeats.has(run)).toBe(false);
  expect(m.lanes?.motionLanes.has(run)).toBe(false);
});

it.each(['crowd', 'wide', 'role'] as const)(
  'reads host easing after each subject weight in a %s',
  (kind) => {
    const runs = [false, true].map((lanes) => {
      const { m, parts, read } = scene(lanes);
      let exponent = 0;
      const authored = keys<Part, Pose>(100, [
        { at: 0, delta: { x: 0 } },
        { at: 1, delta: { x: 100 }, ease: (u) => u ** exponent },
      ]);
      function weight(part: Part) {
        exponent = part.id + 1;
        return 1;
      }
      if (kind === 'crowd') {
        for (const part of parts) m.cue({ patch: authored, subjects: [part], weight });
      } else m.cue({ patch: authored, weight, ...(kind === 'role' ? { role: 'r' } : {}) });
      read(0);
      read(10);
      return read(50);
    });
    expect(runs).toEqual([
      [50, 25, 12.5],
      [50, 25, 12.5],
    ]);
  },
);

it.each([false, true])('keeps state on the subject whose patch threw, lanes %s', (lanes) => {
  const { m, parts, read } = scene(lanes);
  let armed = false;
  let thrown = false;
  const key = {};
  m.cue({
    patch: patch<Part, Pose>(
      100,
      (_phase, subject, setting) => {
        if (!armed) return { x: 0 };
        const kept = setting.keep(key, () => ({ id: subject.id }));
        if (!thrown && subject === parts[0]) {
          thrown = true;
          throw new Error('kept before throwing');
        }
        return { x: kept.id };
      },
      { writes: ['x'] },
    ),
  });
  read(0);
  read(10);
  armed = true;
  m.sync(20);
  expect(() => m.probe(parts[0] as Part)).toThrow('kept before throwing');
  expect(m.probe(parts[1] as Part).x).toBe(1);
});

it('keeps the first held sample when a reverse tween refills', () => {
  const outputs = [false, true].map((lanes) => {
    const { m, parts, read } = scene(lanes);
    const target = parts[1] as Part;
    const tweened = tween<Part, Pose>('x', { from: 0, to: 0, ms: 100, ease: 'linear' });
    const h = m.cue({
      patch: tweened,
      freeze: 'after',
      stagger: (part) => (part === target ? 200 : 0),
    });
    tweened.to(target, 100, -50);
    for (const t of [0, 100, 200, 210, 220]) read(t);
    h.rate = -1;
    for (const t of [230, 250, 270, 290]) read(t);
    m.sync(300);
    const x = m.probe(target).x;
    tweened.to(target, 200, 5);
    return [x, m.probe(target).x];
  });
  expect(outputs).toEqual([
    [50, 50],
    [50, 50],
  ]);
});

it.each([false, true])(
  'keeps the last successful signal timestamp after keys easing throws, named %s',
  (named) => {
    const runs = [false, true].map((lanes) => {
      const { m, parts, read } = scene(lanes);
      const first = parts[0] as Part;
      let failing = false;
      const authored = keys<Part, Pose>(100, [
        { at: 0, delta: { x: 100 } },
        {
          at: 1,
          delta: { x: 100 },
          ease(u) {
            if (failing) {
              failing = false;
              throw new Error('keys easing failed');
            }
            return u;
          },
        },
      ]);
      const weight = (_: Part, setting: { dt: number }) => Math.max(0.01, setting.dt / 100);
      if (named) {
        for (const part of parts) m.cue({ patch: authored, subjects: [part], weight });
      } else m.cue({ patch: authored, weight });
      read(0);
      read(10);
      failing = true;
      m.sync(20);
      expect(() => m.probe(first)).toThrow('keys easing failed');
      m.sync(30);
      return m.probe(first).x;
    });
    expect(runs).toEqual([20, 20]);
  },
);

it.each(['motion', 'keys', 'crowd', 'fn'] as const)(
  'skips speculative %s samples when measuring dt',
  (kind) => {
    for (const skipped of [1, 3]) {
      const runs = [false, true].map((lanes) => {
        const { m, parts, read } = scene(lanes);
        const first = parts[0] as Part;
        const second = parts[1] as Part;
        const value = 100;
        const authored =
          kind === 'motion'
            ? tween<Part, Pose>('x', { from: value, to: value, ms: 100 })
            : kind === 'fn'
              ? patch<Part, Pose>(100, (_u, _s, setting) => ({ x: setting.dt }), { writes: ['x'] })
              : keys<Part, Pose>(100, [{ at: 0, delta: { x: value } }]);
        const weight = (_: Part, setting: { dt: number }) => Math.max(0.01, setting.dt / value);
        const spec = kind === 'fn' ? { patch: authored } : { patch: authored, weight };
        if (kind === 'crowd') {
          for (const part of parts) m.cue({ ...spec, subjects: [part], rate: 0 });
        } else m.cue({ ...spec, rate: 0 });
        const zero = level(0);
        m.cue({ patch: keys(100, [{ at: 0, delta: { x: 0 } }]), weight: zero });
        for (const t of [0, 10, 20]) read(t);
        for (let i = 1; i <= skipped; i++) {
          m.sync(20 + 10 * i);
          m.probe(second);
          zero.set(i);
          m.probe(second);
        }
        m.sync(30 + 10 * skipped);
        return m.probe(first).x;
      });
      const expected = (skipped + 1) * 10;
      expect(runs).toEqual([expected, expected]);
    }
  },
);

it('keeps a skipped signal clock through projection and seek', () => {
  const runs = [false, true].map((lanes) => {
    const first = { id: 0 };
    const parts = [first, { id: 1 }, { id: 2 }];
    const m = mix<Part, Pose>(K, { lanes, history: { ms: 500, tape }, keyOf: (part) => part.id });
    m.cue({
      patch: keys(100, [{ at: 0, delta: { x: 100 } }]),
      weight: (_, setting) => Math.max(0.01, setting.dt / 100),
    });
    const x = new Float64Array(parts.length);
    for (const t of [0, 10, 20]) {
      m.sync(t);
      m.pull(parts, { x });
    }
    m.sync(30);
    m.probe(parts[1] as Part);
    const projected = m.project(40).probe(first).x;
    m.sync(40);
    m.probe(first);
    m.seek(30);
    m.sync(50);
    return [projected, m.probe(first).x];
  });
  expect(runs[1]).toEqual(runs[0]);
  expect(runs[0]?.[0]).toBe(20);
});

it.each(['crowd', 'wide'] as const)('discards unread samples when muting a %s tween', (kind) => {
  const { m, parts, read } = scene(true);
  const calls: number[] = [];
  const motion = tween('x', {
    from: 0,
    to: 100,
    ms: 100,
    ease: (u) => {
      calls.push(u);
      return u;
    },
  });
  const handles =
    kind === 'crowd'
      ? parts.map((part) => m.cue({ patch: motion, subjects: [part] }))
      : [m.cue({ patch: motion })];
  for (const t of [0, 10, 20, 30]) read(t);
  for (const h of handles) h.weight = 0;
  calls.length = 0;
  expect(read(40)).toEqual([0, 0, 0]);
  expect(read(50)).toEqual([0, 0, 0]);
  expect(calls).toEqual([]);
  for (const h of handles) h.weight = 1;
  expect(read(60)).toEqual([60, 60, 60]);
});

it('skips a muted color tween’s easing in a busy crowd', () => {
  const parts = Array.from({ length: 16 }, (_, id) => ({ id }));
  const m = mix<Part, { x: number[] }>(kit({ x: color() }), { lanes: true }) as Mixer<
    Part,
    { x: number[] }
  >;
  const calls: number[] = [];
  const motion = tween<Part, { x: number[] }, number[]>('x', {
    from: [0, 0, 0, 1],
    to: [1, 1, 1, 1],
    ms: 100,
    ease: (u) => {
      calls.push(u);
      return u;
    },
  });
  const hs = parts.map((part) => m.cue({ patch: motion, subjects: [part] }));
  for (const t of [0, 10, 20, 30]) {
    m.sync(t);
    for (const part of parts) m.probe(part);
  }
  expect(m.lanes?.crowds.some((c) => !c.idle)).toBe(true);
  for (const h of hs) h.weight = 0;
  calls.length = 0;
  for (const t of [40, 50]) {
    m.sync(t);
    for (const part of parts) m.probe(part);
  }
  expect(calls).toEqual([]);
});

it.each(['crowd', 'wide'] as const)('drops unread bare samples from a failed %s fill', (kind) => {
  const parts = Array.from({ length: 64 }, (_, id) => ({ id }));
  const m = mix<Part, Pose>(K, { lanes: true }) as Mixer<Part, Pose>;
  const x = new Float64Array(parts.length);
  const read = (time: number) => {
    m.sync(time);
    m.pull(parts, { x });
    return [...x];
  };
  let remaining = Infinity;
  const calls: number[] = [];
  const motion = tween<Part, Pose>('x', {
    from: 0,
    to: 100,
    ms: (p) => 100 + p.id,
    ease: (u) => {
      calls.push(u);
      if (--remaining === 0) throw new Error('failed bare fill');
      return u;
    },
  });
  if (kind === 'crowd') for (const part of parts) m.cue({ patch: motion, subjects: [part] });
  else m.cue({ patch: motion });
  for (const t of [0, 10, 20, 30]) read(t);
  remaining = 2;
  expect(() => read(40)).toThrow('failed bare fill');
  calls.length = 0;
  motion.to(parts[0] as Part, 80);
  expect(calls).not.toContain(30 / 100);
  expect(calls).not.toContain(NaN);
  expect(read(50).every(Number.isFinite)).toBe(true);
});

it.each(['wide tween', 'crowd', 'keys role'] as const)(
  'leaves a failed %s fill to the requested subjects',
  (kind) => {
    const observed = [false, true].map((lanes) => {
      const { m, parts, read } = scene(lanes);
      const [a, b] = parts as [Part, Part, Part];
      const ease = (p: number) => {
        if (m.now === 50 && Math.abs(p - 0.25) < 0.01) throw new Error('second subject');
        return p;
      };
      const motion = () => tween<Part, Pose>('x', { from: 0, to: 100, ms: 100, ease });
      const stagger = (part: Part) => (part === b ? 25 : 0);
      if (kind === 'wide tween') m.cue({ patch: motion(), stagger });
      else if (kind === 'crowd') {
        for (const part of parts) m.cue({ patch: motion(), subjects: [part], stagger });
      } else
        m.cue({
          patch: keys<Part, Pose>(100, [
            { at: 0, delta: { x: 0 } },
            { at: 1, delta: { x: 100 }, ease },
          ]),
          role: 'position',
          stagger,
        });
      for (const t of [0, 15, 30, 40]) read(t);
      m.sync(50);
      const first = m.probe(a).x;
      expect(() => m.probe(b)).toThrow('second subject');
      const again = m.probe(a).x;
      return { first, again, next: read(60) };
    });
    expect(observed[1]).toEqual(observed[0]);
  },
);

it('marks a subject first numbered by a later bound finder', () => {
  type XY = Pose & { y: number };
  const first = { id: 0 };
  const second = { id: 1 };
  const fresh = { id: 2 };
  const m = mix<Part, XY>(kit({ x: sum(), y: sum() }), { lanes: true }) as Mixer<Part, XY>;
  const weight = level(1);
  m.plot([first, second, fresh], Float64Array.of(0, 0, 1, 0, 2, 0));
  m.sync(0);
  m.cue({ patch: keys(100, [{ at: 0, delta: { x: 1 } }]), weight });
  for (const t of [0, 10, 20]) {
    m.sync(t);
    m.probe(first);
    m.probe(second);
  }
  const edit = patch<Part, XY>(100, () => ({ y: 8 }), { writes: ['y'], state: () => 0 });
  m.cue({
    patch: edit,
    weight: () => 1,
    within: {
      find(out) {
        out[0] = fresh.id;
        return 1;
      },
    },
  });
  let nested: number | undefined;
  let armed = true;
  m.cue({
    patch: edit,
    weight: () => 1,
    within: {
      find() {
        if (armed) {
          armed = false;
          nested = m.probe(fresh).y;
        }
        return 0;
      },
    },
  });
  m.probe(first);
  expect(nested).toBe(8);
  expect((m.lanes?.off[m.lanes.host.slotOf(fresh)] ?? 0) & 2).toBe(2);
  weight.set(0.5);
  expect(m.probe(fresh)).toMatchObject({ x: 0.5, y: 8 });
});

it.each([false, true])('keeps a delivered weight through a nested dry read, lanes %s', (lanes) => {
  const { m, parts } = scene(lanes);
  const [a, b] = parts as [Part, Part];
  let weight = 0.5;
  const h = m.cue({
    patch: patch<Part, Pose>(100, () => ({ x: 2 }), { writes: ['x'] }),
    weight: () => weight,
  });
  const base = keys<Part, Pose>(100, [{ at: 0, delta: { x: 1 } }]);
  m.cue({ patch: base });
  for (const t of [0, 10, 20]) {
    if (t === 20) weight = 0.75;
    m.sync(t);
    m.probe(a);
    m.probe(b);
  }
  if (lanes) expect(m.lanes?.servedLast(m.lanes.host.slotOf(a))).toBe(true);
  expect(h.weightOf(a)).toBe(0.75);
  let called = false;
  m.cue({
    stagger: () => 0,
    patch: patch<Part, Pose>(
      100,
      (_, subject) => {
        if (subject === b && !called) {
          called = true;
          m.atRest(a);
        }
        return { x: 3 };
      },
      { writes: ['x'] },
    ),
  });
  m.probe(b);
  expect(called).toBe(true);
  if (lanes) expect(m.lanes?.servedLast(m.lanes.host.slotOf(a))).toBe(true);
  expect(h.weightOf(a)).toBe(0.75);
});

it('keeps the outer keyed delta through a nested subject read', () => {
  type Two = { x: number; y: number; position: [number, number] };
  const poses = [false, true].map((lanes) => {
    const a = { id: 0 };
    const b = { id: 1 };
    const c = { id: 2 };
    let nested = false;
    let armed = false;
    const y = Object.assign(sum(), {
      lerp(from: number, to: number, u: number) {
        if (armed && !nested) {
          nested = true;
          m.probe(b);
        }
        return from + (to - from) * u;
      },
    });
    const m = mix<Part, Two>(kit({ x: sum(), y, position: vec([sum(), sum()]) }), { lanes });
    m.cue({ patch: keys<Part, Two>(100, [{ at: 0, delta: { x: 1 } }]) });
    for (const t of [0, 10, 20]) {
      m.sync(t);
      for (const p of [a, b, c]) m.probe(p);
    }
    m.cue({
      subjects: [a, b, c],
      stagger: (part) => (part === b ? 10 : 0),
      seek: 50,
      patch: keys<Part, Two>(100, [
        { at: 0, delta: { x: 0, position: [0, 0], y: 0 } },
        { at: 1, delta: { x: 100, position: [100, -100], y: 100 } },
      ]),
    });
    armed = true;
    const first = m.probe(a);
    expect(nested).toBe(true);
    return [first, m.probe(b), m.probe(c)];
  });
  expect(poses[1]).toEqual(poses[0]);
});

it('keeps the outer subject in its band after a nested first fold', () => {
  const tint = oklab(0x40e020);
  type Tint = { x?: number[] };
  for (const lanes of [false, true]) {
    const m = mix<Part, Tint>(kit({ x: color(last()) }), {
      lanes,
      band: { on: 0.6, off: 0.4 },
    }) as Mixer<Part, Tint>;
    const [a, b, c] = [{ id: 0 }, { id: 1 }, { id: 2 }] as const;
    m.cue({
      weight: 0,
      patch: keys<Part, Tint>(100, [{ at: 0, delta: { x: tint } }]),
    });
    for (const t of [0, 10, 20]) {
      m.sync(t);
      for (const part of [a, b, c]) m.probe(part);
    }
    let nested = false;
    const h = m.cue({
      weight: 0.8,
      stagger: () => 0,
      patch: patch<Part, Tint>(
        100,
        (_phase, part) => {
          if (part === a && !nested) {
            if (lanes) expect(m.lanes?.meeting).toBe(true);
            nested = true;
            expect(m.probe(b).x).toEqual(tint);
          }
          return { x: tint };
        },
        { writes: ['x'] },
      ),
    });
    expect(m.probe(a).x).toEqual(tint);
    expect(nested).toBe(true);
    h.weight = 0.5;
    expect(m.probe(a).x).toEqual(tint);
    h.weight = 0.3;
    expect(m.probe(a).x).toBeUndefined();
  }
});

it('bounds both lane indexes when named subjects have high numbers', () => {
  const { m, parts } = scene(true);
  m.sync(0);
  m.cue({
    subjects: parts.slice(0, 2),
    patch: tween<Part, Pose>('x', { from: 0, to: 1, ms: 100 }),
  });
  const lane = new Lane(m.cued[0] as Voice<Part, Pose>);
  const held = wholeRecord(null, true, undefined);
  lane.add(99_999, held);
  lane.add(50_000, held);
  lane.numbered(0, 70_000);
  lane.data[Row.MSLOT] = 70_000;
  lane.numbered(1, 90_000);
  lane.data[Row.STRIDE + Row.MSLOT] = 90_000;
  const indexes = lane as unknown as { at: { capacity: number }; byMotion: { capacity: number } };
  expect(indexes.at.capacity).toBe(2);
  expect(indexes.byMotion.capacity).toBe(2);
  lane.renumber(99_999, 3);
  expect(lane.positionOf(99_999)).toBe(-1);
  expect(lane.positionOf(3)).toBe(0);
  lane.remove(3);
  expect(lane.positionOf(50_000)).toBe(0);
  expect(lane.positionOfMotion(70_000)).toBe(-1);
  expect(lane.positionOfMotion(90_000)).toBe(0);
  lane.reserve(50_001, 50_001);
  expect(lane.positionOf(50_000)).toBe(0);
  expect(indexes.at.capacity).toBe(50_001);
});

it('keeps a nested subject’s record apart from the outer first fold', () => {
  const { m, parts } = scene(true);
  const [a, c, d] = parts as [Part, Part, Part];
  const b = { id: 3 };
  const idle = { id: 4 };
  const owner = {};
  m.cue({ patch: keys<Part, Pose>(100, [{ at: 0, delta: { x: 1 } }]) });
  for (const t of [0, 10, 20]) {
    m.sync(t);
    for (const part of [a, c, d]) m.probe(part);
    if (t === 0) m.probe(idle);
  }
  let nested = false;
  m.cue({
    patch: patch<Part, Pose>(
      100,
      (_phase, subject, setting) => {
        if (subject === a && !nested) {
          expect(m.lanes?.meeting).toBe(true);
          expect(m.cued.at(-1)?.sharing).toBe(true);
          nested = true;
          expect(m.probe(b).x).toBe(21);
        }
        if (subject === b) return { x: setting.keep(owner, () => ({ x: 20 })).x };
        return { x: 10 };
      },
      { writes: ['x'] },
    ),
  });
  expect(m.probe(a).x).toBe(11);
  expect(nested).toBe(true);
  expect(m.probe(b).x).toBe(21);
});

it('reads as the general path does while a paused mix fails to fill, and fills once it can', () => {
  const observed = [false, true].map((lanes) => {
    const { m, parts, read } = scene(lanes);
    const [a, b] = parts as [Part, Part, Part];
    let fail = true;
    const ease = (p: number) => {
      if (fail && m.now === 50 && Math.abs(p - 0.25) < 0.01) throw new Error('second subject');
      return p;
    };
    m.cue({
      patch: tween<Part, Pose>('x', { from: 0, to: 100, ms: 100, ease }),
      stagger: (part) => (part === b ? 25 : 0),
    });
    for (const t of [0, 15, 30, 40]) read(t);
    m.sync(50);
    expect(m.probe(a).x).toBe(50);
    expect(() => m.probe(b)).toThrow('second subject');
    m.rate = 0;
    const paused: number[] = [];
    for (const t of [60, 70]) {
      m.sync(t);
      paused.push(m.probe(a).x);
      expect(() => m.probe(b)).toThrow('second subject');
    }
    fail = false;
    paused.push(m.probe(b).x);
    m.sync(80);
    paused.push(m.probe(a).x, m.probe(b).x);
    if (lanes) expect(m.lanes?.busyFill).toBe(m.lanes?.fills);
    m.rate = 1;
    m.sync(90);
    return { paused, after: [m.probe(a).x, m.probe(b).x] };
  });
  expect(observed[1]).toEqual(observed[0]);
});
