import { setLeast } from '../../src/gpu/anchors.js';
import { gpu, gpuOf } from '../../src/gpu/engine.js';
import type { GpuDevice } from '../../src/gpu/webgpu.js';
import { glide, kit, mix, mixer, spring, sum, tween, vec } from '../../src/index.js';
import { close, closeNear, readBack, test } from './harness.js';

interface C {
  id: number;
}
type P = { x: number; p: number[] };
type Name = keyof P;
const cellsOf = (n: number): C[] => Array.from({ length: n }, (_, id) => ({ id }));
const CELLS = cellsOf(65);

/** Anything a motion patch is: what the scripts below call on it. */
type Moving = {
  to?(subject: C, goal: number | number[], at?: number): void;
  push?(subject: C, v: number | number[], at?: number): void;
  read(subject: C, at?: number): { value: number | number[] } | undefined;
};
type Make = () => object;
/** Something done to a patch at a time, the same on the GPU's mix and the CPU's. */
type Act = { at: number; act: (patch: Moving, cells: readonly C[]) => void };

const make = (
  patch: object,
  engine: typeof mixer,
  cells: readonly C[],
  stagger?: (cell: C) => number,
) => {
  const k = kit<P>({ x: sum(), p: vec(2, sum()) });
  const m = mix<C, P>(k, { engine, name: 'motion' });
  m.sync(0);
  m.cue({
    patch: patch as never,
    subjects: cells as C[],
    ...(stagger === undefined ? {} : { stagger }),
  });
  return m;
};

/** Calls `f` on each of `cells` whose index `keep` takes. */
const each = (cells: readonly C[], keep: (i: number) => boolean, f: (s: C) => void) => {
  cells.forEach((s, i) => {
    if (keep(i)) f(s);
  });
};

const axesOf = (v: number | number[]) => (typeof v === 'number' ? [v] : v);

/**
 * Plays the same motion on the GPU and the CPU, doing `acts` on both at their times, and compares
 * every subject at `times`. `near` compares a branchy patch one f32 step either way in time.
 */
async function agree(
  device: GpuDevice,
  name: Name,
  build: Make,
  times: number[],
  opts: {
    acts?: Act[];
    cells?: readonly C[];
    near?: boolean;
    reorder?: number;
    stagger?: (cell: C) => number;
  } = {},
) {
  let cells = opts.cells ?? CELLS;
  const gp = build() as Moving;
  const cp = build() as Moving;
  const g = make(gp, gpu({ device }), cells, opts.stagger);
  const c = make(cp, mixer, cells, opts.stagger);
  const side = gpuOf(g);
  side.subjects(cells, () => ({}));
  side.channel(name);
  await side.ready;
  const acts = opts.acts ?? [];
  const all = [...new Set([...times, ...acts.map((a) => a.at)])].sort((a, b) => a - b);
  for (const t of all) {
    g.sync(t);
    c.sync(t);
    if (opts.reorder === t) {
      cells = [...cells].reverse();
      side.subjects(cells, () => ({}));
    }
    for (const a of acts) if (a.at === t) for (const p of [gp, cp]) a.act(p, cells);
    if (!times.includes(t)) continue;
    const ch = side.channel(name);
    if (ch === null) throw new Error(`${name} is not on the GPU at ${t}`);
    const got = await readBack(device, ch.buffer, ch.offset, cells.length * ch.axes * 4);
    cells.forEach((s, i) => {
      const want = axesOf(c.probe(s)[name] as number | number[]);
      want.forEach((w, a) => {
        const what = `${name}[${a}] t ${t} subject ${s.id}`;
        const at = got[i * ch.axes + a] as number;
        if (opts.near)
          closeNear(
            at,
            (tt) => axesOf((cp.read(s, tt) as { value: number | number[] }).value)[a] as number,
            t,
            what,
          );
        else close(at, w, what);
      });
    });
  }
}

const TIMES = [0, 90, 250, 600, 1400];
const SPRINGS = [
  ['under-damped', 180, 12],
  ['critically damped', 100, 20],
  ['over-damped', 100, 50],
  ['with no damping', 180, 0],
  ['with no stiffness', 0, 12],
  ['with neither', 0, 0],
] as const;

for (const [kind, stiffness, damping] of SPRINGS)
  test(`motion: a spring ${kind}`, (d) =>
    agree(
      d,
      'x',
      () =>
        spring<C, P>('x', {
          from: (c) => (c.id % 9) * 10,
          to: (c) => 50 + (c.id % 4) * 5,
          velocity: (c) => (c.id % 3) * 100 - 100,
          stiffness,
          damping,
        }),
      TIMES,
    ));

test('motion: a spring on vec(2), retargeted and pushed', (d) =>
  agree(
    d,
    'p',
    () =>
      spring<C, P, number[]>('p', {
        from: (c) => [c.id, -c.id],
        to: [40, 20],
        stiffness: 180,
        damping: 12,
      }),
    TIMES,
    {
      acts: [
        {
          at: 90,
          act: (p, cs) =>
            each(
              cs,
              (i) => i % 2 === 0,
              (s) => p.to?.(s, [10, s.id]),
            ),
        },
        {
          at: 250,
          act: (p, cs) =>
            each(
              cs,
              (i) => i % 3 === 0,
              (s) => p.push?.(s, [200, -50]),
            ),
        },
      ],
    },
  ));

test('motion: a tween easing in and out, retargeted', (d) =>
  agree(
    d,
    'x',
    () =>
      tween<C, P>('x', {
        from: (c) => c.id,
        to: (c) => 100 - c.id,
        ms: (c) => 300 + c.id * 10,
        ease: 'ease-in-out',
      }),
    TIMES,
    {
      acts: [
        {
          at: 250,
          act: (p, cs) =>
            each(
              cs,
              (i) => i % 2 === 1,
              (s) => p.to?.(s, 7),
            ),
        },
      ],
    },
  ));

test('motion: a tween in steps', (d) =>
  agree(
    d,
    'x',
    () => tween<C, P>('x', { from: (c) => c.id, to: 100, ms: 400, ease: { steps: 4 } }),
    [0, 100, 250, 300, 600],
    { near: true },
  ));

test('motion: a glide without bounds', (d) =>
  agree(
    d,
    'x',
    () =>
      glide<C, P>('x', {
        from: (c) => c.id,
        velocity: (c) => (c.id % 7) * 60 - 180,
      }),
    TIMES,
    {
      acts: [
        {
          at: 250,
          act: (p, cs) =>
            each(
              cs,
              (i) => i % 4 === 0,
              (s) => p.push?.(s, 300),
            ),
        },
      ],
    },
  ));

test('motion: a glide with bounds, released inside, crossing and past an edge', (d) =>
  agree(
    d,
    'x',
    () =>
      glide<C, P>('x', {
        from: (c) => [50, 50, 120, -30][c.id % 4] as number,
        velocity: (c) => [10 + c.id * 0.37, 400, -20, 10][c.id % 4] as number,
        bounds: [0, 100],
      }),
    TIMES,
    { near: true },
  ));

test('motion: a glide with bounds whose edges stop it, released inside, crossing and past an edge', (d) =>
  agree(
    d,
    'x',
    () =>
      glide<C, P>('x', {
        from: (c) => [50, 50, 120, -30][c.id % 4] as number,
        velocity: (c) => [10 + c.id * 0.37, 400, -20, 10][c.id % 4] as number,
        bounds: [0, 100],
        edge: 'stop',
      }),
    TIMES,
    { near: true },
  ));

test('motion: a glide let go past an edge with its rest a hair past it too', (d) =>
  agree(
    d,
    'x',
    () =>
      glide<C, P>('x', {
        from: 120,
        velocity: (c) => ([-20 + 1e-4, -20 + 1e-6, -20, -20 - 1e-6][c.id % 4] as number) / 0.325,
        bounds: [0, 100],
      }),
    [0, 40, 90, 250, 600],
  ));

test('motion: 1,000 subjects each retargeted at a time of its own', (d) =>
  agree(
    d,
    'x',
    () => spring<C, P>('x', { to: (c) => c.id % 10, stiffness: 180, damping: 12 }),
    [0, 300, 900, 1500, 2600],
    {
      cells: cellsOf(1000),
      acts: [
        {
          at: 0,
          act: (p, cs) =>
            each(
              cs,
              () => true,
              (s) => p.to?.(s, 60 + (s.id % 5), 10 + s.id * 2.3),
            ),
        },
      ],
    },
  ));

test('motion: a retarget in the frame being read, with no probe on the CPU', async (d) => {
  const build = () => spring<C, P>('x', { to: 30, from: 0, stiffness: 180, damping: 12 });
  const gp = build();
  const cp = build();
  const g = make(gp, gpu({ device: d }), CELLS);
  const c = make(cp, mixer, CELLS);
  const side = gpuOf(g);
  side.subjects(CELLS, () => ({}));
  side.channel('x');
  await side.ready;
  const check = async (when: string) => {
    const ch = side.channel('x');
    if (ch === null) throw new Error('x is not on the GPU');
    const got = await readBack(d, ch.buffer, ch.offset, CELLS.length * 4);
    CELLS.forEach((s, i) => {
      close(got[i] as number, c.probe(s).x, `${when} subject ${s.id}`);
    });
  };
  for (const m of [g, c]) m.sync(300);
  await check('before the retarget');
  for (const [p, s] of CELLS.flatMap((s) => [[gp, s] as const, [cp, s] as const]))
    if (s.id % 2 === 0) p.to(s, 80);
  await check('in the frame of the retarget');
  for (const m of [g, c]) m.sync(500);
  await check('a frame later');
});

test('motion: a list registered again in another order', (d) =>
  agree(d, 'x', () => spring<C, P>('x', { from: (c) => c.id, to: 0 }), [0, 90, 250, 600, 1400], {
    reorder: 250,
    acts: [
      {
        at: 600,
        act: (p, cs) =>
          each(
            cs,
            (i) => i < 5,
            (s) => p.to?.(s, 99),
          ),
      },
    ],
  }));

test('motion: a patch cued again on a second gpu mix, the first dropped without closing', async (d) => {
  const build = () => spring<C, P>('x', { from: (c) => c.id, to: 30, stiffness: 180, damping: 12 });
  const gp = build();
  const cp = build();
  const a = make(gp, gpu({ device: d }), CELLS);
  const ca = make(cp, mixer, CELLS);
  const sa = gpuOf(a);
  sa.subjects(CELLS, () => ({}));
  sa.channel('x');
  await sa.ready;
  for (const m of [a, ca]) m.sync(200);
  each(
    CELLS,
    (i) => i % 2 === 0,
    (s) => {
      gp.to(s, 80);
      cp.to(s, 80);
    },
  );
  const first = sa.channel('x');
  if (first === null) throw new Error('x is not on the first GPU mix');
  const seen = await readBack(d, first.buffer, first.offset, CELLS.length * 4);
  CELLS.forEach((s, i) => {
    close(seen[i] as number, ca.probe(s).x, `first mix, subject ${s.id}`);
  });
  const b = make(gp, gpu({ device: d }), CELLS);
  const cb = make(cp, mixer, CELLS);
  const sb = gpuOf(b);
  sb.subjects(CELLS, () => ({}));
  sb.channel('x');
  await sb.ready;
  for (const t of [0, 150, 400]) {
    b.sync(t);
    cb.sync(t);
    const ch = sb.channel('x');
    if (ch === null) throw new Error(`x is not on the second GPU mix at ${t}`);
    const got = await readBack(d, ch.buffer, ch.offset, CELLS.length * 4);
    CELLS.forEach((s, i) => {
      close(got[i] as number, cb.probe(s).x, `t ${t} subject ${s.id}`);
    });
  }
});

test('motion: a patch whose subjects move on more axes than its channel stays on the CPU', async (d) => {
  const p = spring<C, P, number[]>('p', { from: () => [0, 0, 0], to: [1, 2, 3] });
  const g = make(p, gpu({ device: d }), CELLS);
  const side = gpuOf(g);
  side.subjects(CELLS, () => ({}));
  side.channel('p');
  await side.ready;
  g.sync(100);
  if (side.channel('p') !== null) throw new Error('p went on the GPU');
});

test('motion: two live gpu mixes on one spring both show a set() made with no sync', async (d) => {
  const build = () => spring<C, P>('x', { from: (c) => c.id, to: 30, stiffness: 180, damping: 12 });
  const gp = build();
  const cp = build();
  const g1 = make(gp, gpu({ device: d }), CELLS);
  const g2 = make(gp, gpu({ device: d }), CELLS);
  const c = make(cp, mixer, CELLS);
  const sides = [gpuOf(g1), gpuOf(g2)];
  for (const side of sides) {
    side.subjects(CELLS, () => ({}));
    side.channel('x');
    await side.ready;
  }
  const read = async (k: number) => {
    const ch = (sides[k] as (typeof sides)[number]).channel('x');
    if (ch === null) throw new Error(`x is not on GPU mix ${k + 1}`);
    return readBack(d, ch.buffer, ch.offset, CELLS.length * 4);
  };
  const versusCpu = async (when: string) => {
    for (const k of [0, 1]) {
      const got = await read(k);
      CELLS.forEach((s, i) => {
        close(got[i] as number, c.probe(s).x, `mix ${k + 1} ${when}, subject ${s.id}`);
      });
    }
  };
  // Each order leaves the other mix's mirror holding the patch's watch when set() is called.
  for (const [t, order, goal] of [
    [200, [0, 1], 80],
    [400, [1, 0], -20],
  ] as const) {
    for (const m of [g1, g2, c]) m.sync(t);
    const before = [] as Float32Array[];
    for (const k of order) before[k] = await read(k);
    // The CPU twin meets its subjects now too, as the GPU reads just did.
    for (const s of CELLS) c.probe(s);
    each(
      CELLS,
      (i) => i % 2 === 0,
      (s) => {
        gp.set(s, goal);
        cp.set(s, goal);
      },
    );
    for (const k of [0, 1]) {
      const got = await read(k);
      CELLS.forEach((s, i) => {
        const want = i % 2 === 0 ? goal : ((before[k] as Float32Array)[i] as number);
        close(got[i] as number, want, `mix ${k + 1} at ${t} with no sync, subject ${s.id}`);
      });
    }
    for (const m of [g1, g2, c]) m.sync(t + 100);
    await versusCpu(`at ${t + 100}`);
  }
});

test('motion: a glide with its rest exactly on the edge and release outside', (d) =>
  agree(
    d,
    'x',
    () =>
      glide<C, P>('x', {
        from: (c) => (c.id % 2 === 0 ? -1 : 101),
        velocity: (c) => (c.id % 2 === 0 ? 1 : -1),
        ms: 1000,
        bounds: [0, 100],
        stiffness: 4,
        edge: 'stop',
      }),
    TIMES,
    { near: true },
  ));

test('motion: a spring whose near-critical roots coincide in f32 stays on the CPU', async (d) => {
  const build = () =>
    spring<C, P>('x', { from: 0, to: 5, stiffness: 1, damping: 2.0000000000000004, mass: 1 });
  const g = make(build(), gpu({ device: d }), CELLS);
  const c = make(build(), mixer, CELLS);
  const side = gpuOf(g);
  side.subjects(CELLS, () => ({}));
  side.channel('x');
  await side.ready;
  for (const t of TIMES) {
    g.sync(t);
    c.sync(t);
    if (side.channel('x') !== null) throw new Error('x went on the GPU');
    for (const s of CELLS) close(g.probe(s).x, c.probe(s).x, `t ${t} subject ${s.id}`);
  }
});
test('motion: a tween preserves a small value at release', (d) =>
  agree(
    d,
    'x',
    () => tween<C, P>('x', { from: 1, to: 1e8, ms: 1000, ease: 'linear' }),
    [0, 500, 1000],
  ));
test('motion: a tween preserves both endpoints even if their difference exceeds f32', (d) =>
  agree(
    d,
    'x',
    () => tween<C, P>('x', { from: 2e38, to: -2e38, ms: 1000, ease: 'linear' }),
    [0, 500, 1000],
  ));

test('a dozing spring releases a set on the GPU at the wake sync', async (device) => {
  const m = mix<C, { x: number }>(kit({ x: sum() }), { engine: gpu({ device }) });
  const c = { id: 0 };
  const p = spring<C, { x: number }>('x', { from: 0, to: 0 });
  const side = gpuOf(m);
  side.subjects([c], () => ({}));
  m.sync(0);
  m.cue({ patch: p, subjects: [c] });
  m.sync(16);
  m.probe(c);
  side.channel('x');
  await side.ready;
  if (side.channel('x') === null) throw new Error('expected the first GPU fold');
  m.sync(32);
  if (!m.inert) throw new Error('expected a sleeping spring');
  p.set(c, 9);
  const ch = side.channel('x');
  if (ch === null) throw new Error('expected a GPU preview');
  const values = await readBack(device, ch.buffer, ch.offset, 4);
  close(values[0] as number, m.probe(c).x, 'preview');
  close(values[0] as number, 0, 'held value');
  m.sync(48);
  const woke = side.channel('x');
  if (woke === null) throw new Error('expected a GPU fold after waking');
  const after = await readBack(device, woke.buffer, woke.offset, 4);
  close(after[0] as number, 9, 'waking set value');
  m.close();
});

test('motion: an underdamped spring preserves its small origin on release', (d) =>
  agree(
    d,
    'x',
    () => spring<C, P>('x', { from: 1, to: 1e8, stiffness: 100, damping: 2 }),
    [0, 500],
  ));

test('motion: distinct near-critical overdamped roots stay stable from release', (d) =>
  agree(
    d,
    'x',
    () =>
      spring<C, P>('x', {
        from: 0,
        to: 100,
        stiffness: 100,
        mass: 1,
        damping: 20.00000000000003,
      }),
    [0, 1, 10, 90],
  ));

// Roots -1 and -1.0087890625, so at 125 ms the roots' spread times t is just over 0.001, where
// (1 - exp(-z)) / z cancels most of its bits; the target puts the position near zero.
test('motion: an overdamped spring with close roots keeps its position near zero', (d) =>
  agree(
    d,
    'x',
    () =>
      spring<C, P>('x', {
        from: -11.025,
        to: -11.025,
        velocity: 100,
        stiffness: 1.0087890625,
        damping: 2.0087890625,
        mass: 1,
      }),
    [0, 100, 125, 150, 400, 1000, 3000],
  ));

for (const [bounded, from, velocity, ms, at] of [
  [false, 100_000, 0.12, 100, 25],
  [true, 10, 0.1, 200, 0],
] as const) {
  test(`motion: a ${bounded ? 'bounded' : 'large coordinate'} coast settles with release speed`, async (device) => {
    const g = make(
      glide<C, P>('x', {
        from,
        velocity,
        ms,
        settle: 0.1,
        ...(bounded ? { bounds: [0, 20] as const, stiffness: 4 } : {}),
      }),
      gpu({ device }),
      CELLS,
    );
    const side = gpuOf(g);
    side.subjects(CELLS, () => ({}));
    side.channel('x');
    await side.ready;
    g.sync(at);
    const ch = side.channel('x');
    if (ch === null) throw new Error('expected GPU glide');
    const got = await readBack(device, ch.buffer, ch.offset, 4);
    const goal = Math.fround(from + (velocity * ms) / 1000);
    if (got[0] !== goal) throw new Error(`coast gave ${got[0]}, expected packed goal ${goal}`);
    side.close();
    g.close();
  });
}

for (const [what, times, build] of [
  [
    'a bounded glide of long friction',
    [1, 2, 100],
    () =>
      glide<C, P>('x', { from: 0, velocity: 1000, ms: 60000, bounds: [-1000, 1000], edge: 'stop' }),
  ],
  [
    'a glide in the first fraction of a millisecond',
    [0.10001, 0.5, 2],
    () => glide<C, P>('x', { from: 0, velocity: 1000, ms: 1000 }),
  ],
  [
    'a critically damped spring to a far goal',
    [1, 2, 100],
    () => spring<C, P>('x', { from: 0, to: 10000, stiffness: 100, damping: 20 }),
  ],
] as const)
  test(`motion: ${what} keeps its early travel`, (device) => agree(device, 'x', build, [...times]));

const bounded = (from: number[], hi: number[], velocity: number[], edge: 'stop' | 'spring') => () =>
  glide<C, P, number[]>('p', {
    from,
    velocity,
    bounds: [[0, 0], hi],
    ms: 1000,
    edge,
    settle: 0.1,
  });
for (const [what, from, hi, velocity] of [
  ['almost at its edge', [99999.997, 50], [100000, 100], [200, 0.05]],
  // The edge is a hair short of where the coast would rest.
  ['with its rest just past its edge', [0, 50], [100000, 100], [100000.004, 0.05]],
] as const)
  for (const edge of ['stop', 'spring'] as const)
    test(`motion: a glide ${what}, to ${edge}, leaves the other axis its own release`, (device) =>
      agree(
        device,
        'p',
        bounded([...from], [...hi], [...velocity], edge),
        [0, 1, 10, 900, 11000, 13000, 30000],
        {
          acts: [
            {
              at: 900,
              act: (p, cs) =>
                each(
                  cs,
                  (i) => i % 2 === 0,
                  (s) => p.push?.(s, [50, 0.02]),
                ),
            },
          ],
        },
      ));

for (const [what, build] of [
  // Its speed and distance are 0.30000000000000004, and one f32 with the settle.
  [
    'by less than an f32 tells',
    () => glide<C, P>('x', { from: 0, velocity: 0.1 + 0.2, ms: 1000, settle: 0.3 }),
  ],
  [
    'in speed alone by less than an f32 tells',
    () => glide<C, P>('x', { from: 0, velocity: 0.1 + 0.2, ms: 200, settle: 0.3 }),
  ],
  [
    'at a coordinate whose f32s are further apart',
    () =>
      spring<C, P>('x', { from: 100000.003, to: 100000.1, stiffness: 1, damping: 2, settle: 0.09 }),
  ],
] as const)
  test(`motion: released past settle ${what}, it starts from its origin`, async (device) => {
    const g = make(build(), gpu({ device }), CELLS);
    const c = make(build(), mixer, CELLS);
    const side = gpuOf(g);
    side.subjects(CELLS, () => ({}));
    side.channel('x');
    await side.ready;
    const ch = side.channel('x');
    if (ch === null) throw new Error('x is not on the GPU');
    const [got] = await readBack(device, ch.buffer, ch.offset, 4);
    const want = Math.fround(c.probe(CELLS[0] as C).x);
    if (got !== want) throw new Error(`GPU ${got}, CPU ${want}`);
    g.close();
  });

test('motion: a long linear tween keeps early progress', (device) =>
  agree(
    device,
    'x',
    () => tween<C, P>('x', { from: 0, to: 1048576, ms: 10000, ease: 'linear' }),
    [0, 0.1, 1, 5000, 10000],
  ));

test('motion: an immediate hard stop can settle the other axis at release', (device) =>
  agree(
    device,
    'p',
    () =>
      glide<C, P, number[]>('p', {
        from: [100, 50],
        velocity: [200, 0.05],
        bounds: [
          [0, 0],
          [100, 100],
        ],
        ms: 1000,
        edge: 'stop',
        settle: 0.1,
      }),
    [0, 1, 10],
  ));

for (const bounds of [undefined, [99990, 100010] as const]) {
  test(`motion: nearly equal packed coast endpoints with ${bounds === undefined ? 'no bounds' : 'bounds'}`, async (device) => {
    const from = 100000.004;
    const g = make(
      glide<C, P>('x', {
        from,
        velocity: 0.02,
        ms: 200,
        settle: 0,
        ...(bounds === undefined ? {} : { bounds }),
      }),
      gpu({ device }),
      CELLS,
    );
    const side = gpuOf(g);
    side.subjects(CELLS, () => ({}));
    side.channel('x');
    await side.ready;
    for (const at of [0, 1, 10, 100, 1000]) {
      g.sync(at);
      const ch = side.channel('x');
      if (ch === null) throw new Error('expected GPU glide');
      const [got] = await readBack(device, ch.buffer, ch.offset, 4);
      if (got !== Math.fround(from))
        throw new Error(`coast at ${at} moved from the packed origin to ${got}`);
    }
    g.close();
  });
}

for (const [settleBy, name] of [
  ['length', 'p'],
  ['axis', 'x'],
] as const)
  for (const damping of [0, 2])
    test(`motion: a ${settleBy} settle follows a spring without nudging its release (damping ${damping})`, (device) =>
      agree(
        device,
        name,
        () => {
          const value = (cell: C) => (cell.id % 2 === 0 ? 1.00000003 : 0.99999997);
          const law = { stiffness: 1, damping, settle: 1, settleBy };
          return name === 'p'
            ? spring<C, P, number[]>('p', { ...law, from: (cell) => [value(cell), 0], to: [0, 0] })
            : spring<C, P>('x', { ...law, from: value, to: 0 });
        },
        [0, 0.1, 0.3, 10],
      ));

test('motion: a drift retains its length speed margin for the whole run', (device) =>
  agree(
    device,
    'p',
    () =>
      spring<C, P, number[]>('p', {
        from: [0, 0],
        to: [0, 0],
        stiffness: 0,
        damping: 0,
        velocity: (cell) => [3, cell.id % 2 === 0 ? 4.00000001 : 3.99999999],
        settle: 5,
        settleBy: 'length',
      }),
    [0, 0.1, 500, 1500],
  ));

test('motion: a bounded coast carries the release length margin through settling', (device) =>
  agree(
    device,
    'p',
    () =>
      glide<C, P, number[]>('p', {
        from: [0, 0],
        velocity: (cell) => [1.00000003 - (cell.id % 2) * 0.00000006, 0],
        bounds: [
          [-2, -2],
          [2, 2],
        ],
        ms: 1000,
        settle: 1,
        settleBy: 'length',
      }),
    [0, 0.00001, 0.0001, 10],
  ));

test('motion: a fractional release clock preserves a tween step', (device) =>
  agree(
    device,
    'x',
    () => tween<C, P>('x', { from: 0, to: 0, ms: 100.5, ease: { steps: 5 } }),
    [0, 16000, 16020.0999, 16020.1, 16020.1001, 16020.1005],
    {
      acts: [
        {
          at: 16000,
          act: (patch, cells) =>
            each(
              cells,
              () => true,
              (c) => patch.to?.(c, 100, 16000),
            ),
        },
      ],
    },
  ));

// Some of these edges over 22, times 22, round below the step in f32, and a time just before one rounds onto it.
test('motion: a tween in steps turns exactly on each edge', (device) =>
  agree(
    device,
    'x',
    () => tween<C, P>('x', { from: 0, to: 100, ms: 22, ease: { steps: 22 } }),
    Array.from({ length: 21 }, (_, i) => [i + 1 - 1e-7, i + 1]).flat(),
  ));

for (const [what, linear] of [
  ['starts', [[0.25, 0.5], [0.5, 0.5], 1]],
  ['ends', [0, [0.5, 0.5], [0.75, 0.5]]],
] as const)
  test(`motion: a linear easing that ${what} on a jump holds the jump's near side beyond it`, (device) =>
    agree(device, 'x', () => tween<C, P>('x', { from: 0, to: 100, ms: 100, ease: { linear } }), [
      0,
      25,
      50 - 1e-7,
      50,
      50 + 1e-7,
      75,
      100,
    ]));

test('motion: a hard stop after the frame keeps the other axis coasting', (device) =>
  agree(
    device,
    'p',
    () =>
      glide<C, P, number[]>('p', {
        from: [0, 50],
        velocity: [100, 0.05],
        bounds: [
          [0, 0],
          [9.516258467855266, 100],
        ],
        ms: 1000,
        edge: 'stop',
        settle: 0.1,
      }),
    [0, 100, 100.00001],
  ));

test('motion: a staggered linear jump keeps its edge as rows move between anchors', async (device) => {
  const was = setLeast(1);
  try {
    const start = 16383;
    const ms = (5 * 1000) / 60;
    const edge = start + ms * 0.2;
    await agree(
      device,
      'x',
      () =>
        tween<C, P>('x', {
          from: 0,
          to: 0,
          ms,
          ease: { linear: [0, [0, 0.2], [1, 0.2], 1] },
        }),
      [0, start, edge - 1e-4, edge, edge + 1e-4, edge + 7.5 - 1e-4, edge + 7.5, edge + 7.5 + 1e-4],
      {
        stagger: (cell) => (cell.id % 2) * 7.5,
        acts: [
          {
            at: start,
            act: (patch, cells) =>
              each(
                cells,
                () => true,
                (cell) => patch.to?.(cell, 100, start),
              ),
          },
        ],
      },
    );
  } finally {
    setLeast(was);
  }
});

test('motion: tween ramps interpolate with the release and duration residuals', (device) =>
  agree(
    device,
    'x',
    () =>
      tween<C, P>('x', {
        from: 0,
        to: 0,
        ms: 1000.00001,
        ease: {
          linear: [
            [0, 0],
            [0, 0.5],
            [1, 0.5005],
            [1, 1],
          ],
        },
      }),
    [500.000075],
    {
      acts: [{ at: 0.00005, act: (patch, cells) => patch.to?.(cells[0] as C, 1000, 0.00005) }],
      cells: cellsOf(1),
    },
  ));

test('motion: a steep Bézier keeps the fraction residual near a zero crossing', (device) =>
  agree(
    device,
    'x',
    () =>
      tween<C, P>('x', {
        from: -64,
        to: 64,
        ms: 1000,
        ease: { bezier: [0.96875, 0, 0.03125, 1] },
      }),
    [500.000024],
    { cells: cellsOf(1) },
  ));
