import { describe, expect, it } from 'vitest';
import { groupsFor, kernel } from '../src/gpu/kernel.js';
import { cachedRunner, packOf, type Runner } from '../src/gpu/runner.js';
import { shaderPatch } from '../src/gpu/shader-patch.js';
import { prefixed } from '../src/gpu/wgsl/authored.js';
import { literal } from '../src/gpu/wgsl/literal.js';
import { withoutComments } from '../src/gpu/wgsl/source.js';
import { spring } from '../src/index.js';

type O = { y: number; z: number; v: number };
const helper = 'fn twice(x: f32) -> f32 { return 2.0 * x; }';
const a = shaderPatch<{ x: number }, O>(1000, {
  wgsl: 'out.y = twice(phase);',
  helpers: helper,
  fields: { x: 'f32' },
  at: () => ({}),
  writes: ['y'],
});
const b = shaderPatch<{ x: number; w: number }, O, { k: number }>(1000, {
  wgsl: 'out.y = params.k + twice(phase); out.z = subject.x;',
  helpers: helper,
  fields: { x: 'f32', w: 'f32' },
  params: { k: 'f32' },
  at: () => ({}),
  writes: ['y', 'z'],
});
const sum = { axes: 1, rest: [0], fold: 'acc[0] = acc[0] + v[0] * w;' };
const channels = new Map([
  ['y', sum],
  ['z', sum],
  ['v', sum],
]);
const runnerOf = (patch: object): Runner => {
  const p = packOf(patch, channels);
  if (p === undefined || !('runner' in p)) throw new Error('no runner');
  return p.runner;
};
const stub: Runner = { key: 'stub', helpers: '', wgsl: 'out.v = 1.0;', writes: ['v'], fields: [] };

describe('kernel', () => {
  it('prefixes fields even when a formatter separates the member tokens', () => {
    expect(prefixed('out . y = subject. x + params .k;')).toBe('out.y = subject.x + params_k;');
  });

  const k = kernel([runnerOf(a), runnerOf(b)], channels);
  it('holds a function and a switch arm per runner', () => {
    expect(k.code).toContain('fn run_0(');
    expect(k.code).toContain('fn run_1(');
    expect(k.code.match(/case 1u: \{ let d = run_1\(/g)).toHaveLength(2);
  });
  it('runs a shader patch beside another kind of runner', () => {
    const mixed = kernel([runnerOf(a), stub], channels);
    expect(mixed.code).toContain('fn run_0(');
    expect(mixed.code).toContain('fn run_1(');
    expect(mixed.code).toContain('case 1u');
    expect(mixed.code).toContain('out.v = 1.0;');
  });
  it('scopes authored helpers before binding runner table calls and scalar inputs', () => {
    const p = shaderPatch<unknown, O, { gain: number }, 'grid'>(1, {
      helpers: `
        fn blits_table(x: f32, y: f32) -> f32 { return x + y; }
        fn params_gain() -> f32 { return 2.0; }
      `,
      params: { gain: 'f32' },
      tables: { grid: { width: 1, height: 1 } },
      wgsl: 'out.y = table_grid(0, 0) + blits_table(2.0, 3.0) + params.gain * params_gain();',
      at: () => ({}),
      writes: ['y'],
    });
    const code = kernel([runnerOf(p)], channels).code;
    expect(code).toContain(
      'blits_table(blits_table_base + 1u, 1u, 1u, blits_number(0), blits_number(0))',
    );
    expect(code).toMatch(/blits_shader_\d+_blits_table\(2\.0, 3\.0\)/);
    expect(code).toMatch(/params__gain \* blits_shader_\d+_params_gain\(\)/);
  });

  it('keeps authored locals distinct from scalar bindings and the voice table offset', () => {
    const p = shaderPatch<unknown, O, { gain: number }, 'grid'>(1, {
      params: { gain: 'f32' },
      tables: { grid: { width: 1, height: 1 } },
      wgsl: '{ let base = 0u; let params_gain = 2.0 * params.gain; out.y = params_gain + table_grid(base, 0); }',
      at: () => ({}),
      writes: ['y'],
    });
    const code = kernel([runnerOf(p)], channels).code;
    expect(code).toContain('let blits_table_base = blits_base;');
    expect(code).toContain('let params__gain = values[blits_base + 0u];');
    expect(code).toContain('let params_gain = 2.0 * params__gain;');
    expect(code).toContain(
      'params_gain + blits_table(blits_table_base + 1u, 1u, 1u, blits_number(base), blits_number(0))',
    );
  });

  it('hoists and deduplicates module directives before generated declarations', () => {
    const first = shaderPatch<unknown, O>(1, {
      helpers:
        'enable f16; requires readonly_and_readwrite_storage_textures; diagnostic(off, derivative_uniformity); const size = 1h;',
      wgsl: 'out.y = f32(size);',
      at: () => ({ y: 1 }),
      writes: ['y'],
    });
    const second = shaderPatch<unknown, O>(1, {
      helpers: 'enable f16, ; diagnostic ( off , derivative_uniformity, ); const size = 2h;',
      wgsl: 'out.y = f32(size);',
      at: () => ({ y: 2 }),
      writes: ['y'],
    });
    const code = kernel([runnerOf(first), runnerOf(second)], channels).code;
    expect(code).toMatch(
      /^enable f16;\nrequires readonly_and_readwrite_storage_textures;\ndiagnostic\(off,derivative_uniformity\);\nstruct Subject/,
    );
    expect(code.match(/enable f16;/g)).toHaveLength(1);
    expect(code.match(/diagnostic\(/g)).toHaveLength(1);
  });

  it('uses the most lenient severity per WGSL diagnostic rule, in either runner order', () => {
    const runners = [
      'diagnostic(error, derivative_uniformity); diagnostic(info, custom.rule);',
      'diagnostic(warning, derivative_uniformity); diagnostic(error, custom.rule);',
      'diagnostic(off, derivative_uniformity); diagnostic(warning, custom . rule, );',
    ].map((helpers) =>
      runnerOf(
        shaderPatch<unknown, O>(1, {
          helpers,
          wgsl: 'out.y = 1.0;',
          at: () => ({ y: 1 }),
          writes: ['y'],
        }),
      ),
    );
    for (const order of [runners, [...runners].reverse()]) {
      const code = kernel(order, channels).code;
      expect(code.match(/^diagnostic.*$/gm)).toEqual([
        'diagnostic(off,derivative_uniformity);',
        'diagnostic(info,custom.rule);',
      ]);
    }
  });

  it('scopes names in expressions but preserves literals and keyword attribute arguments', () => {
    const patch = shaderPatch<unknown, O>(1, {
      helpers: `
        const e3 = 2.0;
        const base = 3.0;
        const sub = 4.0;
        struct Sample { @location(0) @interpolate(flat) x: u32 }
        fn flat() -> u32 { return 2u; }
        fn f(x: f32) -> f32 { return x; }
      `,
      wgsl: 'out.y = f(1.0f) + e3 + 1e3 + 0x1.fp+2 + 0x1.f + base + sub + f32(Sample(flat()).x);',
      at: () => ({}),
      writes: ['y'],
    });
    const code = kernel([runnerOf(patch)], channels).code;
    expect(code).toContain('@interpolate(flat)');
    expect(code).toMatch(
      /_f\(1\.0f\) \+ blits_shader_\d+_e3 \+ 1e3 \+ 0x1\.fp\+2 \+ 0x1\.f \+ blits_shader_\d+_base \+ blits_shader_\d+_sub/,
    );
    expect(code).toMatch(/_Sample\(blits_shader_\d+_flat\(\)\)\.x/);
  });

  it('bounds cached stock runners and keeps recently used variants', () => {
    const codes = new Map(channels);
    const { key: _, ...program } = stub;
    const variant = (key: string) => cachedRunner(codes, key, () => program);
    const oldest = variant('oldest');
    const used = variant('recent');
    for (let i = 0; i < 150; i++) {
      variant(`wave-${i}`);
      expect(variant('recent')).toBe(used);
    }
    expect(variant('oldest')).not.toBe(oldest);
  });

  it('gives the same code for the same runner keys', () => {
    const again = kernel([runnerOf(a), stub], channels);
    expect(again.code).toBe(kernel([runnerOf(a), stub], channels).code);
  });
  it('gives every runner the lag of the subject it runs for', () => {
    expect(k.code).toContain(
      'fn run_0(phase: f32, pass_index: i32, subject: Subject_0, blits_base: u32, blits_sub: u32, lag: f32) -> Out_0',
    );
    expect(k.code).toContain('fn blits_take(o: u32, i: u32) -> BlitsTake');
    expect(k.code.match(/blits_take\(o, i\)/g)).toHaveLength(2);
  });
  it("multiplies a subject's read into its weight before the clamp", () => {
    const take = k.code.slice(
      k.code.indexOf('fn blits_take('),
      k.code.indexOf('\n}\n', k.code.indexOf('fn blits_take(')),
    );
    const split = take.indexOf('let raw =');
    const plain = take.slice(0, split);
    const staggered = take.slice(split);
    for (const branch of [plain, staggered]) {
      expect(branch).toContain('persub[weights + i]');
      expect(branch.match(/clamp\(/g)).toHaveLength(1);
      expect(branch.indexOf('clamp(')).toBeGreaterThan(branch.indexOf('persub[weights + i]'));
    }
    expect(staggered.indexOf('clamp(')).toBeGreaterThan(staggered.indexOf('blits_fade_in('));
  });
  it("picks each role's leader per subject, reading none from the row", () => {
    expect(k.code).toContain('lead[r] = k;');
    expect(k.code).toContain('if (lead[r] == k)');
    expect(k.code).not.toMatch(/table\[o \+ \d+u\] == 1\.0/);
  });
  it('gives the same code for two frames whose voices differ only in data', () => {
    const near = spring<{ id: number }, O>('y', { to: (c) => c.id });
    const far = spring<{ id: number }, O>('y', { to: (c) => 10 * c.id, stiffness: 400 });
    expect(runnerOf(near).wgsl).toContain('let t = select(values[k], values[k + 5u], second);');
    expect(kernel([runnerOf(near), stub], channels).code).toBe(
      kernel([runnerOf(far), stub], channels).code,
    );
  });
  it('scopes shader helpers with the same names without renaming member names', () => {
    const own = shaderPatch<unknown, O>(1, {
      wgsl: 'let point = Point(SCALE); out.y = twice(point.twice) + saved;',
      helpers: `
        alias Scalar = f32;
        const SCALE: Scalar = 2.0;
        var<private> saved: Scalar;
        struct Point { twice: Scalar }
        fn twice(n: Scalar) -> Scalar { return n + n; }
      `,
      at: () => ({}),
      writes: ['y'],
    });
    const mixed = kernel([runnerOf(a), runnerOf(own)], channels).code;
    expect(new Set(mixed.match(/fn blits_shader_\d+_twice\(/g)).size).toBe(2);
    expect(mixed).toMatch(/struct blits_shader_\d+_Point \{ twice: blits_shader_\d+_Scalar \}/);
    expect(mixed).toMatch(/blits_shader_\d+_Point\(blits_shader_\d+_SCALE\)/);
    expect(mixed).toMatch(/blits_shader_\d+_twice\(point\.twice\) \+ blits_shader_\d+_saved/);
    expect(mixed).toMatch(/var<private> blits_shader_\d+_saved/);
  });

  it('gives each patch its own copy of helpers that keep state', () => {
    const counting = () =>
      shaderPatch<unknown, O>(1, {
        wgsl: 'out.y = count();',
        helpers: 'var<private> n: f32; fn count() -> f32 { n += 1.0; return n; }',
        at: () => ({ y: 1 }),
        writes: ['y'],
      });
    const code = kernel([runnerOf(counting()), runnerOf(counting())], channels).code;
    expect(new Set(code.match(/var<private> blits_shader_\d+_n\b/g)).size).toBe(2);
    expect(new Set(code.match(/blits_shader_\d+_count\(\)/g)).size).toBe(2);
  });
  it('resets private variables at each run using their module bindings', () => {
    const patch = shaderPatch<unknown, O>(1, {
      helpers: `
        const initial = 2.0;
        var<private> counter = initial;
        var<private> samples: array<f32, 2>;
        var<workgroup> shared: f32;
      `,
      wgsl: 'let initial = 5.0; out.y = counter + samples[0] + initial;',
      at: () => ({ y: 7 }),
      writes: ['y'],
    });
    const code = kernel([runnerOf(patch)], channels).code;
    expect(code).toMatch(/(blits_shader_\d+_)counter = \1initial;/);
    expect(code).toMatch(/blits_shader_\d+_samples = array<f32, 2>\(\);/);
    expect(code).not.toMatch(/blits_shader_\d+_shared =/);
    expect(code).toMatch(/blits_shader_\d+_reset\(\);.*let initial = 5.0/);
  });
  it('includes a shared helper once', () => {
    const declarations = k.code.match(/fn blits_shader_\d+_twice\(/g);
    expect(declarations).toHaveLength(1);
    expect(k.code.match(/blits_shader_\d+_twice\(phase\)/g)).toHaveLength(2);
  });
  it('lays the channels end to end, a subject at a time', () => {
    expect(k.outputs).toEqual([
      { name: 'y', axes: 1, start: 0 },
      { name: 'z', axes: 1, start: 1 },
      { name: 'v', axes: 1, start: 2 },
    ]);
    expect(k.axes).toBe(3);
  });
  it('gives every subject the union of the fields, sorted', () => {
    expect(k.fields).toEqual(['w', 'x']);
  });
  it('reads parameters from the values buffer at the voice offset', () => {
    expect(k.code).toContain('let params_k = values[blits_base + 0u];');
  });
  it('binds the per-subject buffer', () => {
    expect(k.code).toContain('@group(0) @binding(5) var<storage, read> persub: array<f32>;');
  });
  it('leaves runner-like field names on nested structs alone', () => {
    expect(
      prefixed('out.x = subject.x + sample . subject . x + sample.out.y + sample.params.gain;'),
    ).toBe('out.x = subject.x + sample . subject . x + sample.out.y + sample.params.gain;');
  });

  it('scopes subject fields and keeps valid names on copied input and output', () => {
    const first = shaderPatch<
      { cast: number; blits_cast: number },
      { cast: number; blits_cast: number }
    >(1, {
      fields: { cast: 'f32', blits_cast: 'f32' },
      wgsl: 'let s = subject; var o = out; o.blits_cast = s.blits_cast; out = o; out.cast = subject.cast;',
      at: (_phase, s) => s,
      writes: ['cast', 'blits_cast'],
    });
    const second = shaderPatch<{ other: number }, { v: number }>(1, {
      fields: { other: 'f32' },
      wgsl: 'out.v = subject.other;',
      at: (_phase, s) => ({ v: s.other }),
      writes: ['v'],
    });
    const { code } = kernel(
      [runnerOf(first), runnerOf(second)],
      new Map([...channels, ['cast', sum], ['blits_cast', sum]]),
    );
    expect(code).toContain('struct Subject_0 { blits__cast: f32, blits_cast: f32, }');
    expect(code).toContain('struct Subject_1 { other: f32, }');
    expect(code).toContain('struct Out_0 { blits__cast: f32, blits_cast: f32, }');
    expect(code).toContain('o.blits_cast = s.blits_cast');
    expect(code).toContain('out.blits__cast = subject.blits__cast');
    expect(code).toContain('d.blits__cast');
  });

  it('prefixes the names an author wrote, so a reserved word such as cast is fine', () => {
    expect(prefixed('out.cast = subject.loop * params.var; let out2 = 1.0;')).toBe(
      'out.blits_cast = subject.blits_loop * params_var; let out2 = 1.0;',
    );
    expect(k.code).toContain('struct Subject { field_0: f32, field_1: f32, }');
  });
});

describe('packOf', () => {
  it('packs a shader patch once, with its parameters in order', () => {
    const p = b.with({ k: 3 });
    const once = packOf(p, channels);
    expect(once).toBe(packOf(p, channels));
    expect(once !== undefined && 'values' in once ? [...once.values] : []).toEqual([3]);
  });
  it('gives patches made with with one runner', () => {
    expect(runnerOf(b.with({ k: 1 }))).toBe(runnerOf(b.with({ k: 2 })));
    expect(runnerOf(a).key).not.toBe(runnerOf(b).key);
  });
  it('claims no plain patch', () => {
    expect(packOf({ form: 'fn' }, channels)).toBeUndefined();
  });
});

describe('WGSL literals', () => {
  it('writes a number as an f32 literal WGSL parses', () => {
    expect(literal(2)).toBe('2.0');
    expect(literal(-0.5)).toBe('-0.5');
    expect(literal(1e21)).toBe('1e+21');
    expect(literal(1e-7)).toBe('1e-7');
  });
  it('writes an infinity as the largest f32 of its sign', () => {
    expect(literal(Infinity)).toBe('3.4028234663852886e+38');
    expect(literal(-Infinity)).toBe('-3.4028234663852886e+38');
  });
  it('refuses a finite number past the largest f32, and NaN', () => {
    expect(() => literal(1e39)).toThrow(RangeError);
    expect(() => literal(Number.NaN)).toThrow(RangeError);
  });
  it('clamps a channel bounded on one side only to the largest f32 on the other', () => {
    const bounded = new Map([['v', { ...sum, bounds: [0, Infinity] as const }]]);
    expect(kernel([stub], bounded).code).toContain('clamp(acc_0[a], 0.0, 3.4028234663852886e+38)');
  });

  it('dispatches past one row of workgroups in rows the device takes', () => {
    expect(groupsFor(257)).toEqual([5, 1]);
    expect(groupsFor(65_535 * 64)).toEqual([65_535, 1]);
    expect(groupsFor(65_536 * 64)).toEqual([65_535, 2]);
    expect(groupsFor(10 * 64, 4)).toEqual([4, 3]);
  });
});

it('rewrites grouped runner bindings without rewriting a call result or nested member', () => {
  expect(
    prefixed('((out)).x = (subject).x + f(subject).x + (sample.subject).x + (params).gain;'),
  ).toBe('((out.x)) = (subject.x) + f(subject).x + (sample.subject).x + (params_gain);');
});

it('preserves WGSL line breaks when blanking line and block comments', () => {
  for (const ends of ['\n', '\r', '\r\n', '\v', '\f', '\u0085', '\u2028', '\u2029']) {
    expect(withoutComments(`// x${ends}out.v = 1.0;`)).toBe(`    ${ends}out.v = 1.0;`);
    expect(withoutComments(`/* x${ends}y */out.v = 1.0;`)).toBe(`    ${ends}    out.v = 1.0;`);
  }
});
