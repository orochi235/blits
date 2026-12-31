import { foldsInto, orderedLayers, vouch } from '../../engine/fold/channels.js';
import { shared } from '../../shared.js';
import type { Channel, Resting } from '../../types.js';
import { warnOnce } from '../../warn.js';
import { type BlendRule, asColor as freeColor } from './blend-modes.js';
import { type Arithmetic, arithmeticOf } from './extremes.js';
import { clippedOf, fromLinear, labOf, linearByte } from './oklab.js';
import { BY_TAG, type OrderedMode, STACKED, type Stacked } from './stack-blends.js';

export type { OrderedMode } from './stack-blends.js';
export { ordered } from './stack-blends.js';

/**
 * What an ordered mode's rule takes.
 *
 * @category channel
 */
export interface StackOptions {
  /**
   * How many layers a subject's pose holds. Budget one per voice, or as many as its pose holds
   * when it writes a pose an ordered mode already folded. A role takes one for all its members.
   * Past this many, a layer is left off, with a warning outside production.
   * Default 4. The pose must fit in a JavaScript array.
   */
  layers?: number;
}

/**
 * An ordered blend mode, as `overlay()` and the rest give it, for {@link color} or {@link ink} to
 * take. It is no channel: a number has no base to lay a layer over, so no kit holds one bare.
 *
 * @category channel
 */
export interface OrderedRule {
  readonly kind: OrderedMode;
}

const LAYERS = 4;
const MAX_LAYERS = Math.floor((2 ** 32 - 1 - 2) / 4);

/** Every blend-mode color channel's rule; `blendRuleOf` reads it. */
export const blends = shared<object, BlendRule & { arithmetic?: Arithmetic }>('blend-rule@1');

/** Each rule's layer count, where it was given one. */
const capacities = shared<object, number>('stack-capacity@1');

/**
 * The mode a stack was folded by, or undefined for any other value. A stack is
 * `[tag, n, r, g, b, α, …]`: its mode's tag, how many layers it holds, then room for a fixed number
 * of layers, the first `n` laid in voice order, each linear sRGB with its opacity, and the rest at
 * opacity 0. No other color value starts with a negative number.
 */
function stackOf(pose: ArrayLike<number>, at = 0, width = pose.length): Stacked | undefined {
  const t = pose[at] ?? 0;
  const n = pose[at + 1] ?? -1;
  return t < 0 && width % 4 === 2 && Number.isInteger(n) && n >= 0 && n <= (width - 2) / 4
    ? BY_TAG[-6 - t]
    : undefined;
}

/** An empty stack with room for `layers`, its mode `tag`. */
function empty(tag: number, layers: number): number[] {
  const out = [tag, 0];
  for (let i = 0; i < 4 * layers; i++) out.push(0);
  return out;
}

/** The diagnostic shared by CPU folding and GPU overflow readback. */
export function stackOverflow(rule: object, layers: number): void {
  warnOnce(
    rule,
    `a stack of ${layers} layers left one off; give the rule more, as overlay({ layers })`,
    'stack overflow',
  );
}

/** Lays one layer on top of `into`, or leaves it off where `into` is full. */
function push(into: number[], r: number, g: number, b: number, a: number, full: object): void {
  const n = into[1] as number;
  const at = 2 + 4 * n;
  if (at >= into.length) {
    stackOverflow(full, (into.length - 2) / 4);
    return;
  }
  into[1] = n + 1;
  into[at] = r;
  into[at + 1] = g;
  into[at + 2] = b;
  into[at + 3] = a;
}

/**
 * Lays `v` at weight `w` on top of the stack `into`. A stack's layers go on in their order, each
 * opacity times `w`; any other `v` is an OKLab contribution `[c·L, c·a, c·b, c]`, one layer at
 * opacity `w·c`, `c` capped at 1. A layer with no opacity is left off.
 */
function layOn(into: number[], v: ArrayLike<number>, w: number, full: object): number[] {
  if (!(w > 0)) return into;
  if (stackOf(v) !== undefined) {
    const end = 2 + 4 * (v[1] as number);
    for (let i = 2; i < end; i += 4) {
      const a = (v[i + 3] as number) * w;
      if (a > 0) push(into, v[i] as number, v[i + 1] as number, v[i + 2] as number, a, full);
    }
    return into;
  }
  v = freeColor(v as number[]);
  const cov = v[3] ?? 0;
  const a = w * Math.min(cov, 1);
  if (!(a > 0)) return into;
  const rgb = clippedOf(v, cov);
  push(into, rgb[0] as number, rgb[1] as number, rgb[2] as number, a, full);
  return into;
}

/**
 * A value as an OKLab contribution: a stack becomes its layers' average in OKLab, each weighted by
 * its opacity, at the coverage their opacities add up to, capped at 1. One layer is itself.
 */
/** Whether a packed motion holds whole layers here, beyond its compact color axes. */
export const hasStack = (v: ArrayLike<number>, at: number, width: number): boolean =>
  (v[at] ?? 0) < 0 && (v[at + 5] ?? 0) > 0 && stackOf(v, at, width) !== undefined;

export function stackColor(
  v: ArrayLike<number>,
  at = 0,
  width = v.length,
  out?: number[],
): number[] | undefined {
  if (stackOf(v, at, width) === undefined) return undefined;
  out ??= [0, 0, 0, 0];
  let L = 0;
  let A = 0;
  let B = 0;
  let total = 0;
  const end = at + 2 + 4 * (v[at + 1] as number);
  for (let i = at + 2; i < end; i += 4) {
    const a = v[i + 3] as number;
    const lab = labOf(v[i] as number, v[i + 1] as number, v[i + 2] as number);
    L += a * (lab[0] as number);
    A += a * (lab[1] as number);
    B += a * (lab[2] as number);
    total += a;
  }
  const alpha = total > 0 ? Math.min(total, 1) : 0;
  const k = alpha === 0 ? 0 : alpha / total;
  out[0] = L * k;
  out[1] = A * k;
  out[2] = B * k;
  out[3] = alpha;
  return out;
}

/** Converts a stored stack and its tangent to a compact premultiplied color, padded in place. */
export function prepareStackMotion(
  width: number,
  values: number[],
  at: number,
  velocity?: number[],
  stored = values,
): void {
  if (!((values[at] as number) < 0)) return;
  const stack = values.slice(at, at + width);
  const color = stackColor(stack);
  if (color === undefined) return;
  if (velocity !== undefined) {
    let peak = 0;
    let opacity = 0;
    let opacityRate = 0;
    const end = 2 + 4 * (stack[1] as number);
    for (let i = 2; i < end; i++) peak = Math.max(peak, Math.abs(velocity[at + i] as number));
    for (let i = 5; i < end; i += 4) {
      opacity += stack[i] as number;
      opacityRate += velocity[at + i] as number;
    }
    if (peak > 0) {
      // The stack header is metadata. Differentiate the layer components and their opacities.
      const step = 1e-5 / Math.max(1, peak);
      const forward = opacity + 2 * step * opacityRate;
      // Approach the cap from the starting side. At the cap itself, use the forward tangent.
      const h =
        (opacity < 1 && forward >= 1) || (opacity > 1 && forward <= 1)
          ? -Math.min(step, opacity / (4 * Math.abs(opacityRate)))
          : step;
      for (let i = 2; i < end; i++)
        stack[i] = (stack[i] as number) + h * (velocity[at + i] as number);
      const next = stackColor(stack) as number[];
      for (let i = 2; i < end; i++)
        stack[i] = (stack[i] as number) + h * (velocity[at + i] as number);
      const later = stackColor(stack) as number[];
      for (let i = 0; i < 4; i++)
        velocity[at + i] =
          (4 * (next[i] as number) - (later[i] as number) - 3 * (color[i] as number)) / (2 * h);
    } else velocity.fill(0, at, at + 4);
    velocity.fill(0, at + 4, at + width);
  }
  for (let i = 0; i < 4; i++) values[at + i] = color[i] as number;
  values.fill(0, at + 4, at + width);
  if (stored !== values && (stack[1] as number) < 2)
    for (let i = at; i < at + width; i++) stored[i] = values[i] as number;
}

/** A stock ordered role travels in OKLab, clipping only when its final contribution is folded. */
const roleTravel = shared<object, Channel<number[]>['lerp']>('stack-role-travel@1');

/** A role's first value for an ordered mode: a stack of several layers as the one color they average. */
const oneColor = (v: ArrayLike<number>): ArrayLike<number> =>
  (v[1] as number) > 1 ? (stackColor(v) ?? v) : v;

/**
 * How a role takes its members on a stock ordered channel, the first and each after it, so that it
 * lays one layer for them all; undefined for any other channel.
 */
export function orderedRole(channel: Channel<unknown>):
  | {
      readonly first: (value: ArrayLike<number>) => ArrayLike<number>;
      readonly travel?: Channel<number[]>['lerp'] | undefined;
    }
  | undefined {
  const rule = blends.get(channel);
  if (rule?.kind !== 'stack') return undefined;
  const stock = roleTravel.get(channel);
  return {
    first: oneColor,
    travel: (a, b, u) =>
      stock !== undefined && channel.lerp === rule.arithmetic?.lerp
        ? stock(a, b, u)
        : (oneColor((channel as Channel<number[]>).lerp(a, b, u)) as number[]),
  };
}

/**
 * A color channel stacking by an ordered mode, `rule` the one its author gave, a value traveling
 * between two colors by `lerp`. Its pose has room for the rule's layers, so it runs on lanes; a
 * travel's value is a stack of one layer, the colors at its ends traveled between, and at either
 * end the layers that end holds. Keys starting from a multilayer stack snap to its blended single
 * layer as soon as they start moving.
 */
export function stacking(
  mode: OrderedMode,
  kind: string,
  lerp: Channel<number[]>['lerp'],
  rule: Channel<unknown>,
  round: boolean,
): Resting<number[]> {
  const tag = STACKED[mode].tag;
  const layers =
    (rule as { [orderedLayers]?: number })[orderedLayers] ?? capacities.get(rule) ?? LAYERS;
  const full: BlendRule = { kind: 'stack', tag, layers, round };
  const lay = (into: number[], v: number[], w: number) => layOn(into, v, w, full);
  const travel: Channel<number[]>['lerp'] = (a, b, u) => lerp(freeColor(a), freeColor(b), u);
  const channel: Resting<number[]> = {
    kind: layers === LAYERS ? kind : `${kind.slice(0, -1)}, ${layers})`,
    rest: empty(tag, layers),
    merge: (a, b) => lay(lay(empty(tag, layers), a, 1), b, 1),
    scale: (v, w) => lay(empty(tag, layers), v, w),
    fold: (into, v, w) => {
      if (into[0] === tag && into.length === 2 + 4 * layers) return lay(into, v, w);
      const base = lay(lay(empty(tag, layers), into, 1), v, w);
      into.length = base.length;
      for (let i = 0; i < base.length; i++) into[i] = base[i] as number;
      return into;
    },
    lerp: (a, b, u) => lay(empty(tag, layers), u === 0 ? a : u === 1 ? b : travel(a, b, u), 1),
  };
  vouch(channel, { op: 'own', axes: 2 + 4 * layers });
  foldsInto(channel);
  blends.set(channel, Object.assign(full, { arithmetic: arithmeticOf(channel) }));
  roleTravel.set(channel, travel);
  return channel;
}

const WHOLE = [0, 0, 0];

/**
 * A stack laid over `under` as 0xrrggbb, bottom layer first, or undefined for any other pose.
 * With `rgb`, it lies over the linear sRGB there instead, in place and unclipped, and gives 0.
 */
export function stackHex(
  pose: ArrayLike<number>,
  under: number,
  rgb?: number[],
): number | undefined {
  const m = stackOf(pose);
  if (m === undefined) return undefined;
  const end = 2 + 4 * (pose[1] as number);
  if (end === 2) return under;
  let r = rgb === undefined ? linearByte((under >> 16) & 0xff) : (rgb[0] as number);
  let g = rgb === undefined ? linearByte((under >> 8) & 0xff) : (rgb[1] as number);
  let b = rgb === undefined ? linearByte(under & 0xff) : (rgb[2] as number);
  const axis = m.axis;
  for (let i = 2; i < end; i += 4) {
    const a = pose[i + 3] as number;
    const s0 = pose[i] as number;
    const s1 = pose[i + 1] as number;
    const s2 = pose[i + 2] as number;
    if (axis !== undefined) {
      r += (axis(r, s0) - r) * a;
      g += (axis(g, s1) - g) * a;
      b += (axis(b, s2) - b) * a;
    } else {
      WHOLE[0] = r;
      WHOLE[1] = g;
      WHOLE[2] = b;
      (m.whole as NonNullable<Stacked['whole']>)(WHOLE, s0, s1, s2);
      r += ((WHOLE[0] as number) - r) * a;
      g += ((WHOLE[1] as number) - g) * a;
      b += ((WHOLE[2] as number) - b) * a;
    }
  }
  if (rgb === undefined) return fromLinear(r, g, b);
  rgb[0] = r;
  rgb[1] = g;
  rgb[2] = b;
  return 0;
}

/**
 * A stack as one CSS `oklab()` color: its layers' average, their opacities summed and capped as
 * the alpha. For ordered compositing, draw the colors from `layersOf` separately with the stack
 * mode. Undefined for any other pose.
 */
export function stackCss(pose: ArrayLike<number>): string | undefined {
  const c = stackColor(pose);
  if (c === undefined) return undefined;
  const w = c[3] as number;
  if (!(w > 0)) return 'oklab(0 0 0 / 0)';
  return `oklab(${(c[0] as number) / w} ${(c[1] as number) / w} ${(c[2] as number) / w} / ${w})`;
}

/**
 * An ordered blend mode's layers as CSS colors, bottom first: each voice's color in linear sRGB at
 * its opacity, before any is laid on what is under it. Undefined for a pose no ordered mode made.
 *
 * @category channel
 */
export function layersOf(pose: ArrayLike<number>): string[] | undefined {
  if (stackOf(pose) === undefined) return undefined;
  const out: string[] = [];
  const end = 2 + 4 * (pose[1] as number);
  for (let i = 2; i < end; i += 4)
    out.push(`color(srgb-linear ${pose[i]} ${pose[i + 1]} ${pose[i + 2]} / ${pose[i + 3]})`);
  return out;
}

/**
 * A stack's CSS `mix-blend-mode`, or undefined for any other pose. A mode CSS lacks gives `normal`,
 * with a warning once per mode outside production, since a page laying it by CSS draws it wrong.
 */
export function stackMode(pose: ArrayLike<number>): string | undefined {
  const s = stackOf(pose);
  if (s?.css === 'normal') {
    const name = Object.keys(STACKED).find((k) => STACKED[k as OrderedMode] === s);
    warnOnce(
      s,
      `CSS has no mix-blend-mode for ${name}(), so blendMode gives normal and a browser will not lay it as toHex does; draw it with toHex`,
      'no CSS mode',
    );
  }
  return s?.css;
}

/** A rule for `color` or `ink`, carrying its layer budget with it. */
export function rule(mode: OrderedMode, opts: StackOptions | undefined): OrderedRule {
  const layers = opts?.layers;
  if (layers !== undefined && !(Number.isInteger(layers) && layers >= 1 && layers <= MAX_LAYERS))
    throw new RangeError(
      `${mode}() takes a whole number of layers between 1 and ${MAX_LAYERS}, not ${layers}`,
    );
  const rule = { kind: mode, [orderedLayers]: layers };
  if (layers !== undefined) capacities.set(rule, layers);
  return rule;
}
