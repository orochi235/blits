// Writes src/values/motion/easing/penner.ts: each of Penner's curves as easing data `curve` carries on the CPU and the
// GPU. A CSS cubic-bezier where the best one strays at most BEZIER_TOL from the function, otherwise
// `linear()` points placed until no stretch strays more than LINEAR_TOL.
// A curve's starting slope is read off this data to bend a retarget, so a fit may not make up a steep one: a jump at 0
// smaller than LINEAR_TOL is absorbed into the first line, and a vertical start stays vertical.
// Run: node scripts/penner/fit.mjs
import { execFileSync } from 'node:child_process';
import { writeFileSync } from 'node:fs';
import { contacts, penner } from './reference.mjs';

const BEZIER_TOL = 0.003;
const LINEAR_TOL = 0.001;
const SAMPLES = 1001;

function bezierAt(x1, y1, x2, y2) {
  const cx = 3 * x1;
  const bx = 3 * (x2 - x1) - cx;
  const ax = 1 - cx - bx;
  const cy = 3 * y1;
  const by = 3 * (y2 - y1) - cy;
  const ay = 1 - cy - by;
  const x = (t) => ((ax * t + bx) * t + cx) * t;
  const y = (t) => ((ay * t + by) * t + cy) * t;
  return (u) => {
    if (u <= 0) return 0;
    if (u >= 1) return 1;
    let lo = 0;
    let hi = 1;
    let t = u;
    for (let i = 0; i < 40; i++) {
      if (x(t) < u) lo = t;
      else hi = t;
      t = (lo + hi) / 2;
    }
    return y(t);
  };
}

function worst(f, g) {
  let e = 0;
  for (let i = 0; i < SAMPLES; i++) {
    const u = i / (SAMPLES - 1);
    e = Math.max(e, Math.abs(f(u) - g(u)));
  }
  return e;
}

const unit = (u) => Math.min(1, Math.max(0, u));

function monotone(f) {
  let last = f(0);
  for (let i = 1; i < SAMPLES; i++) {
    const value = f(i / (SAMPLES - 1));
    if (value < last) return false;
    last = value;
  }
  return true;
}

/** How far `f` jumps as it leaves 0. */
const jumpOf = (f) => Math.abs(f(1e-12) - f(0));

/** Whether `f` leaves 0 vertically without jumping: its slope there grows as it is read nearer 0. */
const isVertical = (f) => jumpOf(f) < 1e-5 && Math.abs(f(1e-12)) > 1e-2 * Math.abs(f(1e-9));

/** Refuses a fit that leaves 0 far steeper than `f` does, or at any finite slope where `f` leaves vertically. */
function checkStart(name, f, slope) {
  const steepest = isVertical(f) ? 0 : 2 * Math.max(1, Math.abs(f(1e-3) - f(0)) / 1e-3);
  if (Number.isFinite(slope) && Math.abs(slope) > steepest)
    throw new Error(`${name} is fitted with a starting slope of ${slope}, which it does not have`);
}

function nelderMead(cost, start, step, iters) {
  const n = start.length;
  let simplex = [start];
  for (let i = 0; i < n; i++) {
    const p = [...start];
    p[i] += step;
    simplex.push(p);
  }
  let costs = simplex.map(cost);
  for (let k = 0; k < iters; k++) {
    const order = costs.map((c, i) => [c, i]).sort((a, b) => a[0] - b[0]);
    simplex = order.map(([, i]) => simplex[i]);
    costs = order.map(([c]) => c);
    const centroid = Array.from(
      { length: n },
      (_, j) => simplex.slice(0, n).reduce((s, p) => s + p[j], 0) / n,
    );
    const at = (a) => centroid.map((c, j) => c + a * (simplex[n][j] - c));
    const r = at(-1);
    const cr = cost(r);
    if (cr < costs[0]) {
      const e = at(-2);
      const ce = cost(e);
      [simplex[n], costs[n]] = ce < cr ? [e, ce] : [r, cr];
    } else if (cr < costs[n - 1]) [simplex[n], costs[n]] = [r, cr];
    else {
      const c = at(0.5);
      const cc = cost(c);
      if (cc < costs[n]) [simplex[n], costs[n]] = [c, cc];
      else
        for (let i = 1; i <= n; i++) {
          simplex[i] = simplex[i].map((v, j) => simplex[0][j] + 0.5 * (v - simplex[0][j]));
          costs[i] = cost(simplex[i]);
        }
    }
  }
  const best = costs.indexOf(Math.min(...costs));
  return { p: simplex[best], cost: costs[best] };
}

function fitBezier(f) {
  const bounded = monotone(f);
  // A first control point straight above 0 is what leaves it vertically.
  const vertical = isVertical(f);
  // Cubic Y is monotone when both interior ordinates are in the unit interval. The derivative is
  // affine in those ordinates and nonnegative at all four corners of that square.
  const controls = ([x1, y1, x2, y2]) => [
    vertical ? 0 : unit(x1),
    bounded ? unit(y1) : y1,
    unit(x2),
    bounded ? unit(y2) : y2,
  ];
  const cost = (p) => worst(f, bezierAt(...controls(p)));
  const seeds = [
    [0.42, 0, 1, 1],
    [0, 0, 0.58, 1],
    [0.42, 0, 0.58, 1],
    [0.5, 0, 0.75, 0],
    [0.25, 1, 0.5, 1],
    [0.36, 0, 0.66, -0.56],
    [0.34, 1.56, 0.64, 1],
    [0.68, -0.6, 0.32, 1.6],
  ];
  let best = { p: seeds[0], cost: Number.POSITIVE_INFINITY };
  for (const s of seeds) {
    let r = nelderMead(cost, s, 0.1, 400);
    r = nelderMead(cost, r.p, 0.01, 400);
    if (r.cost < best.cost) best = r;
  }
  const p = controls(best.p).map((v) => Math.round(v * 1e5) / 1e5);
  return { p, error: worst(f, bezierAt(...p)) };
}

function fitLinear(f, corners = []) {
  const round = (v) => Math.round(v * 1e6) / 1e6;
  const points = [[0, round(f(0))]];
  // The line from 0 strays by a jump there however short it is, so splitting it only makes it steeper.
  const fromZero = Math.min(LINEAR_TOL, Math.max(LINEAR_TOL * 0.9, jumpOf(f)));
  const split = (a, b, depth) => {
    const fa = f(a);
    const fb = f(b);
    let worstAt = -1;
    let worstErr = 0;
    for (let i = 1; i < 64; i++) {
      const x = a + ((b - a) * i) / 64;
      const err = Math.abs(f(x) - (fa + ((fb - fa) * (x - a)) / (b - a)));
      if (err > worstErr) [worstErr, worstAt] = [err, x];
    }
    if (worstErr > (a === 0 ? fromZero : LINEAR_TOL * 0.9) && depth < 24) {
      split(a, worstAt, depth + 1);
      split(worstAt, b, depth + 1);
    } else {
      const x = corners.includes(b) ? b : round(b);
      // A point next to a jump can round onto an endpoint. Keep the exact endpoint's value.
      if (x > 0 && (x < 1 || b === 1)) points.push([x, round(fb)]);
    }
  };
  let start = 0;
  for (const end of [...corners, 1]) {
    split(start, end, 0);
    start = end;
  }
  const g = (u) => {
    let i = 1;
    while (i < points.length - 1 && points[i][0] < u) i++;
    const [x0, y0] = points[i - 1];
    const [x1, y1] = points[i];
    return x1 === x0 ? y1 : y0 + ((y1 - y0) * (u - x0)) / (x1 - x0);
  };
  return { points, error: worst(f, g) };
}

const out = [];
const rows = [];
for (const [name, f] of Object.entries(penner)) {
  const b = fitBezier(f);
  if (b.error <= BEZIER_TOL) {
    const [x1, y1] = b.p;
    checkStart(name, f, x1 === 0 ? Number.POSITIVE_INFINITY : y1 / x1);
    out.push(`  ${name}: { bezier: [${b.p.join(', ')}] },`);
    rows.push(`${name.padEnd(17)} bezier ${b.error.toFixed(5)}`);
    continue;
  }
  const l = fitLinear(f, contacts[name]);
  const [[x0, y0], [x1, y1]] = l.points;
  checkStart(name, f, (y1 - y0) / (x1 - x0));
  out.push(`  ${name}: { linear: [${l.points.map(([x, y]) => `[${y}, ${x}]`).join(', ')}] },`);
  rows.push(
    `${name.padEnd(17)} linear ${l.error.toFixed(5)} ${String(l.points.length).padStart(4)} points (best bezier ${b.error.toFixed(5)})`,
  );
}

const src = `// Generated by scripts/penner/fit.mjs from scripts/penner/reference.mjs; edit those, not this.

const data = {
${out.join('\n')}
} as const satisfies Record<
  PennerName,
  | { readonly bezier: readonly [number, number, number, number] }
  | { readonly linear: readonly (readonly [number, number])[] }
>;

for (const ease of Object.values(data)) {
  if ('bezier' in ease) Object.freeze(ease.bezier);
  else {
    for (const point of ease.linear) Object.freeze(point);
    Object.freeze(ease.linear);
  }
  Object.freeze(ease);
}

/**
 * Robert Penner's easing curves, as data \`curve\` carries: a CSS cubic-bezier within ${BEZIER_TOL} of the
 * function where one fits, otherwise \`linear()\` points within ${LINEAR_TOL}. Each entry is the
 * \`Easing\` data its name stands for, for a host writing a named curve out as CSS, SMIL or Lottie.
 *
 * The table and its entries are immutable.
 *
 * @category patch
 */
export const penner = Object.freeze(data);

/**
 * The name of one of Penner's easing curves, which {@link curve | \`curve\`} takes as a string.
 *
 * @category patch
 */
export type PennerName =
${Object.keys(penner)
  .map((n) => `  | '${n}'`)
  .join('\n')};
`;
const target = new URL('../../src/values/motion/easing/penner.ts', import.meta.url);
writeFileSync(target, src);
execFileSync('npx', ['biome', 'format', '--write', target.pathname], { stdio: 'ignore' });
for (const [i, r] of rows.entries())
  console.log(`${String(i + 1).padStart(2)}/${rows.length} ${r}`);
