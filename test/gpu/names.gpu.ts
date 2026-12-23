import { gpu, gpuOf } from '../../src/gpu/engine.js';
import { kernel } from '../../src/gpu/kernel.js';
import { packOf } from '../../src/gpu/runner.js';
import { shaderPatch } from '../../src/gpu/shader-patch.js';
import { codeFor } from '../../src/gpu/wgsl/channels.js';
import { kit, mix, sum } from '../../src/index.js';
import { close, readBack, test } from './harness.js';

// An author may use any name the kernel does. The names are read from a kernel the engine made, so
// one it starts to generate is tried here without being listed.

type C = { x: number };
type P = { v: number };
type Params = { gain: number };

const shader = (helpers: string, wgsl: string, want: number) =>
  shaderPatch<C, P, Params, 'grid'>(1000, {
    fields: { x: 'f32' },
    params: { gain: 'f32' },
    tables: { grid: { width: 1, height: 1 } },
    helpers,
    wgsl,
    at: (phase, s, _setting, p) => ({ v: want + phase + s.x + p.gain + p.grid(0, 0) }),
    writes: ['v'],
  }).with({ gain: 3, grid: [5] });
/** What every shader here adds last, so each binding is read among the names. */
const READS = 'phase + subject.x + params.gain + table_grid(0, 0)';

const channels = new Map([['v', codeFor(sum() as never) as never]]);
const packed = packOf(
  shader('fn one() -> f32 { return 1.0; }', `out.v = one() + ${READS};`, 1),
  channels,
);
if (packed === undefined || !('runner' in packed))
  throw new Error('the sample shader has no runner');
export const sample = kernel([packed.runner], channels).code;

/** Every name `sample` declares: functions, types, variables, parameters, and fields. */
export const NAMES = [
  ...new Set(
    [
      ...sample.matchAll(/\b(?:fn|struct|alias|const|let|var(?:<[^>]*>)?)\s+(\w+)|\b(\w+)\s*:/g),
    ].map((m) => (m[1] ?? m[2]) as string),
  ),
].filter((name) => !['out', 'subject', 'params', 'default'].includes(name) && !/^\d/.test(name));
/** The kernel's inputs, which a name in an expression means before a helper of the same name. */
const INPUTS = ['phase', 'pass_index', 'lag'];

const total = NAMES.reduce((sum, _, i) => sum + i + 1, 0);
const each = (to: (name: string, value: string) => string, by = '\n') =>
  NAMES.map((name, i) => to(name, `${i + 1}.0`)).join(by);
const constants = NAMES.filter((name) => !INPUTS.includes(name));

const CASES: [string, ReturnType<typeof shader>][] = [
  [
    'a helper function',
    shader(
      each((name, value) => `fn ${name}() -> f32 { return ${value}; }`),
      `out.v = ${each((name) => `${name}()`, ' + ')} + ${READS};`,
      total,
    ),
  ],
  [
    'a helper constant',
    shader(
      constants.map((name) => `const ${name} = ${NAMES.indexOf(name) + 1}.0;`).join('\n'),
      `out.v = ${constants.join(' + ')} + ${READS};`,
      constants.reduce((sum, name) => sum + NAMES.indexOf(name) + 1, 0),
    ),
  ],
  [
    'a local of the body',
    shader(
      '',
      `let first = ${READS}; ${each((name, value) => `let ${name} = ${value};`, ' ')} out.v = ${NAMES.join(' + ')} + first;`,
      total,
    ),
  ],
  [
    'a local over a helper it is made from',
    shader(
      each((name, value) => `fn ${name}(x: f32) -> f32 { return x + ${value}; }`),
      `let first = ${READS}; ${each((name) => `let ${name} = ${name}(0.0);`, ' ')} out.v = ${NAMES.join(' + ')} + first;`,
      total,
    ),
  ],
  [
    'a parameter and a local of a helper',
    shader(
      each(
        (name, value) =>
          `fn own_${name}(${name}: f32) -> f32 { var sum_of_it = ${name}; { let ${name} = ${value}; sum_of_it += ${name}; } return sum_of_it + ${name}; }`,
      ),
      `out.v = ${each((name) => `own_${name}(0.0)`, ' + ')} + ${READS};`,
      total,
    ),
  ],
  [
    'a struct and its field',
    shader(
      each((name) => `struct ${name} { ${name}_: f32, ${name}: f32 }`),
      `out.v = ${each((name, value) => `${name}(0.0, ${value}).${name}`, ' + ')} + ${READS};`,
      total,
    ),
  ],
];

for (const [what, patch] of CASES)
  test(`names: each of the kernel's as ${what}`, async (device) => {
    const m = mix<C, P>(kit<P>({ v: sum() }), { engine: gpu({ device }) });
    const side = gpuOf(m);
    const cell = { x: 2 };
    side.subjects([cell], (s) => ({ x: s.x }));
    m.sync(0);
    m.cue({ patch, subjects: [cell], loop: true });
    side.channel('v');
    await side.ready;
    m.sync(250);
    const ch = side.channel('v');
    if (ch === null) throw new Error('v is not on the GPU');
    const [got] = await readBack(device, ch.buffer, ch.offset, 4);
    close(got as number, m.probe(cell).v, what);
    m.close();
  });

type Copied = { v: number; cast: number };
for (const [what, wgsl] of [
  ['copied to a let', 'let s = subject; out.v = s.x + s.y; out.cast = subject.loop;'],
  [
    'and out copied to a var and back',
    'var s = subject; var o = out; o.v = s.x + s.y; out = o; out.cast = subject.loop;',
  ],
  [
    'copied in an array',
    'let all = array(subject, subject); out.v = all[0].x + all[1].y; out.cast = subject.loop;',
  ],
] as const)
  test(`names: subject ${what} keeps its fields`, async (device) => {
    const cell = { x: 2, y: 3, loop: 5 };
    const patch = shaderPatch<typeof cell, Copied>(1000, {
      fields: { x: 'f32', y: 'f32', loop: 'f32' },
      wgsl,
      at: (_phase, s) => ({ v: s.x + s.y, cast: s.loop }),
      writes: ['v', 'cast'],
    });
    const m = mix<typeof cell, Copied>(kit<Copied>({ v: sum(), cast: sum() }), {
      engine: gpu({ device }),
    });
    const side = gpuOf(m);
    side.subjects([cell], (s) => s);
    m.sync(0);
    m.cue({ patch, subjects: [cell], loop: true });
    side.channel('v');
    await side.ready;
    m.sync(250);
    for (const name of ['v', 'cast'] as const) {
      const ch = side.channel(name);
      if (ch === null) throw new Error(`${name} is not on the GPU`);
      const [got] = await readBack(device, ch.buffer, ch.offset, 4);
      close(got as number, m.probe(cell)[name], name);
    }
    m.close();
  });
