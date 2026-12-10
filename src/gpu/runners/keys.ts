import { CURVE_WIDTH } from '../../values/motion/easing/easing.js';
import { type ChannelLookup, cachedRunner, type Runner } from '../runner.js';
import { type ChannelCode, freeTravel, helpersOf, lerpWgsl } from '../wgsl/channels.js';
import { EASING_WGSL } from '../wgsl/easing.js';

/** `shift` and `locate` in `patch.ts`; `locate` gives 0 where the CPU's gives -1. */
const KEYS_WGSL = /* wgsl */ `
fn blits_keys_shift(delay: f32, phase: f32, duration: f32) -> f32 {
  if (delay == 0.0 || duration == 0.0) { return phase; }
  if (delay >= duration) { return select(0.0, 1.0, phase >= 1.0); }
  return max(0.0, (phase * duration - delay) / (duration - delay));
}

fn blits_keys_locate(s: u32, stride: u32, n: u32, p: f32) -> u32 {
  if (p <= values[s]) { return 0u; }
  if (p >= values[s + (n - 1u) * stride]) { return n; }
  var lo = 1u;
  var hi = n - 1u;
  while (lo < hi) {
    let mid = (lo + hi) >> 1u;
    if (values[s + mid * stride] >= p) { hi = mid; } else { lo = mid + 1u; }
  }
  return lo;
}
`;

/** How many numbers a voice's value for a channel of `code` takes. */
export const widthOf = (code: ChannelCode) => code.input ?? code.axes;

/** One track's WGSL: reads it at the phase into `kv`, sets `out.<name>`, and moves `t` past it. */
function track(name: string, code: ChannelCode): string {
  const w = widthOf(code);
  const v = 1 + CURVE_WIDTH;
  const direction = code.keyHue !== undefined;
  const angle = code.keyTurn !== undefined;
  const stride = v + w + Number(direction) + (angle ? w : 0);
  const sense = `values[b0 + ${v + w}u]`;
  const interp =
    code.keyHue === 'free'
      ? `kv = ${freeTravel('ka', 'kb', 'ke', sense, code.addTravel === true)};`
      : code.keyHue === 'held'
        ? `kv = blits_lerp_lch_held(ka, kb, ke, ${sense});`
        : angle
          ? `for (var a = 0u; a < ${w}u; a++) { kv[a] = select(mix(ka[a], values[b0 + ${v + w}u + a], ke), kb[a], ke == 1.0); }`
          : lerpWgsl(code, w, 'kv', 'ka', 'kb', 'ke');
  return [
    '{',
    'let p = blits_keys_shift(values[t], phase, dur);',
    'let n = u32(values[t + 1u]);',
    'let s = t + 2u;',
    `var kv: array<f32, ${w}>;`,
    `let lo = blits_keys_locate(s, ${stride}u, n, p);`,
    `if (lo == 0u || lo >= n || p == values[s + lo * ${stride}u]) {`,
    `let at = s + min(lo, n - 1u) * ${stride}u + ${v}u;`,
    `for (var j = 0u; j < ${w}u; j++) { kv[j] = values[at + j]; }`,
    '} else {',
    `let a0 = s + (lo - 1u) * ${stride}u;`,
    `let b0 = s + lo * ${stride}u;`,
    'let ke = blits_ease(b0 + 1u, (p - values[a0]) / (values[b0] - values[a0]));',
    `var ka: array<f32, ${w}>;`,
    `var kb: array<f32, ${w}>;`,
    `for (var j = 0u; j < ${w}u; j++) { ka[j] = values[a0 + ${v}u + j]; kb[j] = values[b0 + ${v}u + j]; }`,
    interp,
    ...(code.ordered === undefined ? [] : ['kv = blits_store_layer(kv);']),
    '}',
    `out.${name} = ${w === 1 ? 'kv[0]' : 'kv'};`,
    `t = s + n * ${stride}u;`,
    '}',
  ].join(' ');
}

/** The runner for keys, with channels and their WGSL in the same sorted order as the packed tracks. */
export function keysRunner(
  channels: ChannelLookup,
  writes: readonly string[],
  codes: readonly ChannelCode[],
): Runner {
  return cachedRunner(channels, `keys:${writes.join(',')}`, () => ({
    helpers: [EASING_WGSL, KEYS_WGSL, ...codes.flatMap((c) => helpersOf(c.helpers))],
    wgsl: [
      'let dur = values[blits_base];',
      'var t = blits_base + 1u;',
      ...writes.map((n, k) => track(n, codes[k] as ChannelCode)),
    ].join(' '),
    writes,
    fields: [],
  }));
}
