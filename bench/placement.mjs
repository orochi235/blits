// What the placement cycle check adds to a cue: cues N voices on a fresh mix, in shapes that reach it.
//   node bench/placement.mjs <N> <repeats> <shape>...
//   LINEAGE_BENCH=placement.mjs bench/lineage.sh 5 v3.1.1 . -- '100 15 free queue mixed'
// Shapes: `free` cues at numbers with no owner, which the check leaves at once; `queue` into a queue
// span, none following another; `mixed` the same with one follower elsewhere, so every cue is walked;
// `floors` a queue whose every `earliest` follows the voice before; `chain` anchored starts with no
// owner; `waiting` numbered children of an owner whose own start has no answer yet.
// Prints ms for all N cues and µs for the last, medians over the repeats, after two to warm up.
import { keys, kit, mix, sum } from '../dist/index.js';

const [n, r, ...shapes] = process.argv.slice(2);
const N = Number(n);
const repeats = Number(r);
if (!(N > 0) || !(repeats > 0) || shapes.length === 0)
  throw new Error('usage: node bench/placement.mjs <N> <repeats> <shape>...');

const K = kit({ x: sum() });
const patch = keys(100, [
  { at: 0, delta: { x: 0 } },
  { at: 1, delta: { x: 1 } },
]);
const follower = (m) => {
  m.cue({ patch, name: 'lead', start: 1e6 });
  m.cue({ patch, name: 'follower', anchor: { start: { with: 'lead' } } });
};
const queue = (m) => m.span({ duration: 1e5, order: 'queue' });
const SHAPES = {
  free: () => (i) => ({ patch, start: i }),
  queue: (m) => {
    const owner = queue(m);
    return () => ({ owner, patch });
  },
  mixed: (m) => {
    follower(m);
    const owner = queue(m);
    return () => ({ owner, patch });
  },
  floors: (m) => {
    const owner = queue(m);
    return (i) => ({
      owner,
      patch,
      name: `v${i}`,
      ...(i > 0 && { earliest: { with: `v${i - 1}` } }),
    });
  },
  chain: () => (i) => ({
    patch,
    name: `v${i}`,
    ...(i > 0 ? { anchor: { start: { after: `v${i - 1}` } } } : { start: 1e6 }),
  }),
  waiting: (m) => {
    m.cue({ patch, name: 'lead', start: 1e6 });
    const owner = m.owns({ anchor: { start: { with: 'lead' } } });
    return (i) => ({ owner, patch, start: i });
  },
};

const median = (xs) => [...xs].sort((a, b) => a - b)[Math.floor(xs.length / 2)];
for (const shape of shapes) {
  const all = [];
  const last = [];
  for (let k = -2; k < repeats; k++) {
    const m = mix(K);
    m.sync(0);
    const spec = SHAPES[shape](m);
    const a = performance.now();
    let b = a;
    for (let i = 0; i < N; i++) {
      if (i === N - 1) b = performance.now();
      m.cue(spec(i));
    }
    const c = performance.now();
    m.close();
    if (k < 0) continue;
    all.push(c - a);
    last.push((c - b) * 1000);
  }
  console.log(
    `${shape.padEnd(8)} N=${N}  all ${median(all).toFixed(3)} ms  last ${median(last).toFixed(1)} us`,
  );
}
