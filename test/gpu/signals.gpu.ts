import { gpu, gpuOf } from '../../src/gpu/engine.js';
import { shaderPatch } from '../../src/gpu/shader-patch.js';
import { kit, level, mix, patch, slew, sum } from '../../src/index.js';
import { agree, type C, N, type Script, STAGGER } from './agree.js';
import { close, readBack, test } from './harness.js';
import { KINDS, MOTIONS, moving, STACKED } from './kinds.js';

const TIMES = [1, 250, 450, 999, 1300, 2100, 4100];

/** A case's name, whether it staggers (so it also runs asked as met), and its script. */
type Case = [string, boolean, () => Script];

const sine = (c: C, s: { elapsed: number }) => 0.5 + 0.5 * Math.sin(c.id + s.elapsed / 300);
const gap = (_c: C, s: { dt: number }) => Math.min(1, s.dt / 4000);

const CASES: Case[] = [
  [
    'a level set between syncs',
    false,
    () => {
      const LEVEL = level<C>(1);
      return {
        cues: [{ weight: LEVEL }],
        // A voice's own signal is read at every probe, so both show 0.25 before the next sync.
        acts: [{ at: 999, after: true, act: () => LEVEL.set(0.25) }],
        times: TIMES,
      };
    },
  ],
  [
    'a signal reading the subject and its time',
    false,
    () => ({ cues: [{ weight: sine }], times: TIMES }),
  ],
  [
    'staggered and fading in, read per subject',
    true,
    () => ({
      cues: [{ stagger: STAGGER, fade: { in: 300 }, weight: (c: C) => (c.id % 5) / 4 }],
      times: TIMES,
    }),
  ],
  [
    'reads out of range',
    false,
    () => ({
      cues: [
        {
          weight: (c: C) =>
            [Number.NaN, Number.POSITIVE_INFINITY, Number.NEGATIVE_INFINITY, -0.5, 1.7, 0.3][
              c.id % 6
            ] as number,
        },
        { weight: 0.4, fade: { in: 200 } },
      ],
      times: TIMES,
    }),
  ],
  [
    'read per subject, reordered',
    false,
    () => ({ cues: [{ weight: sine }], reorder: 999, times: TIMES }),
  ],
  [
    'read per subject under an owner weighted by a level',
    false,
    () => {
      const LEVEL = level<C>(1);
      return {
        owners: [{ weight: LEVEL, start: 100 }],
        cues: [{ owner: 0, weight: (c: C) => (c.id % 3) / 2 }],
        // A reporting owner input reaches its children before the next sync on either engine.
        acts: [{ at: 999, after: true, act: () => LEVEL.set(0.5) }],
        times: TIMES,
      };
    },
  ],
  [
    'a signal reading dt per subject, across a handle seek, a touch and a reorder',
    true,
    () => ({
      cues: [{ stagger: STAGGER, weight: gap }],
      acts: [
        { at: 450, act: (h) => h[0]?.seek(100) },
        { at: 999, act: (_h, _p, m) => m.touch() },
      ],
      reorder: 1300,
      times: TIMES,
    }),
  ],
  [
    'a signal reading dt per subject, across mix seeks back',
    false,
    () => ({
      cues: [{ weight: gap }],
      history: true,
      acts: [
        { at: 999, act: (_h, _p, m) => m.seek(300) },
        { at: 2100, act: (_h, _p, m) => m.seek(1200) },
      ],
      times: TIMES,
    }),
  ],
  [
    'a slew stays on the CPU',
    false,
    () => ({
      cues: [{ weight: slew((c: C) => c.id / N, { riseMs: 200 }) }],
      cpuFrom: 0,
      times: TIMES,
    }),
  ],
];

for (const kind of [...KINDS, ...MOTIONS])
  for (const [name, staggers, script] of CASES) {
    test(`signals (${kind.name}, named): ${name}`, (d) => agree(d, kind, script(), true));
    if (staggers)
      test(`signals (${kind.name}, asked as met): ${name}`, (d) => agree(d, kind, script(), false));
  }

test(`signals (${STACKED.name}, named): a role member read per subject`, (d) =>
  agree(
    d,
    STACKED,
    {
      cues: [
        { role: 'r', weight: (c: C) => (c.id % 4) / 3 },
        { role: 'r', start: 200 },
      ],
      times: TIMES,
    },
    true,
  ));

for (const kind of MOTIONS)
  test(`signals (${kind.name}, named): retargets where a subject reads 0`, (d) =>
    agree(
      d,
      kind,
      {
        cues: [{ weight: (c: C) => c.id % 2 }],
        acts: [{ at: 250, act: moving(kind, [0], () => true) }],
        times: TIMES,
      },
      true,
    ));

test('a tiny GPU weight signal survives scaling by its voice', async (device) => {
  const cells = [0, 1];
  const m = mix<number, { v: number }>(kit({ v: sum() }), { engine: gpu({ device }) });
  const patch = shaderPatch<number, { v: number }>(1000, {
    wgsl: 'out.v = 1e8;',
    at: () => ({ v: 1e8 }),
    writes: ['v'],
  });
  const a = m.cue({ patch, subjects: cells, weight: () => 1e-46, start: 0 });
  a.weight = 1e38;
  const b = m.cue({ patch, subjects: [1], weight: () => 1e-46, stagger: () => 1, start: 0 });
  b.weight = 1e38;
  const side = gpuOf(m);
  side.subjects(cells, () => ({}));
  m.sync(10);
  side.channel('v');
  await side.ready;
  const ch = side.channel('v');
  if (ch === null) throw new Error('expected a GPU shader');
  const read = await readBack(device, ch.buffer, ch.offset, 8);
  close(read[0] as number, 1, 'unstaggered signal');
  close(read[1] as number, 2, 'both signals');
  m.close();
});

test('the first CPU fallback probe continues from a submitted GPU sample', async (device) => {
  const m = mix<number, { v: number }>(kit({ v: sum() }), { engine: gpu({ device }) });
  const side = gpuOf(m);
  side.subjects([0], () => ({}));
  m.sync(0);
  const shader = shaderPatch<number, { v: number }>(1000, {
    wgsl: 'out.v = 10.0;',
    at: () => ({ v: 10 }),
    writes: ['v'],
  });
  m.cue({ patch: shader, weight: (_, s) => s.dt / 100 });
  m.sync(20);
  if (side.channel('v') !== null) throw new Error('expected to wait for the first kernel');
  await side.ready;
  const fold = (t: number) => {
    m.sync(t);
    const ch = side.channel('v');
    if (ch === null) throw new Error('expected a submitted GPU fold');
    return readBack(device, ch.buffer, ch.offset, 4);
  };
  close((await fold(40))[0] as number, 4, 'first submitted fold');
  close((await fold(60))[0] as number, 2, 'next submitted fold');
  m.sync(80);
  m.cue({ patch: patch<number, { v: number }>(1000, () => ({ v: 0 }), { writes: ['v'] }) });
  if (side.channel('v') !== null) throw new Error('expected CPU fallback');
  close(m.probe(0).v, 2, 'first CPU fallback');
  m.close();
});

test('dropping a subject resets the signal clock of every registered row', async (device) => {
  const m = mix<number, { v: number }>(kit({ v: sum() }), { engine: gpu({ device }) });
  const side = gpuOf(m);
  side.subjects([0, 0], () => ({}));
  m.sync(0);
  const shader = shaderPatch<number, { v: number }>(1000, {
    wgsl: 'out.v = 10.0;',
    at: () => ({ v: 10 }),
    writes: ['v'],
  });
  m.cue({ patch: shader, weight: (_, s) => s.dt / 100 });
  m.sync(40);
  side.channel('v');
  await side.ready;
  if (side.channel('v') === null) throw new Error('expected the first fold');
  m.drop(0);
  m.sync(60);
  const ch = side.channel('v');
  if (ch === null) throw new Error('expected a fold after the drop');
  const values = await readBack(device, ch.buffer, ch.offset, 8);
  close(values[0] as number, 6, 'first row');
  close(values[1] as number, 6, 'second row');
  m.close();
});
