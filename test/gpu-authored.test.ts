import { readdirSync, readFileSync } from 'node:fs';
import { expect, it } from 'vitest';
import { shaderPatch } from '../src/gpu/shader-patch.js';
import { authored, moduleNames } from '../src/gpu/wgsl/authored.js';
import { wgslTokens } from '../src/gpu/wgsl/source.js';
import { NAMES, sample } from './gpu/names.gpu.js';

const make = (wgsl: string, helpers = '') =>
  shaderPatch<unknown, { v: number }>(1, { wgsl, helpers, at: () => ({ v: 0 }), writes: ['v'] });

/** Every name a kernel the engine made declares at module scope, which a shader could reach undeclared. */
const internal = [...moduleNames(wgslTokens(sample).map(([word]) => word))];

it('refuses a body or a helper that reads a name of the kernel it does not declare', () => {
  expect(internal.length).toBeGreaterThan(20);
  expect(internal).toEqual(expect.arrayContaining(['BlitsClock', 'BlitsTake']));
  expect(NAMES).toEqual(expect.arrayContaining(internal));
  for (const name of internal) {
    expect(() => make(`out.v = f32(${name});`), name).toThrow(`a shader reads ${name}`);
    expect(() => make('out.v = f();', `fn f() -> f32 { return ${name}[0]; }`), name).toThrow(
      `a shader reads ${name}`,
    );
  }
});

it('reads each name by the scope it is in', () => {
  const ok = (wgsl: string, helpers = '') => expect(() => make(wgsl, helpers)).not.toThrow();
  const refused = (wgsl: string, helpers = '') =>
    expect(() => make(wgsl, helpers)).toThrow(/a shader reads (frame|values)/);
  ok('let frame = 1.0; out.v = frame;');
  ok('for (var frame = 0; frame < 3; frame++) { out.v += f32(frame); }');
  ok('out.v = f(1.0);', 'fn f(values: f32) -> f32 { return values; }');
  ok('let s = S(1.0); out.v = s.values;', 'struct S { values: f32 }');
  ok('out.v = values;', 'const values = 2.0;');
  refused('let frame = f32(frame.x); out.v = frame;');
  refused('{ let frame = 1.0; } out.v = f32(frame.x);');
  refused('for (var frame = 0; frame < 3; frame++) { } out.v = f32(frame.y);');
  refused(
    'out.v = f(1.0) + g();',
    'fn f(values: f32) -> f32 { return values; } fn g() -> f32 { return values[0]; }',
  );
});

it('refuses a malformed table call where the patch is made, helpers or not', () => {
  for (const helpers of ['', 'fn one() -> f32 { return 1.0; }'])
    for (const call of ['table_a(0.0)', 'table_a(0.0, )', 'table_a(0.0, 0.0, 0.0)', 'table_a()'])
      expect(
        () =>
          shaderPatch<unknown, { v: number }, Record<never, never>, 'a'>(1, {
            wgsl: `out.v = ${call};`,
            helpers,
            tables: { a: { width: 1, height: 1 } },
            at: () => ({ v: 0 }),
            writes: ['v'],
          }),
        call,
      ).toThrow('table_a takes two arguments');
});

it('keeps the reading of authored WGSL in one module', () => {
  const src = new URL('../src/', import.meta.url);
  const readers = readdirSync(src, { recursive: true, encoding: 'utf8' }).filter(
    (path) =>
      path.endsWith('.ts') &&
      !path.endsWith('wgsl/source.ts') &&
      /\b(?:wgslTokens|declaredAt|memberReceiver|templateLists|callOf)\b/.test(
        readFileSync(new URL(path, src), 'utf8'),
      ),
  );
  expect(readers).toEqual(['gpu/wgsl/authored.ts']);
});

it('refuses params read as a value, which it binds one name at a time', () => {
  const body = (wgsl: string, helpers = '') => authored(wgsl, helpers, ['g'], [], [], ['v']);
  expect(() => body('let p = params; out.v = p.g;')).toThrow('reads params as a value');
  expect(() => body('let p = params; out.v = p + params.g;', 'const params = 1.0;')).not.toThrow();
});

it('binds a grouped member without joining it to the keyword before it', () => {
  const body = (wgsl: string) => authored(wgsl, '', ['g'], [], ['x'], ['v']).scoped('').body;
  expect(body('if(subject).x > 0.0 { out.v = 1.0; }')).toContain('if(subject.x) > 0.0');
  expect(body('return(params).g;')).toContain('return(params_g);');
  expect(body('while(out).v < 1.0 { out.v += 1.0; }')).toContain('while(out.v) < 1.0');
  expect(body('out.v = ((subject)).x;')).toContain('out.v = ((subject.x));');
});

it('pairs angles as WGSL does, so a comparison never hides a grouped binding', () => {
  const body = (wgsl: string) =>
    authored(wgsl, '', ['threshold'], [], ['x'], ['x']).scoped('').body;
  expect(
    body('let array = 0.0; if array < phase && phase > (params).threshold { out.x = 1.0; }'),
  ).toContain('phase > (params_threshold)');
  expect(
    body('let array = 0.0; if array < phase || phase > (params).threshold { out.x = 1.0; }'),
  ).toContain('phase > (params_threshold)');
  expect(body('let a = 0.0; if a < phase && phase > (subject).x { out.x = 1.0; }')).toContain(
    'phase > (subject.x)',
  );
  // A type's arguments end where the compiler ends them, so its call's member is no binding.
  expect(body('out.x = array<f32, 1>(subject).x;')).toContain('array<f32, 1>(subject).x');
  expect(body('out.x = vec2<f32>(phase, phase >= 1.0).x;')).toContain('vec2<f32>(phase');
});

it('compares shader table coordinates against integer dimensions', () => {
  const wide = authored(
    'out.v = table_wide(16777216.0, 0.0);',
    '',
    [],
    [{ name: 'wide', at: 0, width: 16777217, height: 1 }],
    [],
    ['v'],
  );
  expect(wide.lookup.join('\n')).toContain('column >= w || row >= h');
  expect(wide.scoped('wide').body).toContain('16777217u');
});
