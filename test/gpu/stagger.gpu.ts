import { gpu, gpuOf } from '../../src/gpu/engine.js';
import { shaderPatch } from '../../src/gpu/shader-patch.js';
import { type Easing, type Kit, keys, kit, mix, sum } from '../../src/index.js';
import {
  agree,
  type C,
  CELLS,
  fieldsOf,
  type Kind,
  make,
  N,
  NEGATIVE,
  rank,
  type Script,
  STAGGER,
} from './agree.js';
import { close, readBack, test } from './harness.js';
import { KINDS, MOTIONS, STACKED } from './kinds.js';

const TIMES = [1, 250, 999, 1000, 1700, 4100];

const fadeTwice = (ease?: Easing): Script => ({
  cues: [{ stagger: STAGGER, fade: { in: 400, out: 300, ...(ease ? { ease } : {}) } }],
  acts: [
    { at: 999, act: (h) => h[0]?.fade() },
    { at: 1150, act: (h) => h[0]?.rise() },
  ],
  // Turned back, its fade in stalls (spec conflict 2), which keeps it on the CPU.
  cpuFrom: 1150,
  times: [1, 250, 600, 999, 1100, 1149, 1150, 1700],
});

const CASES: [string, Script][] = [
  ['a looping staggered voice', { cues: [{ stagger: STAGGER }], times: [...TIMES, 1e6] }],
  [
    'a staggered voice cued backward',
    {
      cues: [
        { stagger: NEGATIVE, rate: -1, weight: 0.6 },
        { stagger: STAGGER, rate: -1, loop: 2 },
      ],
      times: [...TIMES, 1e6],
    },
  ],
  ['a staggered voice fading in, then out, then in again', fadeTwice()],
  [
    'a staggered voice fading in, then out, then in again, easing in and out',
    fadeTwice('ease-in-out'),
  ],
  [
    'a staggered voice fading out only, then risen again',
    {
      // With no fade in nothing stalls, so it stays on the GPU through the rise.
      cues: [{ stagger: STAGGER, fade: { out: 300 } }],
      acts: [
        { at: 999, act: (h) => h[0]?.fade() },
        { at: 1150, act: (h) => h[0]?.rise() },
      ],
      times: [1, 250, 999, 1100, 1149, 1150, 1300, 1700],
    },
  ],
  [
    'staggered role members whose leader moves from subject to subject',
    {
      cues: [
        // At weight 0 and fading in, it still leads where it shows.
        { stagger: (c) => rank(c) * 3, role: 'r', weight: 0, fade: { in: 400 } },
        { stagger: STAGGER, role: 'r', weight: 0.7, fade: { in: 400 } },
        { weight: 0.4 },
        { stagger: (c) => (N - 1 - rank(c)) * 7, role: 'r', weight: 0.8 },
        // Masked out of the odd subjects.
        { stagger: (c) => rank(c) * 5, reach: (i) => i % 2 === 0, role: 'r', weight: 0.5 },
      ],
      times: [1, 250, 600, 999, 1000, 1700, 2600, 4100],
    },
  ],
  [
    'a rate change and a ramp while subjects are inside their delays',
    {
      cues: [{ stagger: STAGGER, loop: 3, fade: { in: 400 } }],
      acts: [
        {
          at: 300,
          act: (h) => {
            if (h[0]) h[0].rate = 0.5;
          },
        },
        { at: 700, act: (h) => h[0]?.ramp(2, 400) },
      ],
      times: [1, 250, 300, 500, 700, 900, 1100, 1700, 2600, 4100],
    },
  ],
  [
    "a seek on the voice's handle back into the delays",
    {
      cues: [{ stagger: STAGGER, fade: { in: 400 } }],
      acts: [{ at: 1500, act: (h) => h[0]?.seek(300) }],
      times: [1, 999, 1500, 1600, 2000, 2600, 4100],
    },
  ],
  [
    'subjects sharing delays, some masked out, through a rate change and a seek back',
    {
      cues: [
        { stagger: (c) => (rank(c) % 5) * 90, fade: { in: 400 } },
        { stagger: (c) => (rank(c) % 3) * 200, reach: (i) => i % 3 !== 1, weight: 0.5 },
      ],
      acts: [
        {
          at: 150,
          act: (h) => {
            if (h[0]) h[0].rate = 0.5;
          },
        },
        { at: 1500, act: (h) => h[0]?.seek(100) },
      ],
      times: [1, 100, 150, 250, 400, 700, 999, 1500, 1600, 2000, 4100],
    },
  ],
  [
    'an unstarted voice holding its first frame, sought ahead on its handle',
    {
      cues: [{ stagger: STAGGER, freeze: 'before', start: 2000, seek: 400 }],
      acts: [{ at: 100, act: (h) => h[0]?.seek(500) }],
      times: [1, 100, 300, 1999, 2000, 2300, 4100],
    },
  ],
  [
    'a mix-level seek back to before a rate change, then a new rate, inside the delays',
    {
      cues: [{ stagger: STAGGER, fade: { in: 400 } }],
      history: true,
      acts: [
        {
          at: 300,
          act: (h) => {
            if (h[0]) h[0].rate = 0.5;
          },
        },
        {
          at: 1000,
          // The new rate cuts the tape, so subjects the change at 300 passed start again here.
          act: (h, _p, m) => {
            m.seek(200);
            if (h[0]) h[0].rate = 2;
          },
        },
      ],
      times: [...new Set([300, 1000, ...Array.from({ length: 150 }, (_, k) => 16 * (k + 1))])],
    },
  ],
  [
    'subjects() called again in another order mid-play',
    {
      cues: [
        { stagger: STAGGER, fade: { in: 400 } },
        { stagger: NEGATIVE, reach: (i) => i % 3 !== 0, weight: 0.5, rate: -1 },
      ],
      reorder: 999,
      times: TIMES,
    },
  ],
  [
    'a staggered loop turned back past its start',
    {
      cues: [{ stagger: STAGGER }],
      acts: [
        {
          at: 1500,
          act: (h) => {
            if (h[0]) h[0].rate = -1;
          },
        },
      ],
      times: [1, 999, 1500, 2000, 2900, 3001, 4100],
    },
  ],
];

/** Named only: one asked as met with an end stays on the CPU (spec conflict 1). */
const PAST: [string, Script][] = [
  [
    "a staggered finite loop played past its last subject's end",
    {
      cues: [{ stagger: STAGGER, loop: 2 }],
      times: [1, 999, 2000, 2500, 3500, 3791.5, 3792.5, 5000],
    },
  ],
  [
    "a staggered finite loop played past its last subject's end, frozen after",
    {
      cues: [{ stagger: STAGGER, loop: 2, freeze: 'after' }],
      times: [1, 999, 2000, 2500, 3500, 3791.5, 3792.5, 5000],
    },
  ],
];

/** Asked as met and not beginless, a negative delay keeps it on the CPU (F3). */
const NEGATIVE_CASE: Script = { cues: [{ stagger: NEGATIVE, loop: 2 }], times: [...TIMES, 3000] };

for (const kind of KINDS) {
  for (const [name, script] of CASES) {
    test(`stagger (${kind.name}, named): ${name}`, (d) => agree(d, kind, script, true));
    test(`stagger (${kind.name}, asked as met): ${name}`, (d) => agree(d, kind, script, false));
  }
  for (const [name, script] of PAST)
    test(`stagger (${kind.name}, named): ${name}`, (d) => agree(d, kind, script, true));
  test(`stagger (${kind.name}, named): a staggered voice with negative delays`, (d) =>
    agree(d, kind, NEGATIVE_CASE, true));
  test(`stagger (${kind.name}, asked as met): a staggered voice with negative delays stays on the CPU`, (d) =>
    agree(d, kind, { ...NEGATIVE_CASE, cpuFrom: 0 }, false));
}
const roles = CASES.find(([n]) => n.startsWith('staggered role members')) as [string, Script];
test(`stagger (${STACKED.name}, named): ${roles[0]}`, (d) => agree(d, STACKED, roles[1], true));
test(`stagger (${STACKED.name}, asked as met): ${roles[0]}`, (d) =>
  agree(d, STACKED, roles[1], false));

/** A shader with different values at the start and end of each pass, including the first. */
const clockKind: Kind = {
  ...(KINDS[0] as Kind),
  name: 'phase and pass shader',
  period: 100,
  patch: () =>
    shaderPatch<C, { v: number }>(100, {
      wgsl: 'out.v = 1.0 + phase + 2.0 * f32(pass_index);',
      at: (phase, _subject, setting) => ({ v: 1 + phase + 2 * setting.pass }),
      writes: ['v'],
    }),
};

test('an indefinite staggered shader still has phase and pass zero', (device) =>
  agree(
    device,
    {
      ...clockKind,
      period: 0,
      patch: () =>
        shaderPatch<C, { v: number }>(Infinity, {
          wgsl: 'out.v = 1.0 + phase + 2.0 * f32(pass_index);',
          at: (phase, _subject, setting) => ({ v: 1 + phase + 2 * setting.pass }),
          writes: ['v'],
        }),
    },
    {
      cues: [{ stagger: (c) => c.id }],
      times: [50, 100, 300],
    },
    true,
  ));

test('a stagger at five hours keeps its first millisecond and local phase', async (device) => {
  const { m } = make(
    clockKind,
    [{ stagger: (c) => 18_000_001 + (c.id % 2) }],
    true,
    gpu({ device }),
  );
  const side = gpuOf(m);
  side.subjects(CELLS, fieldsOf);
  side.channel('v');
  await side.ready;
  for (const [now, expected] of [
    [18_000_000, [0, 0]],
    [18_000_001, [1, 0]],
    [18_000_002, [1.01, 1]],
    [18_000_003, [1.02, 1.01]],
  ] as const) {
    m.sync(now);
    const ch = side.channel('v');
    if (ch === null) throw new Error('expected a GPU shader');
    const read = await readBack(device, ch.buffer, ch.offset, N * 4);
    for (let i = 0; i < N; i++)
      close(read[i] as number, expected[i % 2] as number, `frame ${now} row ${i}`);
  }
  m.close();
});

test('a stagger at five hours keeps local motion time', (device) =>
  agree(
    device,
    MOTIONS[0] as Kind,
    {
      cues: [{ stagger: (c) => 18_000_001 + c.id }],
      times: [18_000_000, 18_000_001, 18_000_070, 18_000_400],
    },
    true,
  ));

test('a fractional-duration stagger starts on the first key at its exact seam', async (device) => {
  const duration = 1000 / 60;
  const list = [0, 1];
  const m = mix<number, { v: number }>(kit({ v: sum() }), { engine: gpu({ device }) });
  m.sync(0);
  m.cue({
    patch: keys(duration, [
      { at: 0, delta: { v: 10 } },
      { at: 1, delta: { v: 20 } },
    ]),
    subjects: list,
    stagger: (i) => i * 5 * duration,
    loop: true,
  });
  const side = gpuOf(m);
  side.subjects(list, () => ({}));
  side.channel('v');
  await side.ready;
  m.sync(5 * duration);
  const out = side.channel('v');
  if (out === null) throw new Error('expected GPU stagger');
  const values = await readBack(device, out.buffer, out.offset, 8);
  close(values[1] as number, 10, 'delayed subject exact start');
  side.close();
  m.close();
});

test('a fractional stagger preserves the pass around the seam', async (device) => {
  type Cell = { delay: number };
  type Pose = { v: number };
  const cells = [{ delay: 0 }, { delay: 1500.3 }];
  const patch = shaderPatch<Cell, Pose>(1000, {
    wgsl: 'out.v = f32(pass_index);',
    at: (_phase, _cell, s) => ({ v: s.pass }),
    writes: ['v'],
  });
  const make = (engine?: ReturnType<typeof gpu>) => {
    const m = mix<Cell, Pose>(kit({ v: sum() }), { engine });
    m.sync(0);
    m.cue({ patch, subjects: cells, stagger: (c) => c.delay, loop: true });
    return m;
  };
  const g = make(gpu({ device }));
  const cpu = make();
  const side = gpuOf(g);
  side.subjects(cells, () => ({}));
  side.channel('v');
  await side.ready;
  for (const t of [2500.29, 2500.29999, 2500.3, 2500.30001, 2500.31]) {
    g.sync(t);
    cpu.sync(t);
    const ch = side.channel('v');
    if (ch === null) throw new Error('expected staggered channel on the GPU');
    const values = await readBack(device, ch.buffer, ch.offset, 8);
    for (const [i, c] of cells.entries())
      close(values[i] as number, cpu.probe(c).v, `pass at ${t} row ${i}`);
  }
  g.close();
  cpu.close();
});

test('subjects exactly on a fractional start, seam or end read it as the CPU does', async (device) => {
  type Cell = { k: number; delay: number };
  type Pose = { v: number };
  for (const duration of [1000 / 60, 1000 / 3, 0.1, 700.7])
    for (const [passes, now] of [
      [Number.POSITIVE_INFINITY, 40 * duration],
      [Number.POSITIVE_INFINITY, 3_600_000.1],
      [3, 7 * duration],
    ] as const) {
      // Each is k passes in at now; k 0 starts there, and 3 ends a finite one. A delay whose f64
      // rounding leaves its clock beside the edge is no exact hit.
      const cells = Array.from({ length: 8 }, (_, k) => ({ k, delay: now - k * duration })).filter(
        (c) => c.delay >= 0 && now - c.delay === c.k * duration,
      );
      if (cells.length < 2) throw new Error(`no exact seam for ${duration} ms at ${now}`);
      const patch = shaderPatch<Cell, Pose>(duration, {
        wgsl: 'out.v = 1.0 + phase + 2.0 * f32(pass_index);',
        at: (phase, _cell, s) => ({ v: 1 + phase + 2 * s.pass }),
        writes: ['v'],
      });
      const make = (engine?: ReturnType<typeof gpu>) => {
        const m = mix<Cell, Pose>(kit({ v: sum() }), { engine });
        m.sync(0);
        const loop = passes === Number.POSITIVE_INFINITY ? true : passes;
        m.cue({ patch, subjects: cells, stagger: (c) => c.delay, loop });
        return m;
      };
      const g = make(gpu({ device }));
      const cpu = make();
      const side = gpuOf(g);
      side.subjects(cells, () => ({}));
      side.channel('v');
      await side.ready;
      g.sync(now);
      cpu.sync(now);
      const ch = side.channel('v');
      if (ch === null) throw new Error('expected staggered channel on the GPU');
      const values = await readBack(device, ch.buffer, ch.offset, cells.length * 4);
      for (const [i, c] of cells.entries())
        close(
          values[i] as number,
          cpu.probe(c).v,
          `${duration} ms, ${passes} passes, at ${now} row ${i}`,
        );
      g.close();
      cpu.close();
    }
});

const LAG: Kind = {
  name: 'a shader of its lag',
  kit: () => kit<{ v: number }>({ v: sum() }) as unknown as Kit<never>,
  channel: 'v',
  period: 0,
  loops: true,
  patch: () =>
    shaderPatch<C, { v: number }>(1000, {
      wgsl: 'out.v = lag;',
      at: (_phase, _c, _setting, _p, lag) => ({ v: lag }),
      writes: ['v'],
    }),
};

test('stagger: a shader receives exactly representable lag past 2^24', async (device) => {
  const list = [2 ** 24 + 1, 2 ** 24 + 2];
  const m = mix<number, { v: number }>(kit({ v: sum() }), { engine: gpu({ device }) });
  m.sync(0);
  m.cue({
    patch: shaderPatch<number, { v: number }>(1, {
      wgsl: 'out.v = lag;',
      at: (_phase, _subject, _setting, _params, lag) => ({ v: lag }),
      writes: ['v'],
    }),
    subjects: list,
    stagger: (delay) => delay,
    loop: true,
  });
  const side = gpuOf(m);
  side.subjects(list, () => ({}));
  side.channel('v');
  await side.ready;
  m.sync(2 ** 24 + 20);
  const ch = side.channel('v');
  if (ch === null) throw new Error('expected staggered channel on the GPU');
  const values = await readBack(device, ch.buffer, ch.offset, 8);
  if (values[1] !== list[1]) throw new Error(`GPU lag ${values[1]}, expected ${list[1]}`);
  m.close();
});

test('stagger: a short loop close to the relative-pass limit agrees with the CPU', async (device) => {
  const list = [0, 2 ** 21 - 1];
  const patch = shaderPatch<number, { v: number }>(0.5, {
    wgsl: 'out.v = f32(pass_index) + phase;',
    at: (phase, _subject, setting) => ({ v: setting.pass + phase }),
    writes: ['v'],
  });
  const make = (engine?: ReturnType<typeof gpu>) => {
    const m = mix<number, { v: number }>(kit({ v: sum() }), { engine });
    m.sync(0);
    m.cue({ patch, subjects: list, stagger: (delay) => delay, loop: true });
    return m;
  };
  const m = make(gpu({ device }));
  const cpu = make();
  const side = gpuOf(m);
  side.subjects(list, () => ({}));
  side.channel('v');
  await side.ready;
  const at = 2 ** 21 - 1 + 0.625;
  m.sync(at);
  cpu.sync(at);
  const ch = side.channel('v');
  if (ch === null) throw new Error('expected staggered channel on the GPU');
  const values = await readBack(device, ch.buffer, ch.offset, 8);
  close(values[1] as number, cpu.probe(list[1] as number).v, 'late subject pass and phase');
  m.close();
  cpu.close();
});

const LAGS: [string, Script][] = [
  [
    'held before its start',
    {
      cues: [{ stagger: STAGGER, freeze: 'before', start: 500, loop: 1 }],
      times: [1, 100, 499, 1200],
    },
  ],
  [
    'held after its end, and sought back',
    {
      cues: [{ stagger: STAGGER, freeze: 'after', loop: 1 }],
      acts: [{ at: 5000, act: (h) => h[0]?.seek(900) }],
      times: [1, 900, 1700, 4100, 4200, 5000, 5100],
    },
  ],
  [
    'by more than 2^20 ms',
    {
      cues: [{ stagger: (c) => 2 ** 20 + rank(c) * 7, freeze: 'before', loop: 1 }],
      times: [100, 2 ** 20 + 900],
    },
  ],
];
for (const [what, script] of LAGS)
  test(`stagger: a shader reads its lag, ${what}`, (d) => agree(d, LAG, script, true));
