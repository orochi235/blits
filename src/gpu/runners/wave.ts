import { cycleAt, type WaveShape, wavePlanOf } from '../../values/motion/easing/wave.js';
import { type ChannelLookup, cachedRunner, type Packed, type Runner } from '../runner.js';

/** Each shape as `waveAt` in `wave.ts` gives it at `u`, 0 to 1 through its cycle. */
const SHAPES: Record<WaveShape, string> = {
  sine: 'sin(6.2831853 * u)',
  triangle: 'select(select(4.0 * u - 4.0, 2.0 - 4.0 * u, u < 0.75), 4.0 * u, u < 0.25)',
  saw: 'select(2.0 * u - 2.0, 2.0 * u, u < 0.5)',
  square: 'select(-1.0, 1.0, u < 0.5)',
};
const SNAP_NOISE = 4.76837158203125e-7;
const NUMBERS = Object.keys(SHAPES) as WaveShape[];

/** `waveAt` in `wave.ts`, with the shape as its place in `SHAPES`. */
const HELPERS = `fn blits_wave_cycle(travel: f32, start: f32) -> f32 {
  let position = fract(travel) + start;
  let quarter = round(position * 4.0) * 0.25;
  let noise = ${SNAP_NOISE} * (abs(travel) + abs(start));
  return select(position, quarter, abs(position - quarter) <= noise);
}
fn blits_wave_at(shape: f32, x: f32) -> f32 {
  let u = x - floor(x);
  switch u32(shape) {
    ${NUMBERS.map((shape, i) => `case ${i}u: { return ${SHAPES[shape]}; }`).join('\n    ')}
    default: { return 0.0; }
  }
}`;

/** One runner per set of channels written, since the kernel needs each output's name. */
function runnerFor(channels: ChannelLookup, writes: readonly string[]): Runner {
  return cachedRunner(channels, `wave:${writes.join(',')}`, () => ({
    helpers: HELPERS,
    wgsl: [
      'let unit = blits_wave_at(values[blits_base], blits_wave_cycle(phase * values[blits_base + 1u], values[blits_base + 2u]));',
      ...writes.map(
        (n, k) =>
          `out.${n} = values[blits_base + ${4 + 2 * k}u] + values[blits_base + ${3 + 2 * k}u] * unit;`,
      ),
    ].join(' '),
    writes,
    fields: [],
  }));
}

/** A `wave` patch's runner and numbers: shape, cycles, start, then each channel's depth and rest. */
export function wavePack(patch: object, channels: ChannelLookup): Packed | undefined {
  const plan = wavePlanOf(patch);
  if (plan === undefined) return undefined;
  const start = plan.start - Math.floor(plan.start);
  const packed = Math.fround(start);
  if (plan.shape === 'square' || plan.shape === 'saw') {
    const half = (u: number) => u - Math.floor(u) >= 0.5;
    const quarter = Math.round(packed * 4) / 4;
    const snapped =
      Math.abs(packed - quarter) <= Math.fround(SNAP_NOISE * packed) ? quarter : packed;
    const cpu = cycleAt(plan, 0);
    const gpu = snapped;
    // A saw stays continuous at the wrap. Its jump is at the middle of the cycle.
    const crosses =
      plan.shape === 'square'
        ? half(cpu) !== half(gpu)
        : Math.abs(cpu - Math.floor(cpu) - (gpu - Math.floor(gpu))) > 0.5
          ? false
          : half(cpu) !== half(gpu);
    if (crosses) return { why: 'its initial phase rounds across a wave discontinuity' };
  }
  const writes = [...plan.writes].sort();
  const indexes = new Map(plan.writes.map((name, i) => [name, i]));
  const values = Float32Array.from([
    NUMBERS.indexOf(plan.shape),
    plan.cycles,
    packed,
    ...writes.flatMap((name) => {
      const k = indexes.get(name) as number;
      return [plan.depths[k] as number, plan.rests[k] as number];
    }),
  ]);
  for (const value of values)
    if (!Number.isFinite(value)) return { why: 'its wave values exceed the finite f32 range' };
  return { runner: runnerFor(channels, writes), values };
}
