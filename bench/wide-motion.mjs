// What one voice playing a tween on N subjects costs to meet, fade out, and drop: `first` is the first frame's
// probes, which open a run each, `leave` the frame it leaves in, and `drop` a drop of every subject after
// that. `named` names its subjects and `all` plays over every one; the subjects are objects.
//   node bench/wide-motion.mjs [N...]     default 200000
// Compare builds with `AB_BENCH=bench/wide-motion.mjs bench/ab.sh <rev-a> <rev-b> <rounds> 200000`.
import { kit, mix, sum, tween } from '../dist/index.js';

const sizes = process.argv.length > 2 ? process.argv.slice(2).map(Number) : [200000];
const K = kit({ x: sum() });
const run = (n, named) => {
  const cells = Array.from({ length: n }, (_, i) => ({ i }));
  const m = mix(K);
  m.sync(0);
  const p = tween('x', { from: 0, to: 10, ms: 1000 });
  const h = m.cue(named ? { patch: p, subjects: cells } : { patch: p });
  const timed = (body) => {
    const t0 = performance.now();
    body();
    return performance.now() - t0;
  };
  const first = timed(() => {
    m.sync(16);
    for (const s of cells) m.probe(s);
  });
  const leave = timed(() => {
    h.fade({ over: 0 });
    m.sync(32);
  });
  const drop = timed(() => {
    for (const s of cells) m.drop(s);
  });
  if (p.read(cells[0], 5) !== undefined) throw new Error('a dropped subject keeps its run');
  return [first, leave, drop];
};
for (let i = 0; i < 5; i++) for (const named of [false, true]) run(5000, named);
for (const n of sizes)
  for (const named of [true, false]) {
    const took = Array.from({ length: 5 }, () => run(n, named));
    const [first, leave, drop] = [0, 1, 2].map((k) =>
      took
        .map((t) => t[k])
        .sort((a, b) => a - b)[2]
        .toFixed(2)
        .padStart(9),
    );
    console.log(
      `${named ? 'named' : 'all  '} N=${n}  first ${first} ms  leave ${leave} ms  drop ${drop} ms`,
    );
  }
