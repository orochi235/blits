import { CURVE_WIDTH, CURVES } from '../../values/motion/easing/easing.js';
import { type ChannelLookup, cachedRunner, type Runner } from '../runner.js';
import { type ChannelCode, freeTravel, helpersOf, lerpWgsl } from '../wgsl/channels.js';
import { EASING_WGSL } from '../wgsl/easing.js';
import { literal } from '../wgsl/literal.js';

/** Selects a stop or eases between two stops on the voice's own clock. */
const KEYS_WGSL = /* wgsl */ `
fn blits_keys_ease(at: u32, a: f32, b: f32, p: f32) -> f32 {
  let kind = u32(values[at]);
  if (kind == ${CURVES.points}u) { return blits_ease_points(at, p); }
  let u = (p - a) / (b - a);
  if (kind == ${CURVES.steps}u) {
    let n = u32(values[at + 1u]);
    let jumps = f32(n) + values[at + 3u];
    let edges = at + u32(values[at + 4u]);
    var k = min(n - 1u, u32(u * f32(n)));
    if (k + 1u < n && p >= values[edges + k]) { k += 1u; }
    else if (k > 0u && p < values[edges + k - 1u]) { k -= 1u; }
    return min(jumps, f32(k) + values[at + 2u]) / jumps;
  }
  return blits_ease(at, u);
}

fn blits_keys_angle(offset: f32, turn: f32) -> f32 {
  let half = turn * 0.5;
  var local = offset;
  if (abs(local) >= turn) { local = local % turn; }
  let below = half - max(half * 0.0000002384185791015625, 1.401298464324817e-45);
  return select(local - half, min(half + local, below), local < 0.0);
}

fn blits_keys_locate(s: u32, stride: u32, n: u32, p: f32) -> u32 {
  if (p >= values[s + (n - 1u) * stride]) { return n; }
  if (p <= values[s]) { return 0u; }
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
  const angle = code.keyTurn;
  const stride = v + w + Number(direction) + (angle === undefined ? 0 : 2 * w);
  const sense = `values[b0 + ${v + w}u]`;
  const interp =
    code.keyHue === 'free'
      ? `kv = ${freeTravel('ka', 'kb', 'ke', sense, code.addTravel === true)};`
      : code.keyHue === 'held'
        ? `kv = blits_lerp_lch(ka, kb, ke, ${sense});`
        : angle !== undefined
          ? `for (var a = 0u; a < ${w}u; a++) {
              let offset = b0 + ${v + w}u + 2u * a;
              let d = mix(values[offset], values[offset + 1u], ke);
              kv[a] = select(blits_keys_angle(d, ${literal(angle)}), kb[a], ke == 1.0);
            }`
          : lerpWgsl(code, w, 'kv', 'ka', 'kb', 'ke');
  return [
    '{',
    'let floor = values[t];',
    'let p = select(max(floor, phase), select(0.0, 1.0, phase >= 1.0), floor >= 1.0);',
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
    'let ke = blits_keys_ease(b0 + 1u, values[a0], values[b0], p);',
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
    wgsl: ['var t = blits_base;', ...writes.map((n, k) => track(n, codes[k] as ChannelCode))].join(
      ' ',
    ),
    writes,
    fields: [],
  }));
}
