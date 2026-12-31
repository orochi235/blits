import { describe, expect, it } from 'vitest';
import { mix, type Patch, sum } from '../src/index.js';

interface Pose {
  x: number;
}
const on = (): Patch<number, Pose> => ({
  form: 'fn',
  duration: 1e6,
  writes: ['x'],
  at: () => ({ x: 1 }),
});
type Op = { at: number; who: number; kind: 'rate' | 'seek'; to: number };
interface Prog {
  depth: number;
  rates: number[];
  start: number;
  ops: Op[];
  end: number;
}
const rng = (seed: number) => () => {
  seed = (seed + 0x6d2b79f5) | 0;
  let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};
function program(seed: number, back: boolean): Prog {
  const r = rng(seed);
  const pick = <T>(a: readonly T[]) => a[Math.floor(r() * a.length)] as T;
  const depth = 1 + Math.floor(r() * 2);
  const ops: Op[] = [];
  let at = 0;
  for (let i = 0; i < 6; i++) {
    if (r() < 0.75) at += pick([5, 10, 20, 37, 50]);
    const who = Math.floor(r() * depth);
    const rate = r() < 0.5;
    // Only the innermost turns: an owner running back out of its start hides what it holds.
    const rates = who === depth - 1 && back ? [0, 0.5, 1, 2, -1] : [0, 0.5, 1, 2];
    ops.push({
      at,
      who,
      kind: rate ? 'rate' : 'seek',
      to: rate ? pick(rates) : pick([20, 40, 90, 150, 200, 310]),
    });
  }
  return {
    depth,
    rates: Array.from({ length: depth }, () => pick([0.5, 1, 2])),
    start: pick([30, 60, 100]),
    ops,
    end: at + 400,
  };
}
/**
 * Steps the clocks op by op. The top runs on mix time; the inner has a list of clocks by the top's time, of which
 * the newest that applies there is in force. NaN where the rules leave the date open.
 */
function oracle(p: Prog): number | undefined {
  type C = { from: number; at: number; val: number; rate: number; way?: number };
  const S = p.start;
  const nested = p.depth === 2;
  const tops: C[] = [{ from: -Infinity, at: 0, val: 0, rate: nested ? (p.rates[0] as number) : 1 }];
  const inner: C[] = [{ from: -Infinity, at: 0, val: 0, rate: p.rates[p.depth - 1] as number }];
  const val = (c: C, t: number) => c.val + c.rate * (t - c.at);
  const top = () => tops.at(-1) as C;
  const on = (T: number) => inner.filter((c) => c.from <= T).at(-1) as C;
  let t = 0;
  let date: number | undefined;
  let either = false;
  const run = (to: number) => {
    const c = top();
    for (let T = val(c, t), end = val(c, to); T < end; ) {
      const k = on(T);
      const next = Math.min(end, ...inner.filter((x) => x.from > T).map((x) => x.from));
      const [u, v] = [val(k, T), val(k, next)];
      if (date === undefined && u !== v && ((u <= S && v >= S) || (either && u >= S && v <= S)))
        date = c.at + (T + (S - u) / k.rate - c.val) / c.rate;
      const w = val(on(next), next);
      if (date === undefined && Math.abs(w - v) > 1e-9 && (v - S) * (w - S) <= 0) date = NaN;
      // Taken over a seek that lands short of it: the rules do not say.
      if (Math.abs(w - v) > 1e-9 && w <= S) date = NaN;
      T = next;
    }
    t = to;
  };
  for (let i = 0; i < p.ops.length; ) {
    const at = (p.ops[i] as Op).at;
    run(at);
    let j = i;
    while (j < p.ops.length && (p.ops[j] as Op).at === at) j++;
    const lands: { was: number; now: number; date: () => number }[] = [];
    for (; i < j; i++) {
      const op = p.ops[i] as Op;
      const c = top();
      const T = val(c, at);
      const was = val(on(T), T);
      if (nested && op.who === 0) {
        tops.push({
          from: at,
          at,
          val: op.kind === 'seek' ? op.to : T,
          rate: op.kind === 'rate' ? op.to : c.rate,
        });
        if (op.kind === 'rate') continue;
        const k = on(op.to);
        const d = top();
        const T0 = k.at + (S - k.val) / k.rate;
        lands.push({
          was,
          now: val(k, op.to),
          date: () => (d.rate > 0 && k.rate > 0 && T0 >= k.from ? at + (T0 - op.to) / d.rate : NaN),
        });
      } else {
        const k = on(T);
        const rate = op.kind === 'rate' ? op.to : k.rate;
        const n = {
          from: k.at === T ? k.from : T,
          at: T,
          val: op.kind === 'seek' ? op.to : was,
          rate,
          way: Math.sign(rate) || k.way || 1,
        };
        inner.push(n);
        if (op.kind === 'rate') {
          continue;
        }
        lands.push({
          was,
          now: op.to,
          date: () => {
            if (!(n.rate > 0)) return NaN;
            const T0 = T - (op.to - S) / n.rate;
            // When the top last read that, by the clocks it ran on; one sought since is open.
            if (tops.length === 1 && top().rate === 1) return T0;
            if (
              tops.some(
                (x, q) => q > 0 && Math.abs(val(x, x.at) - val(tops[q - 1] as C, x.at)) > 1e-9,
              )
            )
              return NaN;
            for (let q = tops.length - 1; q >= 0; q--) {
              const x = tops[q] as C;
              if (x.rate > 0 && (q === 0 || x.val <= T0)) return x.at + (T0 - x.val) / x.rate;
            }
            return NaN;
          },
        });
      }
    }
    const T = val(top(), at);
    const way = Math.sign(on(T).rate) || on(T).way || 1;
    for (const { was, now, date: dated } of lands) {
      if ((now - S) * way <= 0) {
        date = now === S ? at : undefined;
        either = way < 0;
      } else if (date === undefined) date = way > 0 && was < S ? dated() : NaN;
    }
  }
  run(p.end);
  return Number.isNaN(date) ? undefined : date;
}
function played(p: Prog): number | undefined {
  const m = mix<number, Pose>({ x: sum() });
  const owners: ReturnType<typeof m.owns>[] = [];
  for (const rate of p.rates)
    owners.push(
      m.owns({
        rate,
        ...(owners.length > 0 && { owner: owners.at(-1) as (typeof owners)[number] }),
      }),
    );
  const x = m.cue({
    patch: on(),
    owner: owners.at(-1) as (typeof owners)[number],
    start: p.start,
    freeze: 'both',
  });
  m.sync(0);
  for (const op of p.ops) {
    m.sync(op.at);
    const owner = owners[op.who] as (typeof owners)[number];
    if (op.kind === 'rate') owner.rate = op.to;
    else owner.seek(op.to);
  }
  m.sync(p.end);
  if (x.state === 'done') return oracle(p);
  return m.marks(-1e7, 1e7).find((k) => k.voice === x.id && k.mark === 'start')?.timestamp;
}
const bad = (p: Prog) => {
  const o = oracle(p);
  if (o === undefined) return false;
  const e = played(p);
  return e === undefined || Math.abs(e - o) > 1e-3;
};
const nestedJump: Prog = {
  depth: 2,
  rates: [1, 2],
  start: 100,
  ops: [
    { at: 42, who: 0, kind: 'seek', to: 200 },
    { at: 92, who: 1, kind: 'seek', to: 40 },
    { at: 102, who: 0, kind: 'seek', to: 150 },
    { at: 152, who: 0, kind: 'seek', to: 200 },
  ],
  end: 557,
};

describe('a played start against its owners stepped one write at a time', () => {
  it.each([
    ['running on', false],
    ['turning back', true],
  ])('agrees over random seeks and rates, %s', (_, back) => {
    const failed: string[] = [];
    let asked = 0;
    for (let seed = 0; seed < Number(process.env.SEEDS ?? 1500); seed++) {
      let p = program(seed, back);
      if (oracle(p) === undefined) continue;
      asked++;
      if (!bad(p)) continue;
      for (let i = 0; i < p.ops.length; ) {
        const q = { ...p, ops: p.ops.filter((_, k) => k !== i) };
        if (bad(q)) p = q;
        else i++;
      }
      failed.push(`${seed}: ${oracle(p)}, not ${played(p)}, by ${JSON.stringify(p)}`);
    }
    expect(asked).toBeGreaterThan(0);
    expect(failed).toEqual([]);
  });

  // An owner above sought back to where the one below had yet to be sought: it is dated by the clock the one
  // above ran on before that seek, not the one it landed on. See docs/TODO.md.
  it.fails('dates one passed as an owner above goes back over a seek of the owner below', () => {
    expect(played(nestedJump)).toBeCloseTo(oracle(nestedJump) as number);
  });

  // The seek of the stopped owner goes nowhere, but the date becomes when the other was made. See docs/TODO.md.
  it.fails('dates one passed in the frame a stopped owner above is sought to where it is', () => {
    const ops: Op[] = [
      { at: 10, who: 0, kind: 'rate', to: 0 },
      { at: 40, who: 1, kind: 'seek', to: 200 },
      { at: 40, who: 0, kind: 'seek', to: 20 },
    ];
    const p: Prog = { depth: 2, rates: [2, 2], start: 100, ops, end: 440 };
    expect(played(p)).toBeCloseTo(oracle(p) as number);
  });
});
