import { fadeInAt, passAt, phaseOf } from '../../src/engine/time/clock.js';
import { Voice } from '../../src/engine/voice/voice.js';
import { Col, passBits, ROW } from '../../src/gpu/columns.js';
import { gpu, gpuOf } from '../../src/gpu/engine.js';
import { shaderPatch } from '../../src/gpu/shader-patch.js';
import type { GpuDevice } from '../../src/gpu/webgpu.js';
import { EASING_WGSL, MOTION_EASING_WGSL } from '../../src/gpu/wgsl/easing.js';
import { literal, MAX_F32 } from '../../src/gpu/wgsl/literal.js';
import { CLOCK_WGSL, FADE_WGSL, Flag, NONE, TAKE_WGSL } from '../../src/gpu/wgsl/timing.js';
import { type Easing, kit, mix, sum } from '../../src/index.js';
import {
  CURVE_WIDTH,
  type Curve,
  curve,
  curveData,
} from '../../src/values/motion/easing/easing.js';
import { close, closeNear, closeNearAll, dispatchRows, nudge, readBack, test } from './harness.js';

/** `rows` over a packed buffer of `IN` numbers a row. */
const run = (
  device: GpuDevice,
  ins: ArrayBuffer,
  IN: number,
  OUT: number,
  call: string,
  values: Float32Array,
  lib: string,
) => dispatchRows(device, { ins, width: IN, out: OUT, call, values, lib });

const around = (t: number) => [nudge(t, -1), Math.fround(t), nudge(t, 1)];

interface Case {
  duration: number;
  passes: number;
  B: number;
  flags: number;
}

/** What `contribution` reads for a subject at voice time `raw`, through `Voice`'s own methods. */
function reference(c: Case, raw: number) {
  const span =
    c.duration > 0 && Number.isFinite(c.passes) ? c.duration * c.passes : Number.POSITIVE_INFINITY;
  const has = (f: Flag) => (c.flags & f) !== 0;
  const v = Object.create(Voice.prototype, {
    owner: { value: null },
    rateAt: { value: () => 1 },
    beginless: { value: has(Flag.BEGINLESS) },
    span: { value: span },
    holdsFirst: { value: has(Flag.HOLDS_FIRST) },
    hidesPastAt: { value: () => has(Flag.HIDES_PAST) },
    unstarted: { value: () => has(Flag.UNSTARTED) },
    readsHeldClock: { value: has(Flag.HELD_CLOCK) },
  }) as Voice<unknown, unknown>;
  const hidden = { shows: false, elapsed: Number.NaN, phase: Number.NaN, pass: Number.NaN };
  const e = v.shownTime(raw, v.before(raw, 0), 0);
  if (Number.isNaN(e)) return hidden;
  return {
    shows: true,
    elapsed: e - c.B,
    phase: phaseOf(e, c.duration, c.passes),
    pass: passAt(e, c.duration, c.passes),
  };
}

test('blits_clock matches before, shownTime, phaseAt, passAt and phaseBefore', async (device) => {
  const cases: Case[] = [];
  for (const duration of [0, 1, 1000])
    for (const passes of [1, 3, Number.POSITIVE_INFINITY]) {
      const finite = duration > 0 && Number.isFinite(passes);
      // B is the start of a pass the voice can be in: never past its last.
      // Past 2^24 passes an f32 can't hold an odd count; at 1 ms the samples at -B still fit one.
      const past = duration === 1 ? [2 ** 25 + 1] : [];
      const Bs = [0, 2 * duration, 1e6 * duration, ...past].filter(
        (B, k, all) => all.indexOf(B) === k && (!finite || B <= (passes - 1) * duration),
      );
      for (const B of Bs)
        for (let bits = 0; bits < 32; bits++) {
          const beginless = (bits & 1) !== 0;
          const hides = (bits & 2) !== 0;
          if (beginless && finite) continue;
          const flags =
            (beginless ? Flag.BEGINLESS : 0) |
            (hides ? Flag.HIDES_PAST : 0) |
            (bits & 4 ? Flag.HOLDS_FIRST : 0) |
            (bits & 8 ? Flag.UNSTARTED : 0) |
            (bits & 16 ? Flag.HELD_CLOCK : 0) |
            (finite ? Flag.FINITE : 0);
          cases.push({ duration, passes, B, flags });
        }
    }

  type Sample = { c: Case; raw: number; near: boolean; noClock: boolean };
  const samples: Sample[] = [];
  for (const c of cases) {
    const finite = (c.flags & Flag.FINITE) !== 0;
    const span = c.duration * c.passes - c.B;
    const L = finite ? c.duration * c.passes : c.duration > 0 ? 3 * c.duration : 1000;
    for (let k = 0; k <= 40; k++)
      samples.push({ c, raw: Math.fround(-2 * L + (k * L) / 10), near: false, noClock: false });
    const edges = [-c.B, ...(finite ? [span] : [])];
    // A step before the last of these, the f32 quotient rounds up to a pass not yet reached.
    if (c.duration > 0) for (const k of [-2, -1, 0, 1, 2, 3, 262147]) edges.push(k * c.duration);
    for (const e of edges)
      for (const raw of around(e)) samples.push({ c, raw, near: true, noClock: false });
    for (const raw of [0, ...(finite ? [span + 1] : [])])
      samples.push({ c, raw, near: false, noClock: true });
  }

  const IN = 10;
  const lost = (x: number) => x - Math.fround(x);
  const buf = new ArrayBuffer(samples.length * IN * 4);
  const f = new Float32Array(buf);
  const u = new Uint32Array(buf);
  samples.forEach((s, i) => {
    const { duration, passes, B, flags } = s.c;
    const finite = (flags & Flag.FINITE) !== 0;
    f[i * IN] = s.raw;
    u[i * IN + 1] = flags | (s.noClock ? Flag.NO_CLOCK : 0);
    f[i * IN + 2] = -B;
    f[i * IN + 3] = finite ? duration * passes - B : 0;
    f[i * IN + 4] = duration;
    u[i * IN + 5] = passBits(duration > 0 ? B / duration : 0);
    u[i * IN + 6] = passBits(finite ? passes - 1 : 0);
    f[i * IN + 7] = lost(-B);
    f[i * IN + 8] = finite ? lost(duration * passes - B) : 0;
    f[i * IN + 9] = lost(duration);
  });
  const got = await run(
    device,
    buf,
    IN,
    4,
    `let c = blits_clock(ins[b], 0.0, 0.0, bitcast<u32>(ins[b + 1u]), ins[b + 2u], ins[b + 7u], ins[b + 3u], ins[b + 8u], ins[b + 4u], ins[b + 9u], bitcast<i32>(ins[b + 5u]), bitcast<i32>(ins[b + 6u]));
  outs[o] = select(0.0, 1.0, c.shows);
  outs[o + 1u] = c.elapsed.x;
  outs[o + 2u] = c.phase;
  outs[o + 3u] = bitcast<f32>(c.pass_index);`,
    new Float32Array(4),
    CLOCK_WGSL,
  );

  const passes = new Int32Array(got.buffer, got.byteOffset, got.length);
  let failures = 0;
  const errors: string[] = [];
  samples.forEach((s, i) => {
    const { c } = s;
    const at = (raw: number) => reference(c, s.noClock ? Number.NaN : raw + c.B);
    const want = at(s.raw);
    const what = `d=${c.duration} passes=${c.passes} B=${c.B} flags=${c.flags}${s.noClock ? ' NO_CLOCK' : ''} raw=${s.raw}`;
    try {
      const shows = got[i * 4] === 1;
      if (shows !== want.shows) throw new Error(`${what}: GPU shows ${shows}, CPU ${want.shows}`);
      if (!shows) return;
      const g = [got[i * 4 + 1] as number, got[i * 4 + 2] as number, passes[i * 4 + 3] as number];
      const read = (r: ReturnType<typeof at>) => [r.elapsed, r.phase, r.pass];
      const match = (a: readonly number[], w: readonly number[]) => {
        close(a[0] as number, w[0] as number, `${what} elapsed`);
        close(a[1] as number, w[1] as number, `${what} phase`);
        if (a[2] !== w[2]) throw new Error(`${what} pass: GPU ${a[2]}, CPU ${w[2]}`);
      };
      if (s.near) closeNearAll(g, (t) => read(at(t)), s.raw, what, match);
      else match(g, read(want));
    } catch (e) {
      failures++;
      if (errors.length < 20) errors.push((e as Error).message);
    }
  });
  if (failures > 0) throw new Error(`${failures}/${samples.length} wrong:\n${errors.join('\n')}`);
});

test('blits_clock saturates the pass after applying a subject offset', async (device) => {
  const input = new ArrayBuffer(4 * 2 * 4);
  const f = new Float32Array(input);
  const u = new Uint32Array(input);
  const cases = [
    [0x7fffffff, 2, 0x7fffffff],
    [0x7ffffffe, 2, 0x7fffffff],
    [-0x80000000, -2, -0x80000000],
    [0x7ffffffe, -2, 0x7ffffffc],
  ] as const;
  cases.forEach(([base, offset], i) => {
    u[i * 2] = passBits(base);
    f[i * 2 + 1] = offset;
  });
  const got = await run(
    device,
    input,
    2,
    2,
    `let c = blits_clock(ins[b + 1u], 0.0, 0.0, ${Flag.BEGINLESS}u, 0.0, 0.0, 0.0, 0.0, 1.0, 0.0, bitcast<i32>(ins[b]), 0i);
  let bits = bitcast<u32>(c.pass_index);
  outs[o] = f32(bits & 0xffffu);
  outs[o + 1u] = f32(bits >> 16u);`,
    new Float32Array(2),
    CLOCK_WGSL,
  );
  cases.forEach(([, , want], i) => {
    const pass = ((got[i * 2 + 1] as number) << 16) | (got[i * 2] as number);
    if (pass !== want) throw new Error(`case ${i}: GPU pass ${pass}, expected ${want}`);
  });
});

test('a rounded remainder does not carry a staggered subject over the seam', async (device) => {
  const got = await run(
    device,
    Float32Array.of(-0.000001, 0).buffer,
    1,
    2,
    `let c = blits_clock(ins[b], 0.0, 0.0, 0u, -100.0, 0.0, 0.0, 0.0, 100.0, 0.0, 1i, 0i);
      outs[o] = c.phase; outs[o + 1u] = f32(c.pass_index);`,
    new Float32Array(2),
    CLOCK_WGSL,
  );
  close(got[0] as number, 1, 'phase immediately before the seam');
  close(got[1] as number, 0, 'pass immediately before the seam');
  close(got[2] as number, 0, 'phase exactly at the seam');
  close(got[3] as number, 1, 'pass exactly at the seam');
});

test('clock residuals distinguish either side of a start, pass seam and span', async (device) => {
  const samples = [];
  for (const base of [0, 2_000_000])
    for (const edge of [0, 1000, 3000])
      for (const residual of [-0.00001, 0, 0.00001]) samples.push([edge - base, residual, base]);
  // The kernel reads its flags from the table; a literal's would let the compiler fold the residuals.
  const input = Float32Array.from(samples.flatMap((s) => [...s, 0]));
  const flags = new Uint32Array(input.buffer);
  for (let i = 0; i < samples.length; i++) flags[i * 4 + 3] = Flag.FINITE | Flag.HIDES_PAST;
  const got = await run(
    device,
    input.buffer,
    4,
    3,
    `let base = ins[b + 2u];
      let c = blits_clock(ins[b], ins[b + 1u], 0.0, bitcast<u32>(ins[b + 3u]), -base, 0.0, 3000.0 - base, 0.0, 1000.0, 0.0, i32(base / 1000.0), 2i);
      outs[o] = select(0.0, 1.0, c.shows);
      outs[o + 1u] = f32(c.pass_index);
      outs[o + 2u] = c.phase;`,
    new Float32Array(3),
    CLOCK_WGSL,
  );
  for (let i = 0; i < samples.length; i++) {
    const [shows, pass, phase] = [
      [0, 0, 0],
      [1, 0, 0],
      [1, 0, 0],
      [1, 0, 1],
      [1, 1, 0],
      [1, 1, 0],
      [1, 2, 1],
      [1, 2, 1],
      [0, 0, 0],
    ][i % 9] as [number, number, number];
    close(got[i * 3] as number, shows, `visibility at sample ${i}`);
    close(got[i * 3 + 1] as number, pass, `pass at sample ${i}`);
    close(got[i * 3 + 2] as number, phase, `phase at sample ${i}`);
  }
});

test('blits_diff keeps what its high part rounds away, and none past the f32 range', async (device) => {
  const cases = [
    // Rounding the high parts' difference loses 2^-24, which the low part keeps.
    { a: [1, 0], b: [-(2 ** -24), 0], want: [1, 2 ** -24] },
    { a: [3, 2 ** -30], b: [1, 0], want: [2, 2 ** -30] },
    { a: [MAX_F32, 0], b: [-MAX_F32, 0], past: 1 },
    { a: [-MAX_F32, 0], b: [MAX_F32, 0], past: -1 },
    // The high parts' difference still fits, and what it lost carries it over.
    { a: [MAX_F32, 2 ** 102], b: [-(2 ** 102), 0], past: 1 },
    { a: [-MAX_F32, -(2 ** 102)], b: [2 ** 102, 0], past: -1 },
  ];
  const got = await run(
    device,
    Float32Array.from(cases.flatMap(({ a, b }) => [...a, ...b, 0])).buffer,
    5,
    3,
    `let d = blits_diff(vec2f(ins[b], ins[b + 1u]), vec2f(ins[b + 2u], ins[b + 3u]), bitcast<u32>(ins[b + 4u]));
      outs[o] = d.x; outs[o + 1u] = d.y;
      outs[o + 2u] = select(0.0, sign(d.x), abs(d.x) > ${literal(MAX_F32)});`,
    new Float32Array(4),
    CLOCK_WGSL,
  );
  cases.forEach(({ want, past = 0 }, i) => {
    const [high, low, over] = got.subarray(i * 3, i * 3 + 3);
    const right =
      over === past && (want === undefined ? low === 0 : high === want[0] && low === want[1]);
    if (!right) throw new Error(`case ${i}: GPU ${high} and ${low}, past the range ${over}`);
  });
});

test('an indefinitely long staggered shader stays in its only pass', async (device) => {
  const subjects = [{ delay: 5 }, { delay: 15 }];
  const m = mix<{ delay: number }, { v: number }>(kit({ v: sum() }), {
    engine: gpu({ device }),
    name: 'infinite shader',
  });
  const p = shaderPatch<{ delay: number }, { v: number }>(Infinity, {
    wgsl: 'out.v = 1.0 + phase + f32(pass_index);',
    at: (phase) => ({ v: 1 + phase }),
    writes: ['v'],
  });
  m.sync(0);
  m.cue({ patch: p, subjects, stagger: (subject) => subject.delay });
  const side = gpuOf(m);
  side.subjects(subjects, () => ({}));
  side.channel('v');
  await side.ready;
  m.sync(100);
  const ch = side.channel('v');
  if (!ch) throw new Error('missing gpu value');
  const got = await readBack(device, ch.buffer, ch.offset, 8);
  for (const v of got) close(v, 1, 'unbounded phase and pass');
  m.close();
});

test('blits_fade_in matches fadeInAt', async (device) => {
  const eases: { name: string; curve: Curve | undefined; branchy: boolean }[] = [
    { name: 'linear', curve: undefined, branchy: false },
    { name: 'ease-in-out', curve: curve('ease-in-out'), branchy: false },
    { name: 'steps(4)', curve: curve({ steps: 4 } as Easing), branchy: true },
  ];
  const values = new Float32Array(eases.length * CURVE_WIDTH);
  eases.forEach((e, k) => {
    values.set(curveData(e.curve) as readonly number[], k * CURVE_WIDTH);
  });

  type Sample = { ease: number; fadeIn: number; end: number; shown: number };
  const samples: Sample[] = [];
  for (let ease = 0; ease < eases.length; ease++)
    for (const fadeIn of [1, 400])
      for (const shown of [0, 250]) {
        const ds = [0, fadeIn, ...around(fadeIn)];
        for (let d = -500; d <= 900; d += 5) ds.push(d);
        for (let d = -2; d <= 2; d += 0.125) ds.push(d);
        for (const d of ds) samples.push({ ease, fadeIn, shown, end: Math.fround(shown + d) });
      }

  samples.push({ ease: 1, fadeIn: 0, shown: 0, end: 5 });

  const IN = 4;
  const buf = new ArrayBuffer(samples.length * IN * 4);
  const f = new Float32Array(buf);
  const u = new Uint32Array(buf);
  samples.forEach((s, i) => {
    f[i * IN] = s.end;
    f[i * IN + 1] = s.shown;
    f[i * IN + 2] = s.fadeIn;
    u[i * IN + 3] = (eases[s.ease] as (typeof eases)[number]).curve ? s.ease * CURVE_WIDTH : NONE;
  });
  const got = await run(
    device,
    buf,
    IN,
    1,
    'outs[o] = blits_fade_in(vec2f(ins[b], 0.0), vec2f(ins[b + 1u], 0.0), vec2f(ins[b + 2u], 0.0), bitcast<u32>(ins[b + 3u]), bitcast<u32>(ins[b + 3u]) & 511u);',
    values,
    EASING_WGSL + CLOCK_WGSL + MOTION_EASING_WGSL + FADE_WGSL,
  );

  samples.forEach((s, i) => {
    const e = eases[s.ease] as (typeof eases)[number];
    const at = (end: number) => fadeInAt(s.fadeIn, null, e.curve, end, s.shown, null);
    const what = `${e.name} fade ${s.fadeIn} end-shown=${s.end - s.shown}`;
    const g = got[i] as number;
    const q = ((s.end - s.shown) / s.fadeIn) * 4;
    if (e.branchy && Math.abs(q - Math.round(q)) < 1e-6) closeNear(g, at, s.end, what);
    else close(g, at(s.end), what);
  });
});

test('blits_take shows a voice with no delays only where its row says it shows', async (device) => {
  const ins = new ArrayBuffer(2 * ROW * 4);
  const bits = new Uint32Array(ins);
  const f = new Float32Array(ins);
  for (const [k, flags] of [0, Flag.SHOWS].entries()) {
    const o = k * ROW;
    for (const none of [Col.MASK, Col.DELAYS, Col.WEIGHTS]) bits[o + none] = NONE;
    bits[o + Col.FLAGS] = flags;
    f[o + Col.WEIGHT] = 0.5;
    f[o + Col.PHASE] = 0.25;
  }
  const got = await dispatchRows(device, {
    ins,
    width: ROW,
    name: 'table',
    out: 3,
    lib: `var<private> persub: array<f32, 1>;\n${EASING_WGSL}${CLOCK_WGSL}${MOTION_EASING_WGSL}${FADE_WGSL}${TAKE_WGSL}`,
    call: 'let t = blits_take(b, 0u); outs[o] = select(0.0, 1.0, t.shows); outs[o + 1u] = t.w; outs[o + 2u] = t.phase;',
  });
  if ([...got].join() !== '0,0,0,1,0.5,0.25') throw new Error(`GPU ${[...got]}`);
});

test('staggered fades use the split clock at steps and jumping points', async (device) => {
  const authored = shaderPatch<{ delay: number }, { x: number }>(1000, {
    wgsl: 'out.x = 1.0;',
    at: () => ({ x: 1 }),
    writes: ['x'],
  });
  const delays = [{ delay: 5.0000001 }, { delay: 5 }, { delay: 4.9999999 }];
  for (const ease of [
    { steps: 2 },
    {
      linear: [
        [0, 0],
        [0, 0.5],
        [0.5, 0.5],
        [1, 1],
      ],
    },
  ] satisfies Easing[]) {
    for (const hold of [false, true]) {
      const make = (engine?: ReturnType<typeof gpu>) => {
        const m = mix<{ delay: number }, { x: number }>(kit({ x: sum() }), { engine });
        m.sync(0);
        const voice = m.cue({
          patch: authored,
          subjects: delays,
          stagger: ({ delay }) => delay,
          fade: { in: 50, ease },
          loop: true,
        });
        m.sync(30);
        if (hold) voice.fade({ over: 1e6 });
        return m;
      };
      const cpu = make();
      const m = make(gpu({ device }));
      const side = gpuOf(m);
      side.subjects(delays, () => ({}));
      side.channel('x');
      await side.ready;
      if (hold) {
        cpu.sync(40);
        m.sync(40);
      }
      const ch = side.channel('x');
      if (ch === null) throw new Error('staggered fade did not fold on the GPU');
      const got = await readBack(device, ch.buffer, ch.offset, delays.length * 4);
      delays.forEach((subject, i) => {
        close(got[i] as number, cpu.probe(subject).x, `delay ${subject.delay}, held ${hold}`);
      });
      cpu.close();
      m.close();
    }
  }
});
