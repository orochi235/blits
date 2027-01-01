import { describe, expect, expectTypeOf, it } from 'vitest';
import { kernel } from '../src/gpu/kernel.js';
import {
  gpuDescriptor,
  type ShaderSpec,
  shaderPack,
  shaderPatch,
} from '../src/gpu/shader-patch.js';
import { kit, mix, sum } from '../src/index.js';

interface C {
  x: number;
}
interface P {
  y: number;
}
const band = shaderPatch<C, P, { at: number }>(0, {
  params: { at: 'f32' },
  fields: { x: 'f32' },
  wgsl: 'out.y = subject.x - params.at;',
  at: (_phase, c, _s, p) => ({ y: c.x - p.at }),
  writes: ['y'],
});

const wgslOf = (patch: object) => {
  const descriptor = gpuDescriptor(patch);
  if (descriptor === undefined) throw new Error('no shader descriptor');
  return kernel([descriptor.runner], new Map()).code;
};

describe('shaderPatch', () => {
  it('is a fn patch whose CPU paths run at with its parameters', () => {
    const m = mix<C, P>(kit<P>({ y: sum() }));
    const c = { x: 5 };
    m.cue({ patch: band.with({ at: 2 }), subjects: [c] });
    m.sync(0);
    expect(m.probe(c).y).toBe(3);
  });

  it('uses the same zero defaults on the CPU and GPU for unbound parameters', () => {
    expect(band.at(0, { x: 5 }, undefined as never)).toEqual({ y: 5 });
    expect(gpuDescriptor(band)?.values).toEqual([0]);
  });

  it('binds the same parameter value from a prototype getter on the CPU and GPU', () => {
    let reads = 0;
    class Parameters {
      get at() {
        reads++;
        return 2;
      }
    }
    const bound = band.with(new Parameters());
    expect(bound.at(0, { x: 5 }, undefined as never)).toEqual({ y: 3 });
    expect(gpuDescriptor(bound)?.values).toEqual([2]);
    expect(reads).toBe(1);
  });

  it('shares one shader between patches made with with', () => {
    const a = band.with({ at: 1 });
    const b = band.with({ at: 2 });
    expect(gpuDescriptor(a)?.shader).toBe(gpuDescriptor(b)?.shader);
    expect(gpuDescriptor(a)?.values).toEqual([1]);
  });

  it('writes each declared channel once even when lists overlap', () => {
    const p = shaderPatch<C, P>(0, {
      wgsl: 'out.y = 3.0;',
      at: () => ({ y: 3 }),
      writes: ['y', 'y'],
    });
    expect(p.writes).toEqual(['y']);
    expect(gpuDescriptor(p)?.runner.writes).toEqual(['y']);
  });

  it('refuses a name that is not a WGSL identifier', () => {
    expect(() =>
      shaderPatch<C, P>(0, {
        fields: { 'x-1': 'f32' },
        wgsl: '',
        at: () => ({}),
        writes: ['y'],
      }),
    ).toThrow(/WGSL identifier/);
  });

  it('refuses a value missing from with', () => {
    expect(() => band.with({} as { at: number })).toThrow(/at/);
  });

  it('names a scalar read by at when its declaration is missing', () => {
    const p = shaderPatch<C, P, { gain: number }>(0, {
      wgsl: 'out.y = 0.0;',
      at: (_phase, _c, _s, p) => ({ y: Number(p.gain.toFixed(2)) }),
      writes: ['y'],
    });
    expect(() => p.at(0, { x: 5 }, undefined as never)).toThrow(/gain.*not declared/);
  });

  it('names a table read by at even when with supplies an undeclared table', () => {
    const p = shaderPatch<C, P, Record<never, never>, 'grid'>(0, {
      wgsl: 'out.y = 0.0;',
      at: (_phase, _c, _s, p) => ({ y: p.grid(0, 0) }),
      writes: ['y'],
    }).with({ grid: [1] });
    expect(() => p.at(0, { x: 5 }, undefined as never)).toThrow(/grid.*not declared/);
  });

  it('has no GPU descriptor on a plain patch', () => {
    expect(gpuDescriptor({ form: 'fn' })).toBeUndefined();
  });

  describe('tables', () => {
    const lookup = shaderPatch<C, P, Record<never, never>, 'bitmap'>(0, {
      tables: { bitmap: { width: 2, height: 4 } },
      wgsl: 'out.y = table_bitmap(1, 0);',
      at: (_phase, c, _s, p) => ({ y: p.bitmap(c.x, 0) }),
      writes: ['y'],
    });
    const read = (x: number, y: number) => {
      const t = shaderPatch<C, P, Record<never, never>, 'bitmap'>(0, {
        tables: { bitmap: { width: 2, height: 4 } },
        wgsl: '',
        at: (_phase, _c, _s, p) => ({ y: p.bitmap(x, y) }),
        writes: ['y'],
      }).with({ bitmap: [10, 11, 12, 13, 14, 15, 16, 17] });
      return t.at(0, { x: 0 }, undefined as never).y;
    };

    it('refuses a table named as a parameter', () => {
      expect(() =>
        shaderPatch<C, P, { a: number }, 'a'>(0, {
          params: { a: 'f32' },
          tables: { a: { width: 1, height: 1 } },
          wgsl: '',
          at: () => ({}),
          writes: ['y'],
        }),
      ).toThrow('both a parameter and a table');
    });

    it('types with() by what the patch declares', () => {
      const none = shaderPatch<C, P>(0, { wgsl: '', at: () => ({}), writes: ['y'] });
      // @ts-expect-error a patch with no parameters takes none
      expect(() => none.with({ foo: 1 })).not.toThrow();
      expect(() => lookup.with({ bitmap: [1, 2, 3, 4, 5, 6, 7, 8] })).not.toThrow();
    });

    it('refuses contents of the wrong length', () => {
      expect(() => lookup.with({ bitmap: [1, 2, 3, 4, 5, 6] })).toThrow(
        'blits: with() needs 2 × 4 numbers for the table bitmap',
      );
    });

    it('reads row-major, floors, and gives 0 outside', () => {
      expect(read(1, 0)).toBe(11);
      expect(read(0, 3)).toBe(16);
      expect(read(1.9, 2.5)).toBe(15);
      expect(read(-0.5, 0)).toBe(0);
      expect(read(-1, 0)).toBe(0);
      expect(read(2, 0)).toBe(0);
      expect(read(0, 4)).toBe(0);
    });

    it('rounds table coordinates to f32 before selecting a texel', () => {
      expect(read(1 - 2 ** -30, 0)).toBe(11);
      expect(read(2 - 2 ** -30, 0)).toBe(0);
      expect(read(0, 4 - 2 ** -30)).toBe(0);
      expect(read(-(2 ** -151), 0)).toBe(10);
    });

    it('accepts template commas and a trailing argument comma in table calls', () => {
      const t = shaderPatch<C, P, Record<never, never>, 'a'>(0, {
        tables: { a: { width: 2, height: 1 } },
        wgsl: 'out.y = table_a(array<f32, 2>(0.0, 1.0)[1], 0.0,);',
        at: () => ({ y: 0 }),
        writes: ['y'],
      });
      expect(wgslOf(t)).toContain(
        'blits_table(blits_table_base + 0u, 2u, 1u, blits_number(array<f32, 2>(0.0, 1.0)[1]), blits_number(0.0))',
      );
    });

    it('rewrites a table call without editing a Unicode-prefixed helper name', () => {
      const p = shaderPatch<C, P, Record<never, never>, 'a'>(0, {
        tables: { a: { width: 1, height: 1 } },
        wgsl: 'out.y = étable_a(0, 0) + table_a(0, 0);',
        at: () => ({ y: 0 }),
        writes: ['y'],
      });
      expect(wgslOf(p)).toContain('étable_a(0, 0) + blits_table(');
    });

    it('ignores table calls in line and nested block comments', () => {
      const t = shaderPatch<C, P, Record<never, never>, 'a'>(0, {
        tables: { a: { width: 2, height: 1 } },
        wgsl: `// table_a(1, 0
          /* /* nested */ table_a(1, 0 */
          out.y = table_a(1 /* comma, right bracket ) */, 0);`,
        at: () => ({ y: 0 }),
        writes: ['y'],
      });
      expect(wgslOf(t)).not.toContain('table_a(');
      expect(wgslOf(t)).toContain(
        'blits_table(blits_table_base + 0u, 2u, 1u, blits_number(1), blits_number(0))',
      );
    });

    it('puts the contents after the parameters, and rewrites table calls with their place', () => {
      const t = shaderPatch<C, P, { k: number }, 'a' | 'b'>(0, {
        params: { k: 'f32' },
        tables: { a: { width: 2, height: 1 }, b: { width: 3, height: 1 } },
        wgsl: 'out.y = table_b(table_a(0, 0), 0) + table_a(1, 0);',
        at: () => ({ y: 0 }),
        writes: ['y'],
      }).with({ k: 7, a: [1, 2], b: [3, 4, 5] });
      expect((shaderPack(t) as { values: Float32Array }).values).toEqual(
        Float32Array.of(7, 1, 2, 3, 4, 5),
      );
      expect(wgslOf(t)).toContain(
        'blits_table(blits_table_base + 3u, 3u, 1u, blits_number(blits_table(blits_table_base + 1u, 2u, 1u, blits_number(0), blits_number(0))), blits_number(0))',
      );
      expect(wgslOf(t)).toContain(
        'blits_table(blits_table_base + 1u, 2u, 1u, blits_number(1), blits_number(0))',
      );
    });
  });
});

it('refuses body-local parameter and table references inside shader helpers', () => {
  const spec: ShaderSpec<C, P, { gain: number }, 'grid'> = {
    wgsl: 'out.y = params.gain * table_grid(0.0, 0.0);',
    params: { gain: 'f32' },
    tables: { grid: { width: 1, height: 1 } },
    at: (_p, _s, _setting, args) => ({ y: args.gain * args.grid(0, 0) }),
    writes: ['y'],
  };
  expect(() =>
    shaderPatch(0, { ...spec, helpers: 'fn read() -> f32 { return params.gain; }' }),
  ).toThrow(/params.gain is readable only in the shader body/);
  expect(() =>
    shaderPatch(0, { ...spec, helpers: 'fn read() -> f32 { return table_grid(0.0, 0.0); }' }),
  ).toThrow(/table_grid is readable only in the shader body/);
  expect(() =>
    shaderPatch(0, { ...spec, helpers: '// table_grid(0.0, 0.0), params.gain' }),
  ).not.toThrow();
});

it('captures the JS callback paired with its shader for each constructed patch', () => {
  const spec: ShaderSpec<C, P, Record<string, never>> = {
    wgsl: 'out.y = 1.0;',
    at: () => ({ y: 1 }),
    writes: ['y'],
  };
  const first = shaderPatch(0, spec);
  spec.wgsl = 'out.y = 2.0;';
  spec.at = () => ({ y: 2 });
  const second = shaderPatch(0, spec);
  const show = (p: typeof first) => {
    const m = mix<C, P>(kit({ y: sum() }));
    m.cue({ patch: p });
    m.sync(0);
    return m.probe({ x: 0 }).y;
  };
  expect(show(first.with({}))).toBe(1);
  expect(show(second)).toBe(2);
  expect(wgslOf(first)).toContain('1.0');
  expect(wgslOf(second)).toContain('2.0');
});

it('refuses to shadow shader bindings inside the authored body', () => {
  for (const [decl, name] of [
    ['let', 'subject'],
    ['const', 'params'],
    ['var<function>', 'out'],
  ]) {
    expect(() =>
      shaderPatch<C, P>(0, {
        wgsl: `{ ${decl} ${name} = 0.0; } out.y = 1.0;`,
        at: () => ({ y: 1 }),
        writes: ['y'],
      }),
    ).toThrow(`a shader body cannot declare ${name}`);
  }
});

it('rounds scalar bindings before at() uses them to read tables or compare samples', () => {
  const patch = shaderPatch<C, P, { column: number; gain: number }, 'grid'>(0, {
    params: { column: 'f32', gain: 'f32' },
    tables: { grid: { width: 4, height: 1 } },
    wgsl: 'out.y = f32(table_grid(0.0, 0.0) > params.gain) + table_grid(params.column, 0.0);',
    at: (_phase, _cell, _s, params) => ({
      y: Number(params.grid(0, 0) > params.gain) + params.grid(params.column, 0),
    }),
    writes: ['y'],
  }).with({ column: 0.6 / 0.2, gain: 0.1, grid: [0.1, 1, 2, 3] });
  expect(patch.at(0, { x: 0 }, undefined as never)).toEqual({ y: 3 });
});

it.each([false, true])('passes the stagger to the CPU shader callback with lanes %s', (lanes) => {
  const p = shaderPatch<C, P>(100, {
    wgsl: 'out.y = lag;',
    at: (_phase, _subject, _setting, _params, lag) => ({ y: lag }),
    writes: ['y'],
  });
  const m = mix<C, P>(kit({ y: sum() }), { lanes });
  const subject = { x: 1 };
  m.sync(0);
  m.cue({ patch: p, stagger: () => 25 });
  m.sync(50);
  expect(m.probe(subject).y).toBe(25);
});

it('refuses to mutate CPU shader bindings', () => {
  const changes = [
    (bound: { gain: number }) => {
      bound.gain = 1;
    },
    (bound: { gain: number }) => Object.defineProperty(bound, 'gain', { value: 1 }),
    (bound: { gain: number }) => Reflect.deleteProperty(bound, 'gain'),
  ];
  for (const change of changes) {
    const p = shaderPatch<C, P, { gain: number }>(0, {
      params: { gain: 'f32' },
      wgsl: 'out.y = params.gain;',
      at: (_phase, _subject, _setting, params) => {
        change(params);
        return { y: params.gain };
      },
      writes: ['y'],
    }).with({ gain: 2 });
    expect(() => p.at(0, { x: 1 }, {} as never)).toThrow(/cannot change the bound parameter gain/);
  }
});

it('binds WGSL whitespace, table arguments, and helper types without renaming inputs', () => {
  const p = shaderPatch<C, P, Record<string, number>, 'grid'>(0, {
    helpers:
      '\u200eenable\u200ff16; alias pair = vec2f; struct subject { x: f32, } fn point() -> vec2f { return pair(0.0, 0.0); }',
    wgsl: 'let vec2 = phase; let p = array<subject, 1>(subject(2.0)); out.y = p[0].x + table_grid\u200e(vec2 < 0.5, point().y,\u200e);',
    tables: { grid: { width: 1, height: 1 } },
    at: () => ({ y: 2 }),
    writes: ['y'],
  });
  const code = wgslOf(p);
  expect(code).toMatch(/^\s*enable f16;/);
  expect(code).toMatch(/array<blits_shader_\d+_subject, 1>\(/);
  expect(code).toMatch(/return blits_shader_\d+_pair\(0\.0, 0\.0\)/);
  expect(code).toContain('blits_number(vec2 < 0.5)');
});

it('requires table names when shader subject and pose types are explicit', () => {
  shaderPatch<C, P>(0, {
    // @ts-expect-error Explicit subject and pose types leave table names at their default.
    tables: { grid: { width: 1, height: 1 } },
    wgsl: '',
    at: () => ({}),
    writes: [],
  });
  const inferred = shaderPatch(0, {
    tables: { grid: { width: 1, height: 1 } },
    wgsl: 'out.y = table_grid(0.0, 0.0);',
    at: (_phase, _subject: C, _setting, params) => ({ y: params.grid(0, 0) }),
    writes: ['y'],
  }).with({ grid: [7] });
  expect(inferred.at(0, { x: 0 }, undefined as never)).toEqual({ y: 7 });
});

it('types shader callback inputs as read-only numeric samples', () => {
  const p = shaderPatch<C, P, { gain: 1 | 2 }, 'grid'>(0, {
    params: { gain: 'f32' },
    tables: { grid: { width: 1, height: 1 } },
    wgsl: 'out.y = params.gain + table_grid(0.0, 0.0);',
    at: (_phase, _subject, _setting, params) => {
      const write = (inputs: typeof params) => {
        // @ts-expect-error Bound scalars are read-only.
        inputs.gain = 2;
        // @ts-expect-error Bound table lookups are read-only.
        inputs.grid = () => 5;
      };
      void write;
      expectTypeOf(params.gain).toEqualTypeOf<number>();
      return { y: params.gain + params.grid(0, 0) };
    },
    writes: ['y'],
  }).with({ gain: 1, grid: [2] });
  expect(p.at(0, { x: 0 }, undefined as never)).toEqual({ y: 3 });
});

it('exposes only readable setting fields to a shader callback', () => {
  shaderPatch<C, P>(0, {
    wgsl: 'out.y = phase;',
    at: (phase, _subject, setting) => {
      // @ts-expect-error Shader samples cannot send events.
      setting.send('sampled');
      // @ts-expect-error Shader samples cannot retain values.
      setting.keep({}, () => 1);
      // @ts-expect-error Shader samples do not have patch state.
      void setting.state;
      return { y: phase + setting.weight };
    },
    writes: ['y'],
  });
});
