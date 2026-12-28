import { gpu, gpuOf } from '../../src/gpu/engine.js';
import type { GpuDevice } from '../../src/gpu/webgpu.js';
import {
  angle,
  type Keyframe,
  type KeysOptions,
  keys,
  kit,
  max,
  mix,
  mixer,
  mul,
  sum,
  vec,
} from '../../src/index.js';
import { close, closeNear, readBack, test } from './harness.js';

interface C {
  x: number;
}
type P = { s: number; m: number; x: number; p: number[]; a: number };
const N = 65;
const cells: C[] = Array.from({ length: N }, (_, i) => ({ x: i / (N - 1) }));
const NAMES = ['s', 'm', 'x', 'p', 'a'] as const;
const AXES: Record<(typeof NAMES)[number], number> = { s: 1, m: 1, x: 1, p: 3, a: 1 };
const TIMES = [0, 130, 499, 500, 501, 870, 2300];

type Cue = {
  stops: Keyframe<P>[];
  opts?: KeysOptions<P>;
  weight?: number;
  loop?: boolean;
  freeze?: 'after';
  role?: string;
};

const make = (cues: Cue[], engine: typeof mixer, subjects: C[]) => {
  const makeKit = () => kit<P>({ s: sum(), m: mul(), x: max(), p: vec(3, sum()), a: angle() });
  const k = makeKit();
  const m = mix<C, P>(makeKit(), { engine, name: 'keys' });
  m.sync(0);
  for (const c of cues)
    m.cue({
      patch: keys<C, P>(1000, c.stops, { kit: k, ...c.opts }),
      subjects,
      weight: c.weight ?? 1,
      loop: c.loop ?? true,
      freeze: c.freeze,
      ...(c.role === undefined ? {} : { role: c.role }),
    });
  return m;
};

/** Plays the same keys voices on the GPU and the CPU and compares every subject at `TIMES`. */
async function agree(device: GpuDevice, cues: Cue[], near = false) {
  const g = make(cues, gpu({ device }), cells);
  const c = make(cues, mixer, cells);
  const side = gpuOf(g);
  side.subjects(cells, (s) => ({ x: s.x }));
  for (const name of NAMES) side.channel(name);
  await side.ready;
  // Keys ignore the subject, so one lone CPU mix gives the value at any nearby time.
  const cpuAt = (t: number, name: (typeof NAMES)[number], a: number) => {
    const one = make(cues, mixer, [cells[0] as C]);
    one.sync(t);
    const v = one.probe(cells[0] as C)[name];
    return (Array.isArray(v) ? v[a] : v) as number;
  };
  for (const t of TIMES) {
    g.sync(t);
    c.sync(t);
    for (const name of NAMES) {
      const ch = side.channel(name);
      if (ch === null) throw new Error(`${name} is not on the GPU`);
      const axes = AXES[name];
      const got = await readBack(device, ch.buffer, ch.offset, N * axes * 4);
      cells.forEach((s, i) => {
        const want = c.probe(s)[name];
        for (let a = 0; a < axes; a++) {
          const what = `${name}[${a}] t ${t} subject ${i}`;
          const v = got[i * axes + a] as number;
          if (near) closeNear(v, (tt) => cpuAt(tt, name, a), t, what);
          else close(v, (Array.isArray(want) ? want[a] : want) as number, what);
        }
      });
    }
  }
}

const MIXED: Keyframe<P>[] = [
  { at: 0, delta: { s: 0, m: 1, x: 0 } },
  { at: 0.25, delta: { s: 1, m: 2, x: 0.4 }, ease: 'ease-in' },
  { at: 0.5, delta: { s: 3, m: 0.5, x: 1.5 } },
  { at: 0.8, delta: { s: -1, m: 3, x: 0.2 }, ease: { bezier: [0.3, -0.4, 0.6, 1.5] } },
  { at: 1, delta: { s: 2, m: 1, x: 1 } },
];

test('keys: a standalone patch-kit lerp leaves GPU playback on the receiving channel', (d) =>
  agree(d, [
    {
      stops: [
        { at: 0, delta: { s: 0 } },
        { at: 1, delta: { s: 10 } },
      ],
      opts: { kit: { s: { ...sum(), lerp: (a, b, u) => a + (b - a) * u * u } } },
    },
  ]));

test('keys: stops with mixed easings on sum, mul and max', (d) =>
  agree(d, [
    { stops: MIXED, opts: { ease: 'ease-out', easeBy: (c) => (c === 'm' ? 'ease' : undefined) } },
  ]));

test('keys: a vec(3, sum()) track', (d) =>
  agree(d, [
    {
      stops: [
        { at: 0, delta: { p: [0, 0, 0] } },
        { at: 0.5, delta: { p: [1, 2, 3] }, ease: 'ease-in-out' },
        { at: 1, delta: { p: [-1, 0, 4] } },
      ],
    },
  ]));

test('keys: an angle track crossing 0', (d) =>
  agree(d, [
    {
      stops: [
        { at: 0, delta: { a: 340 } },
        { at: 0.5, delta: { a: 20 } },
        { at: 1, delta: { a: -30 } },
      ],
    },
  ]));

test('keys: delayBy on one channel', (d) =>
  agree(d, [{ stops: MIXED, opts: { delayBy: (c) => (c === 's' ? 300 : 0) } }]));

test('keys: a delay as long as the duration, or longer', (d) =>
  agree(d, [
    { stops: MIXED, opts: { delayBy: (c) => (c === 's' ? 1000 : c === 'm' ? 1500 : 0) } },
  ]));

test('keys: steps easing', (d) =>
  agree(
    d,
    [
      {
        stops: [
          { at: 0, delta: { s: 0, x: 0 } },
          { at: 1, delta: { s: 4, x: 2 }, ease: { steps: 4 } },
        ],
      },
      {
        stops: [
          { at: 0.1, delta: { m: 1 } },
          { at: 0.9, delta: { m: 3 }, ease: { steps: 3, jump: 'start' } },
        ],
      },
    ],
    true,
  ));

test('keys: two patches with different stops in one frame', (d) =>
  agree(d, [
    { stops: MIXED },
    {
      stops: [
        { at: 0.2, delta: { s: 5, x: 3, a: 90 } },
        { at: 0.6, delta: { s: -2, x: 0.5, a: 270 }, ease: 'ease-in' },
      ],
      weight: 0.6,
    },
  ]));

test('keys: a role of two keys voices', (d) =>
  agree(d, [
    { stops: MIXED, role: 'r' },
    {
      stops: [
        { at: 0, delta: { s: 4, m: 2, x: 1, a: 350 } },
        { at: 1, delta: { s: 0, m: 0.5, x: 0, a: 10 } },
      ],
      role: 'r',
      weight: 0.5,
    },
  ]));

test('keys: past the end, not looped', (d) => agree(d, [{ stops: MIXED, loop: false }]));

test('keys: an almost half-turn keeps its authored direction before and at the endpoint', (d) =>
  agree(d, [
    {
      stops: [
        { at: 0, delta: { a: 0 } },
        { at: 0.5, delta: { a: 179.999999 } },
        { at: 1, delta: { a: 0 } },
      ],
      opts: { ease: 'linear' },
    },
  ]));

test('keys: a long piecewise-linear easing after a large stop list', async (d) => {
  const k = kit<{ s: number }>({ s: sum() });
  const subjects = [{}];
  const points = new Array<number | readonly [number, number]>(150_000).fill(0.5);
  points[0] = [0, 0];
  points[1] = [0.5, 0.25];
  points[points.length - 2] = [0.5, 0.75];
  points[points.length - 1] = [1, 1];
  const stops: Keyframe<{ s: number }>[] = Array.from({ length: 10_000 }, (_, index) => ({
    at: index / 9999,
    delta: { s: index === 0 ? 0 : 1 },
    ...(index === 1 && { ease: { linear: points } }),
  }));
  const m = mix<object, { s: number }>(k, { engine: gpu({ device: d }), name: 'long-easing' });
  m.sync(0);
  m.cue({ patch: keys(9999, stops), subjects });
  const side = gpuOf(m);
  side.subjects(subjects, () => ({}));
  side.channel('s');
  await side.ready;
  m.sync(0.5);
  const channel = side.channel('s');
  if (channel === null) throw new Error('the long keys track is not on the GPU');
  const result = await readBack(d, channel.buffer, channel.offset, 4);
  close(result[0] as number, 0.5, 'sample within the prepared long easing');
});

test('GPU keys at an interior stop take its value before easing', async (device) => {
  const m = mix<object, { x: number }>(kit({ x: sum() }), { engine: gpu({ device }) });
  const subject = {};
  m.sync(0);
  m.cue({
    patch: keys(100, [
      { at: 0, delta: { x: 0 } },
      { at: 0.5, delta: { x: 10 }, ease: { linear: [0, 0.5] } },
      { at: 1, delta: { x: 20 } },
    ]),
  });
  const side = gpuOf(m);
  side.subjects([subject], () => ({}));
  side.channel('x');
  await side.ready;
  m.sync(50);
  const ch = side.channel('x');
  if (ch === null) throw new Error('expected the GPU key channel');
  const x = await readBack(device, ch.buffer, ch.offset, 4);
  close(x[0] as number, 10, 'interior key');
  side.close();
  m.close();
});

test('GPU keys take steps and doubled linear inputs at a paused voice phase', async (device) => {
  type Pose = { step: number; linear: number };
  const subject = {};
  const k = kit<Pose>({ step: sum(), linear: sum() });
  const g = mix<object, Pose>(k, { engine: gpu({ device }) });
  const c = mix<object, Pose>(k, { engine: mixer });
  const p = keys<object, Pose>(1000, [
    { at: 0.4, delta: { step: 0, linear: 0 } },
    { at: 0.6, delta: { step: 100 }, ease: { steps: 2 } },
    {
      at: 0.6,
      delta: { linear: 100 },
      ease: {
        linear: [
          [0, 0, 0.5],
          [1, 0.5, 1],
        ],
      },
    },
  ]);
  try {
    for (const m of [g, c]) {
      m.sync(0);
      m.cue({ patch: p });
    }
    const side = gpuOf(g);
    side.subjects([subject], () => ({}));
    side.channel('step');
    await side.ready;
    for (const now of [499, 500, 516]) {
      for (const m of [g, c]) {
        m.sync(now);
        if (now === 500) m.ramp(0, 0);
      }
      for (const channel of ['step', 'linear'] as const) {
        const out = side.channel(channel);
        if (out === null) throw new Error(`${channel} is on the CPU`);
        const values = await readBack(device, out.buffer, out.offset, 4);
        close(values[0] as number, c.probe(subject)[channel], `${channel} at ${now}`);
      }
    }
  } finally {
    g.close();
    c.close();
  }
});

test('GPU keys leave narrow or late continuous segments to the CPU', async (device) => {
  type Pose = { x: number };
  const subject = {};
  for (const [a, b, delay, now, value] of [
    [0.9, 0.9001, 0, 900.025, 25],
    [0, 1, 999, 999.001, 0.1],
  ] as const) {
    const k = kit<Pose>({ x: sum() });
    const m = mix<object, Pose>(k, { engine: gpu({ device }) });
    const p = keys<object, Pose>(
      1000,
      [
        { at: a, delta: { x: 0 } },
        { at: b, delta: { x: 100 } },
      ],
      { delayBy: () => delay },
    );
    try {
      m.sync(0);
      m.cue({ patch: p });
      const side = gpuOf(m);
      side.subjects([subject], () => ({}));
      m.sync(now);
      side.channel('x');
      await side.ready;
      if (side.channel('x') !== null) throw new Error('the steep segment was folded on the GPU');
      close(m.probe(subject).x, value, `CPU segment at ${now}`);
    } finally {
      m.close();
    }
  }
});

test('GPU keys stay below a jump when the eased fraction rounds up', async (device) => {
  const subject = {};
  const m = mix<object, { x: number }>(kit({ x: sum() }), { engine: gpu({ device }) });
  try {
    m.sync(0);
    m.cue({
      patch: keys(1024, [
        { at: 0.01, delta: { x: 0 } },
        { at: 0.14, delta: { x: 100 }, ease: { steps: 2 } },
      ]),
    });
    const side = gpuOf(m);
    side.subjects([subject], () => ({}));
    side.channel('x');
    await side.ready;
    // One f32 below the jump, where the packed segment's quotient is already 0.5.
    m.sync((Math.fround(0.075) - 2 ** -27) * 1024);
    const channel = side.channel('x');
    if (channel === null) throw new Error('expected the GPU step channel');
    const result = await readBack(device, channel.buffer, channel.offset, 4);
    close(result[0] as number, m.probe(subject).x, 'phase below the jump');
  } finally {
    m.close();
  }
});

test('keys: coincident terminal stops hold the last value', (d) =>
  agree(d, [
    {
      loop: false,
      freeze: 'after',
      stops: [
        { at: 0, delta: { s: 0, m: 1, a: 0 } },
        { at: 1, delta: { x: 1, p: [1, 0, 0] } },
        { at: 1, delta: { x: 2, p: [2, 0, 0] } },
      ],
    },
  ]));
