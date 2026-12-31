import {
  doubles,
  foldsInto,
  lerpNumber,
  max,
  mul,
  sum,
  times,
  vouch,
} from '../../engine/fold/channels.js';
import type { Channel, Resting } from '../../types.js';
import { arithmeticOf, min, noteExtreme, sameArithmetic } from './extremes.js';
import { heldChroma } from './lch.js';
import { clippedOf, fromLinear, labOf, linearByte, linearOf } from './oklab.js';
import {
  blends,
  type OrderedMode,
  ordered,
  stackColor,
  stackCss,
  stackHex,
  stacking,
  stackMode,
} from './stacked-modes.js';

/**
 * How a color channel's voices lay over what is under them, in linear sRGB.
 *
 * @category channel
 */
export type BlendMode = 'multiply' | 'screen' | 'add' | 'lighten' | 'darken' | OrderedMode;

/** The modes that fold the same in any order, so a pose holds the one layer they add up to. */
export type FreeMode = Exclude<BlendMode, OrderedMode>;

/**
 * A mode's fold. Each voice's layer becomes, per axis, `x = α·c`, or `α·(1 - c)` where `invert`,
 * α its opacity; the pose folds every `x` by `op`, starting from 0, and the layer it stands for is
 * the pose, or `1 - pose` where `invert`. The pose's fourth number is `tag`.
 */
export interface Mode {
  tag: number;
  invert: boolean;
  op: 'screen' | 'sum' | 'max';
  /** The CSS `mix-blend-mode` that lays the layer over what is under it. */
  css: string;
}

export const MODES: Record<FreeMode, Mode> = {
  multiply: { tag: -1, invert: true, op: 'screen', css: 'multiply' },
  screen: { tag: -2, invert: false, op: 'screen', css: 'screen' },
  add: { tag: -3, invert: false, op: 'sum', css: 'plus-lighter' },
  lighten: { tag: -4, invert: false, op: 'max', css: 'lighten' },
  darken: { tag: -5, invert: true, op: 'max', css: 'darken' },
};
const BY_TAG = [undefined, MODES.multiply, MODES.screen, MODES.add, MODES.lighten, MODES.darken];

/** The mode a merge rule names, if it names one. */
export function modeOf(of: Channel<unknown>): BlendMode | undefined {
  const kind = of.kind;
  if (kind === undefined) return undefined;
  return Object.hasOwn(MODES, kind) || ordered(kind) ? (kind as BlendMode) : undefined;
}

/** Fractional add tags carry coverage. The exact add tag is still opaque. */
export const ADD_ALPHA_BASE = -3.5;
const partialAdd = (tag: number): boolean => tag >= ADD_ALPHA_BASE && tag < MODES.add.tag;
const freeMode = (tag: number): Mode | undefined =>
  BY_TAG[-tag] ?? (partialAdd(tag) ? MODES.add : undefined);

const coverage = (tag: number): number => (partialAdd(tag) ? (tag - ADD_ALPHA_BASE) * 2 : 1);

/** The mode a pose was folded by, or undefined for any other value. */
function modeAt(pose: ArrayLike<number>, at: number, tag: number): Mode | undefined {
  const mode = pose.length - at >= 4 ? freeMode(tag) : undefined;
  if (mode === undefined) return undefined;
  const x = pose[at] as number;
  const y = pose[at + 1] as number;
  const z = pose[at + 2] as number;
  return x >= 0 && y >= 0 && z >= 0 && !Object.is(x, -0) && !Object.is(y, -0) && !Object.is(z, -0)
    ? mode
    : undefined;
}

function tagged(pose: ArrayLike<number>): Mode | undefined {
  return pose.length === 4 ? modeAt(pose, 0, pose[3] ?? 0) : undefined;
}

export function isFreeLayer(pose: ArrayLike<number>, at = 0, tag = pose[at + 3] ?? 0): boolean {
  return modeAt(pose, at, tag) !== undefined;
}

/** A stock number channel under a blend mode's name, vouched for as the stock one is. */
function renamed(base: Resting<number>, kind: string, op: 'sum' | 'mul' | 'max'): Resting<number> {
  const channel: Resting<number> = { ...base, kind };
  vouch(channel, { op, axes: 1 });
  return channel;
}

const screened = (a: number, b: number): number => (a === 1 || b === 1 ? 1 : a + b - a * b);

/**
 * A number laid over another by multiply: contributions multiply, resting at 1, and a weight is a
 * layer's opacity, fading it toward 1. In `color(multiply())`, light through stacked filters.
 *
 * @category channel
 */
export function multiply(): Resting<number> {
  return renamed(mul(), 'multiply', 'mul');
}

/**
 * A number laid over another by screen, `a + b - a·b`, resting at 0; a weight is a layer's
 * opacity. In `color(screen())`, stacked projectors: it only lightens, and never past white.
 *
 * @category channel
 */
export function screen(): Resting<number> {
  const channel: Resting<number> = {
    kind: 'screen',
    rest: 0,
    merge: screened,
    scale: times,
    lerp: lerpNumber,
  };
  noteExtreme(channel, { op: 'screen' });
  return channel;
}

/**
 * Numbers that add, resting at 0, a weight a layer's opacity. In `color(add())`, light added to
 * light, clipped at white; `color()` itself averages instead.
 *
 * @category channel
 */
export function add(): Resting<number> {
  return renamed(sum(), 'add', 'sum');
}

/**
 * The largest number wins, resting at 0, a weight scaling a layer toward 0 first. In
 * `color(lighten())`, each axis takes its lightest layer.
 *
 * @category channel
 */
export function lighten(): Resting<number> {
  return renamed(max(), 'lighten', 'max');
}

/**
 * The smallest number wins, resting at 1, a weight fading a layer toward 1 first. In
 * `color(darken())`, each axis takes its darkest layer.
 *
 * @category channel
 */
export function darken(): Resting<number> {
  const channel: Resting<number> = { ...min(), kind: 'darken' };
  noteExtreme(channel, { op: 'min', top: 1 });
  return channel;
}

/**
 * Folds `v` at weight `w` into the pose `into`. A tagged `v` is a pose, the one layer its voices
 * add up to at full opacity; any other is an OKLab contribution `[w·L, w·a, w·b, w]`.
 */
function foldInto(m: Mode, into: number[], v: ArrayLike<number>, w: number): number[] {
  if (!(w > 0)) return into;
  let x0: number;
  let x1: number;
  let x2: number;
  const source = tagged(v);
  if (source !== undefined) {
    const flip = source.invert !== m.invert;
    const cov = source === MODES.add ? coverage(v[3] as number) : 1;
    if (!(cov > 0)) return into;
    const axis = (a: number): number => {
      const x = v[a] as number;
      const clamped = Math.min(cov, Math.max(0, x));
      return w * (flip ? cov - clamped : m.op === 'sum' ? x : clamped);
    };
    x0 = axis(0);
    x1 = axis(1);
    x2 = axis(2);
  } else {
    v = stackColor(v) ?? inkColor(v) ?? v;
    const cov = v[3] ?? 0;
    if (!(cov > 0)) return into;
    const rgb = clippedOf(v, cov);
    const a = w * (cov < 1 ? cov : 1);
    const r = rgb[0] as number;
    const g = rgb[1] as number;
    const b = rgb[2] as number;
    x0 = a * (m.invert ? 1 - r : r);
    x1 = a * (m.invert ? 1 - g : g);
    x2 = a * (m.invert ? 1 - b : b);
  }
  const p0 = into[0] ?? 0;
  const p1 = into[1] ?? 0;
  const p2 = into[2] ?? 0;
  if (m.op === 'screen') {
    into[0] = screened(p0, x0);
    into[1] = screened(p1, x1);
    into[2] = screened(p2, x2);
  } else if (m.op === 'sum') {
    into[0] = p0 + x0;
    into[1] = p1 + x1;
    into[2] = p2 + x2;
  } else {
    into[0] = p0 > x0 ? p0 : x0;
    into[1] = p1 > x1 ? p1 : x1;
    into[2] = p2 > x2 ? p2 : x2;
  }
  into[3] = m.tag;
  return into;
}

/** A folded ink pose as the premultiplied OKLab it shows, `(a, b)` at the chroma the pose holds. */
function inkColor(v: ArrayLike<number>): number[] | undefined {
  if (v.length !== 5) return undefined;
  const [L = 0, a = 0, b = 0, C = 0, w = 0] = v as number[];
  const k = w > 0 ? heldChroma(a / w, b / w, C / w) : 1;
  return [L, a * k, b * k, w];
}

// Read-only inputs to the stock interpolation functions can share the empty color.
const NO_COLOR = [0, 0, 0, 0];

/** A value as an OKLab contribution: a pose becomes its one layer at full coverage. */
export function asColor(v: number[]): number[] {
  const m = tagged(v);
  if (m === undefined) {
    const color = stackColor(v) ?? inkColor(v) ?? v;
    return (color[3] ?? 0) > 0 ? color : NO_COLOR;
  }
  const cov = m === MODES.add ? coverage(v[3] as number) : 1;
  if (!(cov > 0)) return NO_COLOR;
  const layer = (i: number) => (m.invert ? 1 - (v[i] as number) : (v[i] as number) / cov);
  const lab = labOf(layer(0), layer(1), layer(2));
  return [(lab[0] as number) * cov, (lab[1] as number) * cov, (lab[2] as number) * cov, cov];
}

/** Whether an additive layer's unweighted color exceeds the normal sRGB range. */
function hasHeadroom(v: number[]): boolean {
  if (tagged(v) !== MODES.add) return false;
  const cov = coverage(v[3] as number);
  return (v[0] as number) > cov || (v[1] as number) > cov || (v[2] as number) > cov;
}

/** Repacks a traveled color as an additive layer so a later weight can use its headroom. */
function additiveLayer(v: number[]): number[] {
  const cov = v[3] ?? 0;
  if (!(cov > 0)) return [0, 0, 0, 0];
  const rgb = linearOf((v[0] as number) / cov, (v[1] as number) / cov, (v[2] as number) / cov);
  const tag = cov >= 1 ? MODES.add.tag : ADD_ALPHA_BASE + cov / 2;
  const alpha = coverage(tag);
  return [
    Math.max(0, rgb[0] as number) * alpha,
    Math.max(0, rgb[1] as number) * alpha,
    Math.max(0, rgb[2] as number) * alpha,
    tag,
  ];
}

/**
 * An end of a travel as it stands, a layer still a layer and a color with its own coverage, or no
 * color where an overshoot left that below 0.
 */
function endOf(v: number[]): number[] {
  const layer = tagged(v) !== undefined;
  const c = layer ? v : asColor(v);
  const w = c[3] ?? 0;
  return !layer && !(w > 0) ? [0, 0, 0, 0] : [c[0] ?? 0, c[1] ?? 0, c[2] ?? 0, w];
}

/** Travels between compact colors, preserving exact folded ends. */
export function travelColor(
  lerp: Channel<number[]>['lerp'],
  a: number[],
  b: number[],
  u: number,
  add = false,
): number[] {
  if (u === 0 || u === 1) return endOf(u === 0 ? a : b);
  if (
    add &&
    a[0] === b[0] &&
    a[1] === b[1] &&
    a[2] === b[2] &&
    a[3] === b[3] &&
    b.length === 4 &&
    tagged(a) === MODES.add &&
    tagged(b) === MODES.add
  )
    return a.slice();
  const headroom = add && (hasHeadroom(a) || hasHeadroom(b));
  const v = lerp(asColor(a), asColor(b), u);
  return headroom ? additiveLayer(v) : v;
}

/**
 * A color channel folding by `mode`, a value traveling between two colors by `lerp`. Its pose is
 * `[x, y, z, tag]`: the layer its voices add up to, in the mode's terms, and the mode's tag, so
 * `toHex` and `css` can read it without the channel.
 */
export function blending(
  mode: BlendMode,
  kind: string,
  lerp: Channel<number[]>['lerp'],
  rule: Channel<unknown>,
  /** Whether `lerp` travels round the hue. */
  round: boolean,
): Resting<number[]> {
  if (ordered(mode)) return stacking(mode, kind, lerp, rule, round);
  const m = MODES[mode];
  const channel: Resting<number[]> = {
    kind,
    rest: doubles(4, 0),
    merge: (a, b) => foldInto(m, foldInto(m, doubles(4, 0), a, 1), b, 1),
    scale: (v, w) => foldInto(m, doubles(4, 0), v, w),
    fold: (into, v, w) => {
      const tag = into[3] as number;
      if (into.length === 4) {
        if (tag === m.tag && isFreeLayer(into)) return foldInto(m, into, v, w);
        if (tag === 0 && into[0] === 0 && into[1] === 0 && into[2] === 0)
          return foldInto(m, into, v, w);
        if (m === MODES.add && tag > ADD_ALPHA_BASE && partialAdd(tag) && isFreeLayer(into)) {
          foldInto(m, into, v, w);
          into[3] = m.tag;
          return into;
        }
      }
      const base = foldInto(m, foldInto(m, doubles(4, 0), into, 1), v, w);
      into.length = 4;
      for (let i = 0; i < 4; i++) into[i] = base[i] as number;
      return into;
    },
    lerp: (a, b, u) => travelColor(lerp, a, b, u, m === MODES.add),
  };
  vouch(channel, { op: 'own', axes: 4 });
  foldsInto(channel);
  blends.set(channel, {
    kind: 'free',
    tag: m.tag,
    invert: m.invert,
    op: m.op,
    round,
    arithmetic: arithmeticOf(channel),
  });
  return channel;
}

/**
 * How a blend-mode color channel folds, keyed by the channel itself, so another engine can trust
 * it: a commuting mode's tag and arithmetic, or an ordered mode's tag and layer count. `round` says
 * whether a value travels round the hue, as `ink` does, or straight across OKLab; a rule from a
 * copy of blits that predates it has none.
 */
export type BlendRule = (
  | {
      readonly kind: 'free';
      readonly tag: number;
      readonly invert: boolean;
      readonly op: 'screen' | 'sum' | 'max';
    }
  | { readonly kind: 'stack'; readonly tag: number; readonly layers: number }
) & { readonly round?: boolean };

/** The fold of a color channel `color(mode())` made; undefined for any other channel. */
export function blendRuleOf(channel: Channel<unknown>): BlendRule | undefined {
  const rule = blends.get(channel);
  return sameArithmetic(channel, rule?.arithmetic) ? rule : undefined;
}

/** The linear value `u` with the pose's layer laid over it on one axis, `p` the pose's number there. */
function onAxis(m: Mode, p: number, u: number): number {
  const l = m.invert ? 1 - p : p;
  if (m.op === 'sum') return u + l;
  if (m === MODES.multiply) return u * l;
  if (m === MODES.screen) return screened(u, l);
  if (m === MODES.lighten) return u > l ? u : l;
  return u < l ? u : l;
}

/** `onAxis` over byte `shift` of `under`. */
const axis = (m: Mode, p: number, under: number, shift: number): number =>
  onAxis(m, p, linearByte((under >> shift) & 0xff));

/**
 * A blend pose laid over `under` as 0xrrggbb, or undefined for any other pose. With `rgb`, it lies
 * over the linear sRGB there instead, in place and unclipped, and gives 0.
 */
export function blendHex(
  pose: ArrayLike<number>,
  under: number,
  rgb?: number[],
): number | undefined {
  const m = tagged(pose);
  if (m === undefined) return stackHex(pose, under, rgb);
  if (rgb !== undefined) {
    for (let a = 0; a < 3; a++) rgb[a] = onAxis(m, pose[a] as number, rgb[a] as number);
    return 0;
  }
  return fromLinear(
    axis(m, pose[0] as number, under, 16),
    axis(m, pose[1] as number, under, 8),
    axis(m, pose[2] as number, under, 0),
  );
}

/**
 * A blend pose's one layer as a CSS `oklab()` color, a stack's as `stackCss` gives it, or
 * undefined for any other pose.
 */
export function blendCss(pose: ArrayLike<number>): string | undefined {
  const m = tagged(pose);
  if (m === undefined) return stackCss(pose);
  if (m === MODES.add) {
    const r = Math.min(1, pose[0] as number);
    const g = Math.min(1, pose[1] as number);
    const b = Math.min(1, pose[2] as number);
    const alpha = Math.max(coverage(pose[3] as number), r, g, b);
    if (!(alpha > 0)) return 'oklab(0 0 0 / 0)';
    const shown = labOf(r / alpha, g / alpha, b / alpha);
    const suffix = alpha === 1 ? '' : ` / ${alpha}`;
    return `oklab(${shown[0]} ${shown[1]} ${shown[2]}${suffix})`;
  }
  const lab = asColor(Array.from(pose));
  const cov = lab[3] ?? 0;
  if (cov === 1) return `oklab(${lab[0]} ${lab[1]} ${lab[2]})`;
  return cov > 0
    ? `oklab(${(lab[0] as number) / cov} ${(lab[1] as number) / cov} ${(lab[2] as number) / cov} / ${cov})`
    : 'oklab(0 0 0 / 0)';
}

/**
 * The CSS `mix-blend-mode` for a pose: its blend mode's own, `plus-lighter` for `add`, and
 * `normal` for any other color. For an ordered stack, `css(pose)` collapses its layers to one
 * average. To apply each layer in order, draw the colors from `layersOf(pose)` separately with
 * this mode. Browsers blend in gamma-encoded sRGB, so their midtones differ from the linear light
 * used by `toHex`. If CSS lacks the mode, as with `subtract()` or `hardMix()`, this gives
 * `normal` and warns once outside production. Use `toHex` to render those modes.
 *
 * @category channel
 */
export function blendMode(pose: ArrayLike<number>): string {
  return tagged(pose)?.css ?? stackMode(pose) ?? 'normal';
}
