import { expect, it, vi } from 'vitest';
import { kit, sum } from '../../../src/engine/fold/channels.js';
import { type Mixer, mix } from '../../../src/engine/mix/mixer.js';
import { spring, tween } from '../../../src/values/motion/motion.js';
import { keys } from '../../../src/values/motion/patch.js';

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
