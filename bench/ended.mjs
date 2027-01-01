// What a frame costs in which N voices end, each one subject's tween on a patch of its own, as weasel's
// animator plays them: for each, `handle.fade({ over: 0 })`, then `mix.drop(subject)`. `left` fades them
// all a frame before the drops, so the motions have left when their subjects are dropped.
//   node bench/ended.mjs [N...]     default 625 1250 2500 5000
// Compare builds with `AB_BENCH=bench/ended.mjs bench/ab.sh <rev-a> <rev-b> <rounds> 625 1250 2500 5000`.
import { kit, mix, sum, tween } from '../dist/index.js';

const sizes = process.argv.length > 2 ? process.argv.slice(2).map(Number) : [625, 1250, 2500, 5000];
const K = kit({ x: sum() });
const run = (n, history, left) => {
  const m = mix(K, history ? { history: { ms: 5000 } } : {});
  m.sync(0);
  const voices = Array.from({ length: n }, (_, i) => {
    // Held, as an animation's record holds its patch.
    const p = tween('x', { from: 0, to: 10, ms: 1000 });
    return { key: `k${i}`, p, handle: m.cue({ patch: p, subjects: [`k${i}`] }) };
  });
  for (let t = 16; t <= 160; t += 16) {
    m.sync(t);
    for (const v of voices) m.probe(v.key);
  }
  if (left) {
    for (const v of voices) v.handle.fade({ over: 0 });
    m.sync(168);
  }
  const t0 = performance.now();
  for (const v of voices) {
    if (!left) v.handle.fade({ over: 0 });
    m.drop(v.key);
  }
  m.sync(176);
  return performance.now() - t0;
};
// Warm on a small mix, so the first size is not also the compile.
for (let i = 0; i < 10; i++)
  for (const h of [false, true]) for (const l of [false, true]) run(200, h, l);
const ms = (...a) => {
  const took = [run(...a), run(...a), run(...a)].sort((x, y) => x - y);
  return took[1].toFixed(2).padStart(9);
};
for (const [i, n] of sizes.entries())
  console.log(
    `${i + 1}/${sizes.length}  N=${String(n).padStart(5)}  ended ${ms(n, false, false)} ms` +
      `  left ${ms(n, false, true)} ms  ended, history ${ms(n, true, false)} ms` +
      `  left, history ${ms(n, true, true)} ms`,
  );
