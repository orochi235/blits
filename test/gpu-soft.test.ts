import { readdirSync, readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import * as lch from '../src/values/color/lch.js';
import * as oklab from '../src/values/color/oklab.js';
import { tests } from './gpu/harness.js';
import { softDevice } from './gpu/soft-device.js';
import { coverage } from './gpu/wgsl.js';

// The browser's GPU tests, run in Node on an interpreter of the WGSL the engine writes. It shows the
// shaders' logic, types, scopes, and f32 rounding. A real GPU's compiler and its own accuracy are
// for `npm run test:gpu`, which runs the same tests.

const seen = coverage();
let ran = 0;
const dir = new URL('./gpu/', import.meta.url);
for (const file of readdirSync(dir).filter((f) => f.endsWith('.gpu.ts'))) {
  const from = tests.length;
  await import(new URL(file, dir).href);
  const own = tests.slice(from);
  describe(file, () => {
    for (const t of own)
      it.skipIf(t.browser !== undefined)(t.name, () => {
        ran++;
        return t.fn(softDevice(seen));
      });
  });
}

const src = new URL('../src/gpu/', import.meta.url);
const wgsl = readdirSync(src, { recursive: true, encoding: 'utf8' })
  .filter((path) => path.endsWith('.ts'))
  .map((path) => readFileSync(new URL(path, src), 'utf8'))
  .join('\n');
const functions = [
  ...new Set([...wgsl.matchAll(/\bfn (blits_\w+)\(/g)].map((m) => m[1] as string)),
];

/** Blocks no input reaches, by the function and the block's place in it, and why each is there. */
const UNREACHED: Record<string, string> = {
  'blits_short_way#1':
    'a real GPU may divide by way of a reciprocal, which rounds a half turn down',
  'blits_fold_angle#2':
    'a real GPU may divide by way of a reciprocal, which rounds a turn past the cut down',
  'blits_bezier#11': 'a bezier is flat only where its error is 0, which returns first',
  'blits_chroma#4': 'guards a division by a cubic term of exactly 0',
  'blits_chroma#5': 'guards a division by a cubic term of exactly 0',
};

describe('every shader function', () => {
  // Of a filtered run, only what it ran has been seen.
  const all = tests.filter((t) => t.browser === undefined).length;
  it('is compared with the CPU in each of its blocks', (context) => {
    if (ran < all) context.skip();
    const missed = functions.flatMap((fn) => {
      const blocks = seen.blocks.get(fn);
      if (blocks === undefined) return [`${fn} is never compiled`];
      return Array.from({ length: blocks }, (_, i) => `${fn}#${i}`).filter(
        (block) => !seen.ran.has(block) && !(block in UNREACHED),
      );
    });
    expect(missed).toEqual([]);
    // An exception something reaches has no reason left.
    expect(Object.keys(UNREACHED).filter((block) => seen.ran.has(block))).toEqual([]);
  });
});

/** Each color function of the CPU's with the shader's copy, or why it has none. */
const COLORS: Record<string, { wgsl: string } | { cpu: string }> = {
  toByte: { cpu: 'writes a byte of a hex color' },
  clip: { wgsl: 'blits_clip' },
  lab: { cpu: 'reads a hex color' },
  labOf: { wgsl: 'blits_lab' },
  linearOf: { wgsl: 'blits_linear' },
  shownRgb: { wgsl: 'blits_shown' },
  clippedOf: { cpu: 'divides by the coverage, which a shader does in place' },
  linearByte: { wgsl: 'blits_decode' },
  fromLab: { cpu: 'writes a hex color' },
  fromLinear: { wgsl: 'blits_encode' },
  shortWay: { wgsl: 'blits_hue' },
  heldChroma: { cpu: 'reads a folded ink pose, which a shader is given as OKLab' },
  lchPair: { wgsl: 'blits_lerp_lch' },
  motionPair: {
    cpu: 'splits a folded ink pose’s chroma from its hue, which a shader is given as OKLab',
  },
  releaseLch: { cpu: 'a color motion in LCH stays on the CPU' },
  releaseInk: { cpu: 'a color motion in LCH stays on the CPU' },
  releaseRatesLch: { cpu: 'a color motion in LCH stays on the CPU' },
  releaseRatesInk: { cpu: 'a color motion in LCH stays on the CPU' },
  closedLch: { cpu: 'a color motion in LCH stays on the CPU' },
  closedInk: { cpu: 'a color motion in LCH stays on the CPU' },
};

it('gives each color function a shader copy or a reason it has none', () => {
  const made = Object.entries({ ...oklab, ...lch }).flatMap(([name, f]) =>
    typeof f === 'function' ? [name] : [],
  );
  expect(made.sort()).toEqual(Object.keys(COLORS).sort());
  for (const twin of Object.values(COLORS))
    if ('wgsl' in twin) expect(functions).toContain(twin.wgsl);
});
