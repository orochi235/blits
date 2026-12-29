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
// biome-ignore lint/suspicious/noExportsInTest: The authored shader unit tests use the same kernel fixture.
export const sample = kernel([packed.runner], channels).code;

/** Every name `sample` declares: functions, types, variables, parameters, and fields. */
// biome-ignore lint/suspicious/noExportsInTest: The authored shader unit tests check the same names.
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

test('private helper variables start afresh for each voice of a shared shader', async (device) => {
  const base = shaderPatch<C, P, Params>(1000, {
    params: { gain: 'f32' },
    helpers: `
      const initial = 0.0;
      var<private> scratch = initial;
      var<private> counts: array<f32, 2>;
      fn count() -> f32 {
        scratch += 1.0;
        counts[0] += 1.0;
        return scratch + counts[0];
      }
    `,
    wgsl: 'out.v = count() * params.gain;',
    at: (_phase, _s, _setting, p) => ({ v: 2 * p.gain }),
    writes: ['v'],
  });
  const one = base.with({ gain: 1 });
  const two = base.with({ gain: 2 });
  const cell = { x: 0 };
  const setup = (engine?: ReturnType<typeof gpu>) => mix<C, P>(kit({ v: sum() }), { engine });
  for (const [roles, second] of [
    [[undefined, undefined], one],
    [['shared', 'shared'], one],
    [['shared', undefined], one],
    [[undefined, undefined], two],
  ] as const) {
    const g = setup(gpu({ device }));
    const c = setup();
    for (const m of [g, c]) {
      m.sync(0);
      const [a, b] = roles;
      m.cue({ patch: one, ...(a === undefined ? {} : { role: a }) });
      m.cue({ patch: second, ...(b === undefined ? {} : { role: b }) });
    }
    const side = gpuOf(g);
    side.subjects([cell], () => ({}));
    side.channel('v');
    await side.ready;
    const channel = side.channel('v');
    if (channel === null) throw new Error('expected GPU shader');
    const [value] = await readBack(device, channel.buffer, channel.offset, 4);
    close(value as number, c.probe(cell).v, `roles ${roles.join(',')}`);
    g.close();
    c.close();
  }
});

test(
  'names: a copied subject cannot read another runner’s field',
  async (device) => {
    const make = (fields: { x?: 'f32'; y?: 'f32' }, wgsl: string) => {
      const p = shaderPatch<{ x: number; y: number }, P>(1000, {
        fields,
        wgsl,
        at: (_phase, s) => ({ v: s.y }),
        writes: ['v'],
      });
      const packed = packOf(p, channels);
      if (packed === undefined || !('runner' in packed)) throw new Error('no runner');
      return packed.runner;
    };
    const reader = make({ x: 'f32' }, 'let s = subject; out.v = s.y;');
    const declares = make({ y: 'f32' }, 'out.v = subject.y;');
    for (const runners of [[reader], [reader, declares]]) {
      const { code } = kernel(runners, channels);
      const mod = device.createShaderModule({ code });
      const info = await mod.getCompilationInfo?.();
      if (
        !info?.messages.some((message) => message.type === 'error' && message.message.includes('y'))
      )
        throw new Error('the WGSL compiler accepted a read outside the runner’s subject fields');
    }
  },
  { browser: 'checks the compiler diagnostic for an undeclared field' },
);
