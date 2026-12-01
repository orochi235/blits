// The per-frame cost of asking a mix what came due when nothing has: N silent timer voices, each
// with its `due` mark far ahead, and one `marks(last, now)` a frame, as a host waking timers does.
// `idle` arms nothing after the cue; `rearm` re-arms one timer a frame with a handle `seek`, which
// touches its entries in the mark index. weasel's animator measured its own wake heap against a
// scan in this shape: 10,000 idle tweens, 1.25 ms a frame scanning, 0.28 with the heap.
// Needs `npx tsc -b` first. bench/wakes.sh compares two builds.
//   SIDE=<label> N=10000 FRAMES=2000 MODE=idle OUT=<file> node bench/wakes.mjs   one JSON line to OUT
import { appendFileSync } from 'node:fs';
import { hostname } from 'node:os';
import { kit, mix, patch, sum } from '../dist/index.js';

const N = Number(process.env.N ?? 10_000);
const FRAMES = Number(process.env.FRAMES ?? 2000);
const MODE = process.env.MODE ?? 'idle';
const SIDE = process.env.SIDE ?? 'tree';
const OUT = process.env.OUT ?? 'wakes.jsonl';
const FAR = 1e9;

const K = kit({ x: sum() });
const silent = patch(0, () => ({}), { writes: [] });
const m = mix(K, { name: 'wakes' });
m.sync(0);
const timers = [];
for (let i = 0; i < N; i++)
  timers.push(m.cue({ patch: silent, marks: { due: 0 }, seek: -(FAR + i), tags: ['timer'] }));

const median = (xs) => {
  const s = [...xs].sort((a, b) => a - b);
  return s[Math.floor(s.length / 2)];
};
const quantile = (xs, q) => [...xs].sort((a, b) => a - b)[Math.floor(q * (xs.length - 1))];

let t0 = performance.now();
let got = m.marks(0, 0);
const first = performance.now() - t0;
const queryMs = [];
const syncMs = [];
let last = 0;
for (let f = 1; f <= FRAMES; f++) {
  const t = f * 16;
  t0 = performance.now();
  m.sync(t);
  syncMs.push(performance.now() - t0);
  if (MODE === 'rearm') timers[f % N].seek(-(FAR + f));
  t0 = performance.now();
  got = m.marks(last + 1e-9, t);
  queryMs.push(performance.now() - t0);
  if (got.length !== 0) throw new Error(`frame ${f}: ${got.length} marks came due`);
  last = t;
}
const record = {
  bench: 'wakes',
  side: SIDE,
  mode: MODE,
  n: N,
  frames: FRAMES,
  host: hostname(),
  node: process.version,
  at: new Date().toISOString(),
  firstMs: first,
  queryMedianMs: median(queryMs),
  queryP90Ms: quantile(queryMs, 0.9),
  syncMedianMs: median(syncMs),
  queryMs,
  syncMs,
};
appendFileSync(OUT, `${JSON.stringify(record)}\n`);
const f = (x) => x.toFixed(4).padStart(9);
console.log(
  `${SIDE.padEnd(6)} ${MODE.padEnd(6)} n=${N} first ${f(first)} ms  query median ${f(record.queryMedianMs)} p90 ${f(record.queryP90Ms)} ms  sync median ${f(record.syncMedianMs)} ms`,
);
