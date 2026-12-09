import { expect, it, vi } from 'vitest';
import { kit, mul, sum, vec } from '../../../src/engine/fold/channels.js';
import { Row } from '../../../src/engine/lanes/lane.js';
import { type Mixer, mix } from '../../../src/engine/mix/mixer.js';
import { level } from '../../../src/engine/mix/signals/signals.js';
import { angle } from '../../../src/values/geometry/rotation.js';
import { spring, tween } from '../../../src/values/motion/motion.js';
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
  expect(read(30)).toEqual([90, 19, 19]);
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
  for (let i = 0; i < 1000; i++) lanes.stretchChanged(crowd.voiceAt(0).id, 0);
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
