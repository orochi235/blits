import { curve, type Easing, type PennerName } from '@msb235/blits';
import type { EasingSpec } from '@weasel-js/core';
import { easingBezier } from '@weasel-js/geom';

type Bezier = readonly [number, number, number, number];
type CssName = 'ease' | 'ease-in' | 'ease-out' | 'ease-in-out';

export const CSS: Record<CssName, Bezier> = {
  ease: [0.25, 0.1, 0.25, 1],
  'ease-in': [0.42, 0, 1, 1],
  'ease-out': [0, 0, 0.58, 1],
  'ease-in-out': [0.42, 0, 0.58, 1],
};

/** A blits ease as data, which a file or a link can carry: any but a function of your own. */
export type Ease = Exclude<Easing, (u: number) => number>;

const isCss = (s: string): s is CssName => Object.hasOwn(CSS, s);
const finite = (v: unknown): v is number => typeof v === 'number' && Number.isFinite(v);
const JUMPS: readonly unknown[] = ['start', 'end', 'none', 'both'];

/** An easing that can be serialized and built by blits. */
export function isEase(v: unknown): boolean {
  if (typeof v !== 'string') {
    if (typeof v !== 'object' || v === null || Object.getPrototypeOf(v) !== Object.prototype)
      return false;
    const e = v as Record<string, unknown>;
    if (
      e.bezier !== undefined &&
      (!Array.isArray(e.bezier) || e.bezier.length !== 4 || !e.bezier.every(finite))
    )
      return false;
    if (e.linear !== undefined && !Array.isArray(e.linear)) return false;
    if (e.jump !== undefined && !JUMPS.includes(e.jump)) return false;
  }
  try {
    curve(v as Ease);
    return true;
  } catch {
    return false;
  }
}
const same = (a: readonly number[], b: readonly number[]) => a.every((x, i) => x === b[i]);
const nameOf = (b: readonly number[]) =>
  (Object.keys(CSS) as CssName[]).find((k) => same(CSS[k], b));

/** The ease each curve `toWeasel` made stands for, so `toBlits` gives it back. */
const held = new WeakMap<object, Ease>();

/**
 * How the timeline shows a blits ease: by name or bezier points, else as blits' own curve, which
 * `toBlits` reads back as the ease it came from. Undefined for none and for a function of your own.
 */
export function toWeasel(e: Easing | undefined): EasingSpec | undefined {
  if (e === undefined || typeof e === 'function') return undefined;
  if (e === 'linear') return 'linear';
  // weasel's named curves are blits' Penner names.
  if (typeof e === 'string') return isCss(e) ? { bezier: CSS[e] } : (e as EasingSpec);
  if (e.bezier !== undefined) return { bezier: e.bezier };
  const c = curve(e);
  const shown = (u: number) => c(u);
  held.set(shown, e);
  return shown;
}

/**
 * A timeline ease as blits data: a named curve by its name, a CSS name when the points are one, a
 * curve `toWeasel` made as the ease it came from, else bezier points. undefined is none; null
 * refuses a curve that is none of these, such as a function of your own.
 */
export function toBlits(e: EasingSpec | undefined): Ease | undefined | null {
  if (e === undefined) return undefined;
  if (typeof e === 'function') return held.get(e) ?? null;
  if (e === 'linear') return 'linear';
  if (typeof e === 'string') return e as PennerName;
  const b = easingBezier(e);
  if (!b) return null;
  return nameOf(b) ?? { bezier: [b[0], b[1], b[2], b[3]] };
}
