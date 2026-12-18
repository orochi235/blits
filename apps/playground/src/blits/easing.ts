import { curve, type Easing, type PennerName, penner } from '@msb235/blits';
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
const unit = (v: unknown) => finite(v) && v >= 0 && v <= 1;
const JUMPS: readonly unknown[] = ['start', 'end', 'none', 'both'];

/** How many inputs a `linear` point holds blits to: two for one held over a range, else one. */
const inputsOf = (p: unknown): number =>
  finite(p) ? 1 : Array.isArray(p) && p.every(finite) && p.length >= 2 ? p.length - 1 : 0;

/**
 * Whether `v` is an ease blits builds a curve from as data: `linear`, a CSS or Penner name, a
 * `bezier` with x1 and x2 from 0 to 1, `steps` with any jump, or two or more `linear` points.
 */
export function isEase(v: unknown): boolean {
  if (typeof v === 'string') return v === 'linear' || isCss(v) || Object.hasOwn(penner, v);
  if (typeof v !== 'object' || v === null || Array.isArray(v)) return false;
  const e = v as Record<string, unknown>;
  if (['bezier', 'linear', 'steps'].filter((k) => e[k] !== undefined).length !== 1) return false;
  if (e.jump !== undefined && e.steps === undefined) return false;
  if (e.bezier !== undefined) {
    const b = e.bezier;
    return Array.isArray(b) && b.length === 4 && b.every(finite) && unit(b[0]) && unit(b[2]);
  }
  if (e.linear !== undefined) {
    const ps = e.linear;
    if (!Array.isArray(ps)) return false;
    const inputs = ps.map(inputsOf);
    return !inputs.includes(0) && inputs.reduce((a, b) => a + b, 0) >= 2;
  }
  const jump = e.jump ?? 'end';
  return (
    JUMPS.includes(jump) &&
    Number.isInteger(e.steps) &&
    (e.steps as number) >= (jump === 'none' ? 2 : 1)
  );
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
