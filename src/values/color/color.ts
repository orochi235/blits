import {
  discreteLerp,
  doubles,
  lerpNumber,
  lerpsInPlace,
  numericOf,
  sum,
  vec,
  vouch,
  type Widen,
  widen,
} from '../../engine/fold/channels.js';
import { shared } from '../../shared.js';
import type { StoredWidth } from '../../types/channel.js';
import type { Channel, Omissible, Resting } from '../../types.js';
import { blendCss, blendHex, blending, modeOf, travelColor } from './blend-modes.js';
import { CANCEL, HUES, heldChroma, lchPair, motionPair, shortWay } from './lch.js';
import {
  clip,
  fromLab,
  fromLinear,
  LAB,
  lab,
  labOf,
  linearByte,
  linearOf,
  shownRgb,
} from './oklab.js';
import { blends, type OrderedRule } from './stacked-modes.js';

/**
 * Colors already turned into OKLCH, direct-mapped on a byte of their hash: a mix reads the same
 * few keyframe colors every frame, and the table stays 256 colors however many it meets.
 */
const SLOTS = 256;
const slotColor = new Int32Array(SLOTS).fill(-1);
const slotL = new Float64Array(SLOTS);
const slotC = new Float64Array(SLOTS);
const slotH = new Float64Array(SLOTS);

/** 0xrrggbb to its slot, filled with [L, C, h], h in radians. */
function oklch(rgb: number): number {
  const slot = Math.imul(rgb, 0x9e3779b1) >>> 24;
  if (slotColor[slot] === rgb) return slot;
  lab(rgb);
  const A = LAB[1] as number;
  const B = LAB[2] as number;
  slotColor[slot] = rgb;
  slotL[slot] = LAB[0] as number;
  slotC[slot] = Math.sqrt(A * A + B * B);
  slotH[slot] = Math.atan2(B, A);
  return slot;
}

/** [L, C, h] to 0xrrggbb, clipping each channel to sRGB's gamut. */
function fromOklch(L: number, C: number, h: number): number {
  return fromLab(L, C * Math.cos(h), C * Math.sin(h));
}

/**
 * Crossfades two hex colors in OKLCH, hue the short way round. A crossfade between hues then keeps
 * its lightness and saturation instead of dipping through a muddy middle. A mix that leaves sRGB's
 * gamut is clipped per channel.
 *
 * @category channel
 */
export function mixHex(a: number, b: number, u: number): number {
  if (u === 0 || a === b) return a;
  if (u === 1) return b;
  const sa = oklch(a);
  const al = slotL[sa] as number;
  const ac = slotC[sa] as number;
  const ah = slotH[sa] as number;
  const sb = oklch(b);
  const bc = slotC[sb] as number;
  const h = hueAt(ah, ac, slotH[sb] as number, bc, u);
  return fromOklch(lerpNumber(al, slotL[sb] as number, u), lerpNumber(ac, bc, u), h);
}

discreteLerp(mixHex);

/** The hue `u` of the way from `ah` to `bh` the short way round, a gray end taking the other's. */
function hueAt(ah: number, ac: number, bh: number, bc: number, u: number): number {
  shortWay(ah, ac, bh, bc);
  return (HUES[0] as number) + (HUES[1] as number) * u;
}

const PAIR = new Float64Array(8);

/** Straight OKLab travel, transparent where an easing undershoot leaves no coverage. */
function lerpLab(x: number[], y: number[], u: number): [number, number, number, number] {
  return lerpLabInto([0, 0, 0, 0], x, y, u) as [number, number, number, number];
}

function lerpLabInto(out: unknown[] | undefined, from: unknown, to: unknown, u: number): unknown[] {
  const x = from as ArrayLike<number>;
  const y = to as ArrayLike<number>;
  const result = out?.length === 4 ? out : [0, 0, 0, 0];
  const w = lerpNumber(x[3] ?? 0, y[3] ?? 0, u);
  if (w <= 0) return result.fill(0);
  for (let i = 0; i < 3; i++) result[i] = lerpNumber(x[i] ?? 0, y[i] ?? 0, u);
  result[3] = w;
  return result;
}

const coverageLerps = shared<object, true>('coverage-lerp@1');
coverageLerps.set(lerpLab, true);

/** Whether the channel's straight color interpolation clamps coverage. */
export function lerpsCoverage(channel: Channel<unknown>): boolean {
  return coverageLerps.has(channel.lerp);
}

/** Two OKLab colors with coverage, interpolated in OKLCH: color by `u`, coverage by `u` alongside. */
function lerpLch(x: number[], y: number[], u: number): number[] {
  if (u === 0) return (x[3] as number) <= 0 ? [0, 0, 0, 0] : x.slice();
  if (u === 1) return (y[3] as number) <= 0 ? [0, 0, 0, 0] : y.slice();
  const p = PAIR;
  lchPair(x, 0, y, 0, p);
  const w = Math.max(0, lerpNumber(p[3] as number, p[7] as number, u));
  const C = lerpNumber(p[1] as number, p[5] as number, u);
  const h = (p[2] as number) + (HUES[1] as number) * u;
  return [
    lerpNumber(p[0] as number, p[4] as number, u) * w,
    C * Math.cos(h) * w,
    C * Math.sin(h) * w,
    w,
  ];
}

/**
 * A color value as ink's five numbers, `[w·L, w·a, w·b, w·C, w]` times `k`, into `out`. A chroma is
 * 0 or more, so `w·C` has the sign of the coverage, as the numbers around it do.
 */
function inked(v: ArrayLike<number>, k: number, out: number[]): number[] {
  const a = v[1] ?? 0;
  const b = v[2] ?? 0;
  const five = v.length > 4;
  const coverage = (five ? v[4] : v[3]) ?? 0;
  out[0] = (v[0] ?? 0) * k;
  out[1] = a * k;
  out[2] = b * k;
  out[3] = (five ? (v[3] ?? 0) : Math.sqrt(a * a + b * b) * (coverage < 0 ? -1 : 1)) * k;
  out[4] = coverage * k;
  return out;
}

const INK_PAIR = new Float64Array(10);

/** Two colors, four numbers or five, interpolated round the hue into ink's five. */
function lerpInk(x: number[], y: number[], u: number): number[] {
  if (u === 0 || u === 1) {
    const value = u === 0 ? x : y;
    const out = doubles(5, 0);
    return (value[value.length > 4 ? 4 : 3] as number) <= 0 ? out : inked(value, 1, out);
  }
  const p = INK_PAIR;
  motionPair(5, x, 0, y, 0, p, false, x.length > 4 ? 5 : 4, y.length > 4 ? 5 : 4);
  const w = Math.max(0, lerpNumber(p[3] as number, p[8] as number, u));
  const radius = lerpNumber(p[1] as number, p[6] as number, u) * w;
  // Hues that canceled show gray, whatever chroma the pose holds, so the way starts or ends there.
  const from = (p[1] as number) < CANCEL ? 0 : (p[4] as number);
  const to = (p[6] as number) < CANCEL ? 0 : (p[9] as number);
  const h = (p[2] as number) + (HUES[1] as number) * u;
  return [
    lerpNumber(p[0] as number, p[5] as number, u) * w,
    Math.cos(h) * radius,
    Math.sin(h) * radius,
    // Past gray the way turns to the opposite hue, at a chroma still above 0.
    Math.abs(lerpNumber(from, to, u) * w),
    w,
  ];
}

const hueLerps = shared<object, true>('hue-lerp@1');
hueLerps.set(lerpLch, true);
hueLerps.set(lerpInk, true);

/**
 * Whether `channel` travels round the hue, as `ink` does, so a motion patch cued on it moves round
 * the hue too.
 */
export function roundsHue(channel: Channel<unknown>): boolean {
  return hueLerps.has(channel.lerp) || blends.get(channel)?.round === true;
}

/** Whether `of` asks a color channel to average: absent, or a stock `sum` with no turn or bounds. */
function averages(of: Channel<unknown> | undefined): boolean {
  if (of === undefined) return true;
  if (modeOf(of) !== undefined) return false;
  const stock = numericOf(of);
  return (
    stock?.op === 'sum' &&
    stock.axes === 1 &&
    stock.turn === undefined &&
    typeof of.rest === 'number' &&
    of.bounds === undefined
  );
}

const refuse = (name: string, of: Channel<unknown>) =>
  new Error(
    `${name} takes sum() to average, last() to replace, or a blend mode such as multiply(), screen() or overlay() (BlendMode lists them all), not ${of.kind ?? 'a channel of its own'}`,
  );

/**
 * Refuses a contribution to a replacing color channel of any length but the four it holds: a folded
 * `ink()` pose has five and an ordered blend's stack more. Lanes would copy only the first four.
 */
export function checkReplacement(channel: Channel<unknown>, value: unknown): void {
  const { kind } = channel;
  if (kind !== 'color(last)' && kind !== 'ink(last)') return;
  if (Array.isArray(value) || ArrayBuffer.isView(value))
    checkFour(kind, (value as ArrayLike<number>).length);
}

function checkFour(kind: 'color(last)' | 'ink(last)', length: number): void {
  if (length !== 4)
    throw new TypeError(
      `blits: ${kind.slice(0, -1)}()) takes four-number color contributions, not ${length} numbers; a folded ink() pose or an ordered blend's stack is not one`,
    );
}

function lerpInkReplacement(a: number[], b: number[], u: number): number[] {
  checkFour('ink(last)', a.length);
  checkFour('ink(last)', b.length);
  return travelColor(lerpLch, a, b, u);
}
hueLerps.set(lerpInkReplacement, true);

function lerpColorReplacement(a: number[], b: number[], u: number): number[] {
  checkFour('color(last)', a.length);
  checkFour('color(last)', b.length);
  return travelColor(lerpLab, a, b, u);
}
coverageLerps.set(lerpColorReplacement, true);

/** A `last` color channel, which replaces and travels by `lerp`. */
function replacing(
  kind: 'color(last)' | 'ink(last)',
  lerp: Channel<number[]>['lerp'],
): Channel<number[]> {
  const channel: Channel<number[]> = {
    kind,
    merge: (_a, b) => {
      checkFour(kind, b.length);
      return b;
    },
    lerp,
  };
  widen(channel, 4);
  vouch(channel, { op: 'last', axes: 4 });
  return channel;
}

/**
 * Color as the real world shows it, light, sky, smoke or paint: OKLab `[L, a, b, coverage]`, its
 * merge rule given as `of`. `color()` averages: voices stack as a premultiplied sum, so a pose
 * holds `[Σw·L, Σw·a, Σw·b, Σw]` and runs on lanes; `toHex` divides it out and lays it over what
 * is under it. `color(last())` replaces, the last voice to pass winning, at the coverage it was
 * authored with. `color(multiply())`, `screen()`, `add()`, `lighten()` and `darken()` lay their
 * voices over what is under them by that blend mode, in linear sRGB, a voice's weight times its
 * coverage its opacity for multiply, screen, and add. Lighten scales the source toward black
 * before taking the channel-wise maximum. Darken scales it toward white before taking the minimum.
 * The pose is the one layer they add up to, which `toHex` lays over `under` and `css` gives with
 * `blendMode` naming the CSS mode. `color(overlay())` and the other ordered
 * modes (`OrderedMode` lists them) depend on what is under each layer, so the pose keeps every
 * voice's layer in voice order, the first cued at the bottom, and `toHex` lays them over `under`
 * one by one, room for the rule's `layers` held for each subject. It travels between two colors, in a motion
 * or a role's handoff, straight across OKLab, so opposite hues cross through gray. For colors that
 * stand for a meaning, use `ink`.
 *
 * @category channel
 */
export function color(
  of: Omissible<number> | Omissible<unknown>,
): Omissible<number[]> & StoredWidth;
export function color(of?: Resting<number> | OrderedRule): Resting<number[]>;
export function color(
  of?: Channel<number> | Channel<unknown> | OrderedRule,
): Channel<number[]> & StoredWidth;
export function color(of?: Channel<number> | Channel<unknown> | OrderedRule): Channel<number[]> {
  if (averages(of as Channel<unknown> | undefined)) {
    const channel = vec(4, sum());
    channel.kind = 'color(sum)';
    channel.lerp = lerpLab;
    lerpsInPlace(channel, lerpLabInto);
    vouch(channel, { op: 'sum', axes: 4 });
    return channel;
  }
  const own = of as Channel<unknown>;
  if (own.kind === 'last') return replacing('color(last)', lerpColorReplacement);
  const mode = modeOf(own);
  if (mode !== undefined) return blending(mode, `color(${mode})`, lerpLab, own, false);
  throw refuse('color', own);
}

/** A contribution as ink's five numbers, as a lane widens it to fold as a sum. */
const inkedOnce: Widen = (v, out) => inked(v, 1, out);

/** Where `ink`'s merge and fold widen a contribution, which neither keeps. */
const WIDE = doubles(5, 0);

/**
 * Color standing for a meaning, a status, a level or a team, rather than for a physical
 * phenomenon: choose it over `color` when the colors are symbols. People picture the midpoint
 * between red and blue as purple, reached by turning the hue, not as the grayed mix light makes,
 * and `ink` gives them that. It travels round the hue the short way, in a motion, between keys
 * and in a role's handoff, and `ink()` blends overlapping voices round the hue too: each voice
 * sums as `[w·L, w·a, w·b, w·C, w]`, C its chroma, so a pose shows lightness `ΣwL/Σw`, the hue of
 * `Σw·(a, b)`, which a gray voice pulls on not at all, and chroma `ΣwC/Σw`, so two vivid colors
 * stay vivid. Near-opposite hues overlapping swing round the wheel as their weights cross, with
 * no tiebreak, and exactly opposite ones cancel to gray. A patch writes it the `oklab()` values a
 * `color` takes, and `toHex` and `css` read either. `ink(last())` replaces, traveling round the
 * hue, and holds the four numbers it was written, since it never sums. `ink(multiply())` and the
 * other blend modes blend as `color`'s do, traveling round the hue.
 *
 * @category channel
 */
export function ink(of: Omissible<number> | Omissible<unknown>): Omissible<number[]> & StoredWidth;
export function ink(of?: Resting<number> | OrderedRule): Resting<number[]>;
export function ink(
  of?: Channel<number> | Channel<unknown> | OrderedRule,
): Channel<number[]> & StoredWidth;
export function ink(of?: Channel<number> | Channel<unknown> | OrderedRule): Channel<number[]> {
  if (!averages(of as Channel<unknown> | undefined)) {
    const own = of as Channel<unknown>;
    if (own.kind === 'last') return replacing('ink(last)', lerpInkReplacement);
    const mode = modeOf(own);
    if (mode !== undefined) return blending(mode, `ink(${mode})`, lerpLch, own, true);
    throw refuse('ink', own);
  }
  const channel: Channel<number[]> = {
    kind: 'ink(sum)',
    rest: doubles(5, 0),
    merge: (x, y) => {
      const out = inked(x, 1, doubles(5, 0));
      const add = inked(y, 1, WIDE);
      for (let i = 0; i < 5; i++) out[i] = (out[i] as number) + (add[i] as number);
      return out;
    },
    scale: (v, w) => inked(v, w, doubles(5, 0)),
    fold: (into, v, w) => {
      const add = inked(v, w, WIDE);
      if (into.length < 5) inked(into, 1, into);
      for (let i = 0; i < 5; i++) into[i] = (into[i] ?? 0) + (add[i] as number);
      return into;
    },
    lerp: lerpInk,
  };
  vouch(channel, { op: 'own', axes: 5, widens: inkedOnce });
  return channel;
}

/**
 * Converts 0xrrggbb to a `color` or `ink` value as `[L, a, b, 1]` in premultiplied OKLab.
 * For partial coverage, multiply all four components by the desired coverage. Convert keyframe stops
 * once when authoring them, and call this outside the hot path in an `fn` patch.
 *
 * @category channel
 */
export function oklab(rgb: number): number[] {
  lab(rgb);
  // Equal sRGB channels are neutral. Conversion roundoff must not vote on an ink pose's hue.
  const byte = rgb & 0xff;
  if (((rgb >>> 8) & 0xff) === byte && ((rgb >>> 16) & 0xff) === byte)
    return [LAB[0] as number, 0, 0, 1];
  return [LAB[0] as number, LAB[1] as number, LAB[2] as number, 1];
}

/** The color the last `shows` call read, `[L, a, b]` with its coverage divided out. */
const SHOWN = [0, 0, 0];

/**
 * A `color` pose's or an `ink` pose's color into `SHOWN`, returning its coverage. Ink's shows the
 * hue of its `(a, b)` at the chroma its fourth number holds, and gray where `(a, b)` cancels.
 */
function shows(pose: ArrayLike<number>): number {
  if (pose.length <= 4) {
    const w = pose[3] ?? 0;
    if (!(w > 0)) return w;
    const s = 1 / w;
    SHOWN[0] = (pose[0] ?? 0) * s;
    SHOWN[1] = (pose[1] ?? 0) * s;
    SHOWN[2] = (pose[2] ?? 0) * s;
    return w;
  }
  const w = pose[4] ?? 0;
  if (!(w > 0)) return w;
  const s = 1 / w;
  const a = (pose[1] ?? 0) * s;
  const b = (pose[2] ?? 0) * s;
  const k = heldChroma(a, b, (pose[3] ?? 0) * s);
  SHOWN[0] = (pose[0] ?? 0) * s;
  SHOWN[1] = a * k;
  SHOWN[2] = b * k;
  return w;
}

/**
 * A `color` or `ink` pose as 0xrrggbb, laid over `under`. Its color is divided out of its
 * coverage, the coverage capped at 1 and laid over `under` in OKLab, then clipped to sRGB per
 * channel. No coverage gives `under`. To lay several poses, use `layHex`, which rounds once.
 *
 * @category channel
 */
export function toHex(pose: ArrayLike<number>, under = 0x000000): number {
  const blended = blendHex(pose, under);
  if (blended !== undefined) return blended;
  const w = shows(pose);
  if (!(w > 0)) return under;
  const L = SHOWN[0] as number;
  const A = SHOWN[1] as number;
  const B = SHOWN[2] as number;
  if (w >= 1) return fromLab(L, A, B);
  lab(under);
  return fromLab(
    lerpNumber(LAB[0] as number, L, w),
    lerpNumber(LAB[1] as number, A, w),
    lerpNumber(LAB[2] as number, B, w),
  );
}

/** `toHex` over the linear sRGB in `rgb`, in place; a blend's result is left unclipped. */
function layOver(pose: ArrayLike<number>, rgb: number[]): void {
  if (blendHex(pose, 0, rgb) !== undefined) return;
  const w = shows(pose);
  if (!(w > 0)) return;
  if (w < 1) {
    labOf(rgb[0] as number, rgb[1] as number, rgb[2] as number);
    for (let a = 0; a < 3; a++) SHOWN[a] = lerpNumber(LAB[a] as number, SHOWN[a] as number, w);
  }
  const laid = shownRgb(linearOf(SHOWN[0] as number, SHOWN[1] as number, SHOWN[2] as number));
  for (let a = 0; a < 3; a++) rgb[a] = laid[a] as number;
}

/** What `layHex` has laid so far, linear sRGB. */
const LAID = [0, 0, 0];

/**
 * Several `color` or `ink` poses as one 0xrrggbb, laid over `under` in order, the first at the
 * bottom. Each is laid as `toHex` lays one and clipped to sRGB, but only the last color is rounded
 * to bytes. So a pose that undoes another gives `under` back, where `toHex` over a `toHex` can miss
 * it by a byte: `divide()` does `multiply()` with the same opaque color, where that color has no
 * channel at 0, which would leave nothing of the backdrop to divide.
 *
 * @category channel
 */
export function layHex(poses: readonly ArrayLike<number>[], under = 0x000000): number {
  for (let a = 0; a < 3; a++) LAID[a] = linearByte((under >> (16 - 8 * a)) & 0xff);
  for (let i = 0; i < poses.length; i++) {
    layOver(poses[i] as ArrayLike<number>, LAID);
    for (let a = 0; a < 3; a++) LAID[a] = clip(LAID[a] as number);
  }
  return fromLinear(LAID[0] as number, LAID[1] as number, LAID[2] as number);
}

/**
 * A pose as a CSS `oklab()` color for a browser to lay over the backdrop. An averaged or
 * replacing color uses coverage as alpha, capped at 1. Multiply, screen, lighten and darken
 * encode coverage in their channels and emit opaque colors. An additive layer can emit partial
 * alpha, raised as needed to retain its weighted intensity within the CSS color gamut.
 * An ordered stack collapses to a single average. To apply an ordered mode layer by layer, draw
 * each color from `layersOf(pose)` with `blendMode(pose)` where CSS supports the mode.
 *
 * @category channel
 */
export function css(pose: ArrayLike<number>): string {
  const blended = blendCss(pose);
  if (blended !== undefined) return blended;
  const w = shows(pose);
  if (!(w > 0)) return 'oklab(0 0 0 / 0)';
  return `oklab(${SHOWN[0]} ${SHOWN[1]} ${SHOWN[2]} / ${w < 1 ? w : 1})`;
}
