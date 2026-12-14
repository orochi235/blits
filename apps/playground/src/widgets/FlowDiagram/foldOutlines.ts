// A channel node's outline is the region its fold rule sweeps: the left edge stands for the input
// range, the right edge for the output, eased between flat ends where ports and the label sit.

import type { NumberRule } from '@pg/blits/kit';
import type { Bounds, OutlineDef } from '@weasel-js/diagram';
import { PathBuilder } from '@weasel-js/geom';

/** Neither end narrower than this share of the height, a shift no more than `SHIFT` of it, and
 *  flat ends this share of the width each. */
const FLOOR = 0.5;
const SHIFT = 0.18;
const FLAT = 0.22;
/** Lines drawn inside, in the input's order, to tell rules of the same outline apart. */
const LINES = 5;
/** Points along each eased edge. */
const STEPS = 32;

type Rule = Exclude<NumberRule, 'norm' | 'mean'>;

/** Each rule at a typical setting, over a typical input range. The wrap is detail, not outline,
 *  so `angle` is drawn unwrapped. */
const RULES: Record<Rule, { lo: number; hi: number; f: (a: number) => number }> = {
  sum: { lo: -1, hi: 1, f: (a) => a + 0.4 },
  mul: { lo: 0, hi: 2, f: (a) => a * 0.5 },
  max: { lo: 0, hi: 1, f: (a) => Math.max(a, 0.3) },
  min: { lo: 0, hi: 1, f: (a) => Math.min(a, 0.6) },
  last: { lo: 0, hi: 1, f: () => 0.7 },
  angle: { lo: 0, hi: 1, f: (a) => a + 0.3 },
};

/** The fold rules with an outline of their own; each is registered as `blits:<rule>`. */
export const FOLD_OUTLINE_RULES = Object.keys(RULES) as Rule[];

const ease = (t: number) => {
  if (t <= FLAT) return 0;
  if (t >= 1 - FLAT) return 1;
  const u = (t - FLAT) / (1 - 2 * FLAT);
  return u * u * (3 - 2 * u);
};
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;

/** One rule's edges in a unit square, top then bottom, at the left end and the right, plus the
 *  output range its input lines map onto. */
interface Ends {
  left: [top: number, bottom: number];
  right: [top: number, bottom: number];
  out: (a: number) => number;
}

function endsOf(rule: Rule): Ends {
  const { lo, hi, f } = RULES[rule];
  const span = hi - lo;
  const ys = Array.from({ length: 65 }, (_, k) => f(lo + (span * k) / 64));
  const outLo = Math.min(...ys);
  const outHi = Math.max(...ys);
  const r = Math.max(outHi - outLo, 0) / span;
  const shift = ((outLo + outHi) / 2 - (lo + hi) / 2) / span;
  const leftH = r <= 1 ? 1 : FLOOR + (1 - FLOOR) / r;
  const rightH = r <= 1 ? FLOOR + (1 - FLOOR) * r : 1;
  let rc = 0.5 - SHIFT * Math.tanh(shift / 0.25);
  // The side that holds still is pinned, so `max` and `mul` read as different.
  const topFixed = Math.abs(f(hi) - hi) < 1e-9;
  const bottomFixed = Math.abs(f(lo) - lo) < 1e-9;
  if (r < 1 && topFixed && !bottomFixed) rc = 0.5 - leftH / 2 + rightH / 2;
  if (r < 1 && bottomFixed && !topFixed) rc = 0.5 + leftH / 2 - rightH / 2;
  const raw = [0.5 - leftH / 2, 0.5 + leftH / 2, rc - rightH / 2, rc + rightH / 2];
  // Stretched to fill the square, so the outline reaches its node's bounds.
  const top = Math.min(raw[0] as number, raw[2] as number);
  const fit = (y: number) => (y - top) / (Math.max(raw[1] as number, raw[3] as number) - top);
  const [lt, lb, rt, rb] = raw.map(fit) as [number, number, number, number];
  const out = (a: number) => {
    const v = outHi > outLo ? (f(a) - outLo) / (outHi - outLo) : 0.5;
    return lerp(rb, rt, v);
  };
  return { left: [lt, lb], right: [rt, rb], out };
}

const ENDS = new Map(FOLD_OUTLINE_RULES.map((rule) => [rule, endsOf(rule)]));

function outline(rule: Rule): OutlineDef {
  const ends = ENDS.get(rule) as Ends;
  const [lt, lb] = ends.left;
  const [rt, rb] = ends.right;
  // Rows sit in the band every x has, so the label never leaves the shape.
  const bandTop = Math.max(lt, rt);
  const bandBottom = Math.min(lb, rb);
  const band = bandBottom - bandTop;
  return {
    path(b: Bounds) {
      const p = new PathBuilder();
      for (let c = 0; c <= STEPS; c++) {
        const t = c / STEPS;
        const y = lerp(lt, rt, ease(t));
        if (c === 0) p.moveTo(b.x, b.y + b.height * y);
        else p.lineTo(b.x + b.width * t, b.y + b.height * y);
      }
      for (let c = STEPS; c >= 0; c--) {
        const t = c / STEPS;
        p.lineTo(b.x + b.width * t, b.y + b.height * lerp(lb, rb, ease(t)));
      }
      return p.close().build();
    },
    detail(b: Bounds) {
      const { lo, hi } = RULES[rule];
      const p = new PathBuilder();
      for (let k = 1; k <= LINES; k++) {
        const u = k / (LINES + 1);
        const yl = lerp(lb, lt, u);
        const yr = ends.out(lo + (hi - lo) * u);
        for (let c = 0; c <= STEPS; c++) {
          const t = c / STEPS;
          const x = b.x + b.width * t;
          const y = b.y + b.height * lerp(yl, yr, ease(t));
          if (c === 0) p.moveTo(x, y);
          else p.lineTo(x, y);
        }
      }
      return p.build();
    },
    content: (b: Bounds) => ({
      x: b.x,
      y: b.y + b.height * bandTop,
      width: b.width,
      height: b.height * band,
    }),
    boxForContent: (c) => ({ width: c.width, height: c.height / band }),
  };
}

/**
 * The outline a channel folding by `rule` wears, or undefined for none. A `norm` channel wears
 * `last`'s funnel, since one voice at full weight hands over its own value (ruled 2026-12-11); a
 * `mean` channel wears it for the same reason.
 */
export function foldOutlineFor(rule: NumberRule | undefined): string | undefined {
  if (rule === undefined) return undefined;
  return `blits:${rule === 'norm' || rule === 'mean' ? 'last' : rule}`;
}

/** Registers every rule's outline; returns the disposers. */
export function registerFoldOutlines(
  register: (name: string, def: OutlineDef) => () => void,
): (() => void)[] {
  return FOLD_OUTLINE_RULES.map((rule) => register(`blits:${rule}`, outline(rule)));
}
