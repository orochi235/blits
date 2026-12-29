import { Anchors, putTime, TIME_LOW } from '../../src/gpu/anchors.js';
import { putRun, runWidth } from '../../src/gpu/run-row.js';
import { motionClock, motionValues } from '../../src/gpu/runners/motion.js';
import type { GpuDevice } from '../../src/gpu/webgpu.js';
import {
  type ChannelCode,
  codeFor,
  helpersOf,
  lerpWgsl,
  roleLerpWgsl,
} from '../../src/gpu/wgsl/channels.js';
import { lawOf } from '../../src/gpu/wgsl/closed.js';
import { OVER_WGSL } from '../../src/gpu/wgsl/over.js';
import { CLOCK_WGSL } from '../../src/gpu/wgsl/timing.js';
import * as blits from '../../src/index.js';
import { type Channel, oklab, toHex } from '../../src/index.js';
import { asColor, MODES } from '../../src/values/color/blend-modes.js';
import { fromLinear, labOf, linearByte, linearOf } from '../../src/values/color/oklab.js';
import { BY_TAG, STACKED } from '../../src/values/color/stack-blends.js';
import { orderedRole, stackColor } from '../../src/values/color/stacked-modes.js';
import { meanTurn } from '../../src/values/geometry/turns.js';
import { type Curve, curve, curveData } from '../../src/values/motion/easing/easing.js';
import { closed, coastRest } from '../../src/values/motion/laws/closed.js';
import * as forms from '../../src/values/motion/laws/forms.js';
import { springLaw } from '../../src/values/motion/laws/laws.js';
import type { Motions } from '../../src/values/motion/motions.js';
import { close, rows, test } from './harness.js';

// The CPU and the GPU each hold a copy of the engine's math. Every law, blend mode and channel rule
// the CPU has is read from its own table here and compared with the shader's copy over edge inputs
// as well as ordinary ones, so one added to either side alone fails.

/** A seeded random number, so a failure repeats. */
let seed = 11;
const rand = () => {
  seed = (seed * 16807) % 2147483647;
  return seed / 2147483647;
};
const between = (lo: number, hi: number) => Math.fround(lo + (hi - lo) * rand());
const some = <T>(n: number, make: () => T): T[] => Array.from({ length: n }, make);
const pairs = <A, B>(as: readonly A[], bs: readonly B[]): [A, B][] =>
  as.flatMap((a) => bs.map((b) => [a, b] as [A, B]));

// Laws

interface Flight {
  law: readonly number[];
  x0: number[];
  v0: number[];
  to: number[];
  edges?: number[];
  ms?: number;
  ease?: Curve;
}

const STARTS: [number, number, number][] = [
  [0, 0, 0],
  [0, 0, 10],
  [5, 300, 10],
  [10, -40, 10],
  [-3, 0.25, 1e4],
  [1e-3, -1e-3, 0],
];
/** Each start on an axis alone, then three on one subject's axes. */
const flights = (law: readonly number[], rest = false): Flight[] =>
  [...STARTS.map((s) => [s]), STARTS.slice(1, 4)].map((axes) => {
    const x0 = axes.map(([x]) => x);
    const v0 = axes.map(([, v]) => v);
    return { law, x0, v0, to: rest ? coastRest(law, x0, v0) : axes.map(([, , to]) => to) };
  });
const springs = (k: number, c: number, m = 1) =>
  (
    [
      ['axis', 0.01],
      ['length', 0.01],
      ['axis', 0],
    ] as const
  ).map(([by, settle]) => springLaw('twins', k, c, m, settle, by, undefined).law);
const bounded = (hard: number): Flight[] =>
  (
    [
      [50, 10],
      [50, 900],
      [50, -900],
      [120, -20],
      [120, -400],
      [-30, 10],
      [-30, 2000],
      [0, 0],
      [100, 50],
      [100, -50],
      [50, 0],
    ] as const
  ).map(([x, v]) => {
    const tau = 0.325;
    const rest = x + v * tau;
    return {
      law: [forms.BOUND, 0.01, tau, Math.sqrt(170), hard],
      x0: [x],
      v0: [v],
      to: [Math.max(0, Math.min(100, rest))],
      edges: [0, 100],
    };
  });

const FLIGHTS: Record<forms.Form, () => Flight[]> = {
  [forms.UNDER]: () =>
    [
      ...springs(180, 12),
      ...springs(180, 0),
      ...springs(400, 39.99),
      ...springs(1e-3, 1e-3),
    ].flatMap((l) => flights(l)),
  [forms.CRITICAL]: () => [...springs(100, 20), ...springs(1, 2)].flatMap((l) => flights(l)),
  [forms.OVER]: () =>
    [
      ...springs(100, 20.01),
      ...springs(180, 60),
      ...springs(1, 400),
      ...springs(1, 2.0001),
    ].flatMap((l) => flights(l)),
  [forms.COAST]: () =>
    [...springs(0, 3), ...springs(0, 0.01), ...springs(0, 500)].flatMap((l) => flights(l, true)),
  [forms.DRIFT]: () => springs(0, 0).flatMap((l) => flights(l)),
  [forms.EASED]: () =>
    (
      ['linear', 'ease-in-out', 'easeOutBounce', { bezier: [0.3, -0.5, 0.7, 1.6] }] as const
    ).flatMap((e) =>
      [1, 400].flatMap((ms) =>
        flights([forms.EASED, 0, 0, 0, 0]).map((s) => ({ ...s, ms, ease: curve(e as never) })),
      ),
    ),
  [forms.BOUND]: () => [...bounded(0), ...bounded(forms.STOP)],
  [forms.REFLECT]: () => [],
};
/** Stretches whose goal is far from the origin, where the least step early on is lost in the goal's size. */
const far = (law: readonly number[], rest = false): Flight[] =>
  (
    [
      [0, 0, 1e4],
      [0, 1000, 1e4],
      [0, -20, 1e6],
      [0.5, 3, -2000],
    ] as const
  ).map(([x, v, to]) => ({
    law,
    x0: [x],
    v0: [v],
    to: rest ? coastRest(law, [x], [v]) : [to],
  }));
const farBounded = (hard: number): Flight[] =>
  (
    [
      // Rests inside, crosses in a while, and springs back from outside.
      [1000, 60, 1e6, 0],
      [1000, 60, 1000, 0],
      [0, 0.325, 2e4, 1e4],
      [20, 0.325, 2e4, 1e4],
    ] as const
  ).map(([v, tau, hi, lo]) => ({
    law: [forms.BOUND, 0.01, tau, 10, hard],
    x0: [0],
    v0: [v],
    to: [Math.max(lo, Math.min(hi, v * tau))],
    edges: [lo, hi],
  }));
const EARLY: Partial<Record<forms.Form, () => Flight[]>> = {
  [forms.UNDER]: () =>
    [...springs(180, 12), ...springs(180, 0), ...springs(100, 19.99)].flatMap((l) => far(l)),
  [forms.CRITICAL]: () => [...springs(100, 20), ...springs(1, 2)].flatMap((l) => far(l)),
  [forms.OVER]: () => [...springs(100, 20.01), ...springs(180, 60)].flatMap((l) => far(l)),
  [forms.COAST]: () =>
    [...springs(0, 3), ...springs(0, 0.01), ...springs(0, 500)].flatMap((l) => far(l, true)),
  [forms.DRIFT]: () => springs(0, 0).flatMap((l) => far(l)),
  [forms.BOUND]: () => [...farBounded(0), ...farBounded(forms.STOP)],
};
/** The numbers `forms.ts` exports that are a law's options, not laws. */
const OPTIONS = ['SPEED', 'STOP'];
const LAWS = Object.entries(forms).filter(([name]) => !OPTIONS.includes(name)) as [
  string,
  forms.Form,
][];

for (const [name, form] of LAWS) {
  const made = lawOf(form);
  if (made !== undefined && 'why' in made) continue;
  const compare = async (
    device: GpuDevice,
    all: Flight[],
    times: number[],
    tolerance: (s: Flight, t: number) => number,
  ) => {
    if (all.length === 0) throw new Error('no flights to compare');
    for (const n of new Set(all.map((s) => s.x0.length))) {
      const here = all.filter((s) => s.x0.length === n);
      const AT = 100;
      const width = runWidth(form, n);
      const values: number[] = [];
      const inputs = pairs(here, times).map(([s, t]) => {
        const k = values.length;
        const packed = motionValues(s.law, s.ease === undefined ? [] : (curveData(s.ease) ?? []));
        putTime(packed, 0, TIME_LOW, t);
        values.push(...packed);
        const row = new Float32Array(width);
        const seg = {
          at: AT,
          ms: s.ms ?? 0,
          x0: s.x0,
          v0: s.v0,
          to: s.to,
          ...(s.edges ? { edges: s.edges } : {}),
        };
        putRun(
          row,
          0,
          { n, shape: { law: s.law } } as unknown as Motions<unknown>,
          new Anchors().mark(0),
          seg,
          0,
        );
        return [k, ...row];
      });
      const { helpers, body } = made.code(n);
      const got = await rows(device, {
        lib: [CLOCK_WGSL, ...helpers].join('\n'),
        values,
        inputs,
        out: n,
        name: 'persub',
        call: `let k = u32(persub[b]); let r = b + 1u; let lag = vec2f(0.0); ${motionClock(form, n).join(' ')} var x: array<f32, ${n}>; ${body} for (var a = 0u; a < ${n}u; a++) { outs[o + a] = x[a]; }`,
      });
      pairs(here, times).forEach(([s, t], i) => {
        const xo = new Float64Array(n);
        const law = Float64Array.from(s.law);
        closed(
          law,
          s.ease,
          n,
          AT,
          s.ms ?? 0,
          s.x0,
          0,
          s.v0,
          0,
          s.to,
          0,
          t,
          xo,
          new Float64Array(n),
          s.edges,
        );
        for (let a = 0; a < n; a++)
          close(
            got[i * n + a] as number,
            xo[a] as number,
            `law ${s.law} from ${s.x0} at ${s.v0} to ${s.to}, t ${t}, axis ${a}`,
            tolerance(s, t),
          );
      });
    }
  };
  test(`twins: the law ${name}`, (device) =>
    compare(device, FLIGHTS[form](), [-50, 0, 1, 16, 100, 399, 400, 650, 3000, 60_000], (s, t) => {
      const size = Math.max(1, ...s.x0.map(Math.abs), ...s.to.map(Math.abs), ...s.v0.map(Math.abs));
      // An f32 holds a ringing spring's angle only to a few parts in 2^24 of how far it has turned.
      const turned = form === forms.UNDER ? Math.max(...s.law.slice(2)) * (t / 1000) : 0;
      return (2e-5 + 2.4e-7 * Math.max(0, turned)) * size;
    }));
  const early = EARLY[form];
  if (early === undefined) continue;
  // An eighth of a millisecond is one an f32 holds beside the release time.
  test(`twins: the law ${name}, just after release far from its goal`, (device) =>
    compare(device, early(), [100.125, 101, 104], () => 1e-5));
}

const HUES = [0xff0000, 0x00ff00, 0x0000ff, 0xffffff, 0x808080, 0x10a0c0, 0xf0c010, 0x000000].map(
  oklab,
);
const CONTRIBUTIONS: number[][] = [
  ...HUES,
  ...HUES.map((c) => c.map((x) => x * 0.4)),
  (HUES[1] as number[]).map((x) => x * 1.5),
  [0, 0, 0, 0],
  // In OKLab but outside sRGB.
  [0.7, 0.35, -0.3, 1],
  ...Object.values(MODES).flatMap(({ tag }) => [
    [0.2, 0.7, 1, tag],
    [0, 0, 0, tag],
  ]),
];

// Blend modes

const LEVELS = [0, 1e-6, 0.04, 0.25, 0.49, 0.5, 0.51, 0.75, 0.999, 1].map(Math.fround);
/** Colors at the corners, the grays and the edges of the cube, then some inside it. */
const COLORS: number[][] = [
  ...pairs([0, 1], pairs([0, 1], [0, 1])).map(([r, [g, b]]) => [r, g, b]),
  ...LEVELS.map((l) => [l, l, l]),
  ...LEVELS.map((l) => [l, 1 - l, 0.5]),
  ...some(12, () => [between(0, 1), between(0, 1), between(0, 1)]),
];

for (const [name, { tag }] of Object.entries(STACKED))
  test(`twins: ${name} laid over a base`, async (device) => {
    const cases = pairs(pairs(COLORS, COLORS), [1, 0.3]).map(([[base, s], a]) => ({ base, s, a }));
    const got = await rows(device, {
      lib: OVER_WGSL,
      inputs: cases.map(({ base, s, a }) => [tag, ...base, ...s, a]),
      out: 3,
      call: 'let c = blits_lay(ins[b], vec3f(ins[b + 1u], ins[b + 2u], ins[b + 3u]), vec4f(ins[b + 4u], ins[b + 5u], ins[b + 6u], ins[b + 7u])); outs[o] = c.x; outs[o + 1u] = c.y; outs[o + 2u] = c.z;',
    });
    const mode = BY_TAG[-6 - tag] as (typeof BY_TAG)[number];
    const laid = (base: readonly number[], s: readonly number[]) => {
      if (mode.axis !== undefined)
        return base.map((b, i) => mode.axis?.(b, s[i] as number) as number);
      const out = [...base];
      mode.whole?.(out, s[0] as number, s[1] as number, s[2] as number);
      return out;
    };
    cases.forEach(({ base, s, a }, i) => {
      const b32 = base.map(Math.fround);
      const s32 = s.map(Math.fround);
      const want = [laid(b32, s32)];
      // Two colors as light as each other, or a sum on a threshold, fall either side in f32.
      for (const step of [-1, 1])
        want.push(
          laid(
            b32,
            s32.map((x) => Math.max(0, Math.min(1, x + step * 2e-6))),
          ),
        );
      for (const step of [-1, 1])
        want.push(
          laid(
            b32.map((x) => Math.max(0, Math.min(1, x + step * 2e-6))),
            s32,
          ),
        );
      const ok = want.some((to) =>
        to.every((x, k) => {
          const w = (b32[k] as number) + (x - (b32[k] as number)) * Math.fround(a);
          return Math.abs((got[i * 3 + k] as number) - w) <= 1e-3;
        }),
      );
      if (!ok)
        throw new Error(
          `${name} of ${s} at ${a} over ${base}: GPU ${[...got.slice(i * 3, i * 3 + 3)]}, CPU ${want[0]}`,
        );
    });
  });

for (const [name, { tag }] of Object.entries(MODES))
  test(`twins: a ${name} pose laid over a base`, async (device) => {
    const bytes = [0, 1, 10, 127, 128, 254, 255];
    const cases = pairs(COLORS, pairs(bytes, bytes)).map(([pose, [x, y]]) => ({
      pose,
      under: (x << 16) | (y << 8) | (255 - x),
    }));
    const got = await rows(device, {
      lib: OVER_WGSL,
      inputs: cases.map(({ pose, under }) => [
        ...pose,
        tag,
        linearByte(under >> 16),
        linearByte((under >> 8) & 255),
        linearByte(under & 255),
      ]),
      out: 3,
      call: 'let c = blits_over_free(vec4f(ins[b], ins[b + 1u], ins[b + 2u], ins[b + 3u]), vec3f(ins[b + 4u], ins[b + 5u], ins[b + 6u])); outs[o] = c.x; outs[o + 1u] = c.y; outs[o + 2u] = c.z;',
    });
    cases.forEach(({ pose, under }, i) => {
      const want = toHex([...pose.map(Math.fround), tag], under);
      const g = fromLinear(
        got[i * 3] as number,
        got[i * 3 + 1] as number,
        got[i * 3 + 2] as number,
      );
      for (const shift of [16, 8, 0])
        if (Math.abs(((g >> shift) & 255) - ((want >> shift) & 255)) > 1)
          throw new Error(
            `${name} ${pose} over #${under.toString(16)}: GPU #${g.toString(16)}, CPU #${want.toString(16)}`,
          );
    });
  });

test('twins: a color pose laid over a base', async (device) => {
  const poses = [...CONTRIBUTIONS.filter((v) => (v[3] as number) >= 0), [0.2, 0.05, 0.02, -0.3]];
  const unders = [0x000000, 0xffffff, 0x3060c0, 0x00ff00];
  const cases = pairs(poses, unders);
  const got = await rows(device, {
    lib: OVER_WGSL,
    inputs: cases.map(([pose, under]) => [
      ...pose,
      linearByte(under >> 16),
      linearByte((under >> 8) & 255),
      linearByte(under & 255),
    ]),
    out: 3,
    call: 'let c = blits_over_color(vec4f(ins[b], ins[b + 1u], ins[b + 2u], ins[b + 3u]), vec3f(ins[b + 4u], ins[b + 5u], ins[b + 6u])); outs[o] = c.x; outs[o + 1u] = c.y; outs[o + 2u] = c.z;',
  });
  cases.forEach(([pose, under], i) => {
    const want = toHex(pose.map(Math.fround), under);
    const g = fromLinear(got[i * 3] as number, got[i * 3 + 1] as number, got[i * 3 + 2] as number);
    for (const shift of [16, 8, 0])
      if (Math.abs(((g >> shift) & 255) - ((want >> shift) & 255)) > 1)
        throw new Error(
          `${pose} over #${under.toString(16)}: GPU #${g.toString(16)}, CPU #${want.toString(16)}`,
        );
  });
});

test('twins: the color conversions', async (device) => {
  const wide = [...COLORS, ...some(40, () => [between(-1, 2), between(-1, 2), between(-1, 2)])];
  const call = (fn: string, args = 'ins[b], ins[b + 1u], ins[b + 2u]') =>
    `let c = ${fn}(${args}); outs[o] = c.x; outs[o + 1u] = c.y; outs[o + 2u] = c.z;`;
  const run = (c: string) => rows(device, { lib: OVER_WGSL, inputs: wide, out: 3, call: c });
  const linear = await run(call('blits_linear'));
  const lab = await run(call('blits_lab', 'vec3f(ins[b], ins[b + 1u], ins[b + 2u])'));
  wide.forEach((c, i) => {
    const [x, y, z] = c.map(Math.fround) as [number, number, number];
    const rgb = linearOf(x, y, z).slice();
    const back = labOf(x, y, z).slice();
    for (let k = 0; k < 3; k++) {
      close(linear[i * 3 + k] as number, rgb[k] as number, `linear of ${c}, axis ${k}`, 2e-4);
      close(lab[i * 3 + k] as number, back[k] as number, `OKLab of ${c}, axis ${k}`, 1e-3);
    }
  });
  const levels = Array.from({ length: 256 }, (_, i) => [i / 255]);
  const coded = await rows(device, {
    lib: OVER_WGSL,
    inputs: levels,
    out: 2,
    call: 'let c = blits_decode(vec3f(ins[b])); outs[o] = c.x; outs[o + 1u] = blits_encode(c).x;',
  });
  levels.forEach(([v], i) => {
    close(coded[i * 2] as number, linearByte(i), `byte ${i} decoded`);
    close(coded[i * 2 + 1] as number, v as number, `byte ${i} there and back`);
  });
});

// Channel rules

type Any = Channel<unknown>;
const stock = blits as unknown as Record<string, unknown>;
/** Every channel an export of blits makes given nothing. */
const plain = Object.entries(stock).flatMap(([name, make]): [string, Any][] => {
  if (typeof make !== 'function') return [];
  try {
    const made = make() as Any | undefined;
    return typeof made?.merge === 'function' ? [[name, made]] : [];
  } catch {
    return [];
  }
});
const colored = [...Object.keys(MODES), ...Object.keys(STACKED)].flatMap(
  (mode): [string, Any][] => {
    const rule = () => (stock[mode] as () => Channel<number>)();
    return [
      [`color(${mode})`, blits.color(rule()) as Any],
      [`ink(${mode})`, blits.ink(rule()) as Any],
    ];
  },
);
const { angle, color, ink, last, max, min, mul, norm, overlay, sum, vec } = blits;
const RULES = new Map<string, Any>([
  ...plain.filter(([name]) => !Object.hasOwn(STACKED, name)),
  ...colored,
  ['color(last)', color(last()) as Any],
  ['ink(last)', ink(last()) as Any],
  ['color(overlay 2)', color(overlay({ layers: 2 })) as Any],
  ['angle of 1', angle({ turn: 1 }) as Any],
  ['min to 5', min({ bounds: [-5, 5] }) as Any],
  ['norm(1)', norm({ power: 1 }) as Any],
  ['norm(7)', norm({ power: 7 }) as Any],
  ['vec of sum', vec(3, sum()) as Any],
  ['vec of mul', vec(2, mul()) as Any],
  ['vec of max', vec(2, max()) as Any],
  ['vec of min', vec(2, min()) as Any],
  ['vec of angles', vec([angle(), angle()]) as Any],
  ['vec of extremes', vec([norm(), blits.screen(), blits.darken()]) as Any],
  ['vec of sum and angle', vec([sum(), angle()]) as Any],
]);
/** The rules the GPU has no WGSL for, which keep their channels on the CPU. */
const ON_CPU: Record<string, string> = {
  affine: 'composes matrices',
  quat: 'composes rotations',
  mean: 'divides by a total the pose does not hold',
  last: 'replaces',
  'color(last)': 'replaces',
  'ink(last)': 'replaces',
  ink: 'sums its chroma as a fifth number',
  'vec of sum and angle': 'mixes turning and straight axes',
};

test('twins: every channel rule has WGSL or a reason to stay on the CPU', async () => {
  const without = [...RULES].filter(([, ch]) => {
    const code = codeFor(ch);
    return code === undefined || 'why' in code;
  });
  const got = without
    .map(([name]) => name)
    .sort()
    .join();
  const want = Object.keys(ON_CPU).sort().join();
  if (got !== want) throw new Error(`without WGSL: ${got}\nsaid to be: ${want}`);
});

const NUMBERS = [0, 1, -1, 0.5, -0.25, 1e-6, 3, -40, 180, -180, 350, 1000].map(Math.fround);
// An add's headroom, and a color an overshoot has left with less than no coverage.
const LAYERED = [...CONTRIBUTIONS, [2, 0.5, 1.5, MODES.add.tag], [0.1, 0.02, 0.01, -0.2]];
const axesOf = (v: unknown): number[] => (Array.isArray(v) ? v : [v as number]);
const list = (from: string, at: string, n: number) =>
  `array<f32, ${n}>(${Array.from({ length: n }, (_, i) => `${from}[${at} + ${i}u]`).join(', ')})`;

for (const [name, ch] of RULES) {
  const code = codeFor(ch) as ChannelCode;
  if (Object.hasOwn(ON_CPU, name)) continue;
  const n = code.input ?? code.axes;
  const whole = Array.isArray(ch.rest);
  const tolerance = code.blend !== undefined || code.lerpAll !== undefined ? 1e-3 : 1e-5;
  const lib = [
    ...new Set([...(code.finish === undefined ? [] : [CLOCK_WGSL]), ...helpersOf(code.helpers)]),
  ].join('\n');
  const values = (): number[][] => {
    if (code.blend !== undefined) return LAYERED;
    if (code.lerpAll !== undefined)
      return [...CONTRIBUTIONS.filter((v) => (v[3] as number) >= 0), [0.1, 0.02, 0.01, -0.2]];
    return NUMBERS.map((_, i) =>
      Array.from({ length: n }, (_, a) => NUMBERS[(i + 5 * a) % NUMBERS.length] as number),
    );
  };
  const given = (v: readonly number[]) =>
    whole ? v.map(Math.fround) : Math.fround(v[0] as number);
  /** `from` is what went in: a sum that cancels is only as close as the numbers it had. */
  const agree = (
    got: ArrayLike<number>,
    at: number,
    want: readonly number[],
    from: readonly number[],
    what: string,
  ) => {
    const size = Math.max(...want.map(Math.abs), ...from.map(Math.abs));
    want.forEach((x, a) => {
      let g = got[at + a] as number;
      // Angles a whole turn apart are one angle, and a half turn may be taken either way.
      if (code.keyTurn !== undefined) g += code.keyTurn * Math.round((x - g) / code.keyTurn);
      close(g, x, `${name}: ${what}, axis ${a}`, tolerance + 2e-6 * size);
    });
  };
  /** A color with no coverage folds to nothing, whatever its axes. */
  const shown = (v: number[]) =>
    code.ordered !== undefined && !((v[3] as number) > 0) ? [0, 0, 0, 0] : v;

  test(`twins: the fold of ${name}`, async (device) => {
    const all = values();
    const fold = (into: unknown, v: unknown, w: number) =>
      ch.fold === undefined
        ? ch.merge(into, w === 1 && ch.scale === undefined ? v : ch.scale?.(v, w))
        : ch.fold(structuredClone(into), v, w);
    const starts = [
      ch.rest,
      fold(ch.rest, given(all[1] as number[]), 1),
      fold(ch.rest, given(all.at(-2) as number[]), Math.fround(0.3)),
    ];
    // A full stack leaves the next layer off.
    if (code.ordered !== undefined) {
      let full: unknown = ch.rest;
      for (let i = 0; i < code.ordered.layers - 1; i++)
        full = fold(full, given(all[i] as number[]), 1);
      starts.push(full);
    }
    const cases = pairs(starts, pairs(all, [1, Math.fround(0.3), Math.fround(1e-3)]));
    const type = `array<f32, ${code.axes}>`;
    const foldWGSL =
      code.finish === undefined
        ? `${lib}\nfn fold(into: ${type}, v: array<f32, ${n}>, w: f32, flags: u32) -> ${type} { var acc = into; ${code.fold} return acc; }`
        : `${lib}
        fn step(into: array<vec3f, ${code.axes}>, v: array<f32, ${n}>, w: f32, flags: u32) -> array<vec3f, ${code.axes}> {
          var acc = into; ${code.fold} return acc;
        }
        fn fold(into: ${type}, v: array<f32, ${n}>, w: f32, flags: u32) -> ${type} {
          let acc = step(step(array<vec3f, ${code.axes}>(${code.rest.map((value) => `vec3f(${value}, 0., 0.)`).join(', ')}), into, 1.0, flags), v, w, flags);
          return ${type}(${code.finish('acc')});
        }`;
    const got = await rows(device, {
      lib: foldWGSL,
      inputs: cases.map(([into, [v, w]]) => [w, ...axesOf(into), ...v]),
      out: code.axes,
      call: `let to = fold(${list('ins', 'b + 1u', code.axes)}, ${list('ins', `b + ${1 + code.axes}u`, n)}, ins[b], b); for (var a = 0u; a < ${code.axes}u; a++) { outs[o + a] = to[a]; }`,
    });
    cases.forEach(([into, [v, w]], i) => {
      const from = whole ? axesOf(into).map(Math.fround) : Math.fround(into as number);
      agree(
        got,
        i * code.axes,
        axesOf(fold(from, given(v), w)),
        [...axesOf(into), ...v],
        `${v} at ${w} into ${into}`,
      );
    });
  });

  test(`twins: the travel of ${name}`, async (device) => {
    const all = values();
    const us = [0, 1, 0.5, 0.25, 1e-3, 0.999, -0.2, 1.2].map(Math.fround);
    const travel = orderedRole(ch)?.travel as Any['lerp'] | undefined;
    const lerp = travel ?? ch.lerp;
    // Opposite hues have no short way, so which way an f32 turns is its own: `keyHue` settles it for keys.
    const opposed = (x: number[], y: number[]) => {
      const turn = code.keyTurn;
      // As a half turn only once an f32 has rounded it, an angle may go either way.
      if (turn !== undefined)
        return x.some((from, k) => {
          const d = Math.abs((y[k] as number) - from);
          return Math.fround(d) % turn === turn / 2 && d % turn !== turn / 2;
        });
      if (code.keyHue === undefined) return false;
      const [, a = 0, b = 0] = asColor(x);
      const [, c = 0, d = 0] = asColor(y);
      return Math.abs(Math.abs(Math.atan2(b, a) - Math.atan2(d, c)) - Math.PI) < 1e-3;
    };
    const ends = pairs(all, all).filter(([x, y]) => !opposed(x, y));
    const cases = pairs(ends, us);
    const ordered = code.ordered !== undefined;
    const as = (v: string) => (ordered ? `blits_free_as_color(${v})` : v);
    const got = await rows(device, {
      lib,
      inputs: cases.map(([[x, y], u]) => [u, ...x, ...y]),
      out: n,
      call: `let p = ${as(list('ins', 'b + 1u', n))}; let q = ${as(list('ins', `b + ${1 + n}u`, n))}; var to: array<f32, ${n}>; ${lerpWgsl(code, n, 'to', 'p', 'q', 'ins[b]')} for (var a = 0u; a < ${n}u; a++) { outs[o + a] = to[a]; }`,
    });
    cases.forEach(([[x, y], u], i) => {
      agree(
        shown([...got.slice(i * n, i * n + n)]),
        0,
        shown(axesOf(lerp?.(given(x), given(y), u))),
        [...x, ...y],
        `${x} to ${y} at ${u}`,
      );
    });

    if (ordered) {
      const stored = await rows(device, {
        lib,
        inputs: cases.map(([[x, y], u]) => [u, ...x, ...y]),
        out: n,
        call: `let p = ${as(list('ins', 'b + 1u', n))}; let q = ${as(list('ins', `b + ${1 + n}u`, n))}; var to: array<f32, ${n}>; ${lerpWgsl(code, n, 'to', 'p', 'q', 'ins[b]')} to = blits_store_layer(to); for (var a = 0u; a < ${n}u; a++) { outs[o + a] = to[a]; }`,
      });
      cases.forEach(([[x, y], u], i) => {
        // At either end a key gives its color as it is.
        if (u === 0 || u === 1) return;
        const layer = stackColor(axesOf(ch.lerp?.(given(x), given(y), u))) ?? [0, 0, 0, 0];
        agree(stored, i * n, layer, [...x, ...y], `the layer of ${x} to ${y} at ${u}`);
      });
    }

    const weights = [
      [1, 1],
      [0.5, 0.5],
      [0.2, 0.9],
      [0.9, 0.2],
      [1e-3, 1],
    ].map((w) => w.map(Math.fround));
    const roles = pairs(ends, weights);
    const met = await rows(device, {
      lib,
      inputs: roles.map(([[x, y], [t, w]]) => [t as number, w as number, ...x, ...y]),
      out: n,
      call: `let t = ins[b]; let w = ins[b + 1u]; let total = t + w; var to = ${list('ins', 'b + 2u', n)}; let v = ${list('ins', `b + ${2 + n}u`, n)}; ${roleLerpWgsl(code, n, 'to')} for (var a = 0u; a < ${n}u; a++) { outs[o + a] = to[a]; }`,
    });
    roles.forEach(([[x, y], ws], i) => {
      const turn = code.keyTurn;
      const [t, w] = ws as [number, number];
      const want =
        turn === undefined
          ? axesOf(lerp?.(given(x), given(y), w / (t + w)))
          : x.map((p, a) => meanTurn([p, y[a] as number], ws, 0, 2, turn));
      agree(met, i * n, want, [...x, ...y], `a role of ${x} at ${t} and ${y} at ${w}`);
    });
  });
}

test('twins: a folded free color laid on a stack has its near-edge axes set on the edge', async (device) => {
  const ch = color(blits.hardMix());
  const code = codeFor(ch as Any) as ChannelCode;
  const near = [0.9999995, 1 - 2e-6, 5e-7, 2e-6, 0.5, 1.5].map(Math.fround);
  const cases = Object.values(MODES).flatMap(({ tag }) => [
    ...near.map((x) => [x, x, x, tag]),
    ...near.map((x) => [x, 0.5, Math.fround(1 - x), tag]),
  ]);
  const got = await rows(device, {
    lib: `${[...new Set(helpersOf(code.helpers))].join('\n')}\nfn fold(into: array<f32, ${code.axes}>, v: array<f32, 4>, w: f32) -> array<f32, ${code.axes}> { var acc = into; ${code.fold} return acc; }`,
    inputs: cases,
    out: 3,
    call: `var rest: array<f32, ${code.axes}>; let to = fold(rest, ${list('ins', 'b', 4)}, 1.0); for (var a = 0u; a < 3u; a++) { outs[o + a] = to[2u + a]; }`,
  });
  cases.forEach((v, i) => {
    const want = (ch.fold as NonNullable<typeof ch.fold>)([...(ch.rest as number[])], v, 1);
    for (let a = 0; a < 3; a++) {
      const g = got[i * 3 + a] as number;
      const w = want[2 + a] as number;
      // An axis on an edge is exactly there on both; any other is within its trip through OKLab.
      if (w === 0 || w === 1 ? g !== w : g === 0 || g === 1 || Math.abs(g - w) > 1e-6)
        throw new Error(`${v}, axis ${a}: GPU ${g}, CPU ${w}`);
    }
  });
});
