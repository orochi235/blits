// What many one-subject tweens cost from the cue to the end: cueing N, one frame midway, the frame they
// all finish on, and the one after, in a fresh mix each round.
//   node bench/finish.mjs [N] [rounds]   HISTORY=1 keeps history, so they stay as gone voices
import { kit, mix, sum, tween, vec } from '../dist/index.js';

const N = Number(process.argv[2] ?? 10000);
const rounds = Number(process.argv[3] ?? 9);
const K = kit({ position: vec(3, sum()) });
const opts = process.env.HISTORY ? { history: { ms: 1000 } } : {};
const parts = { cue: [], first: [], finish: [], after: [], all: [] };
const median = (xs) => [...xs].sort((a, b) => a - b)[xs.length >> 1];
for (let r = 0; r < rounds; r++) {
  const m = mix(K, opts);
  const subjects = Array.from({ length: N }, (_, j) => ({ seed: j }));
  const out = {};
  const frame = (t) => {
    const from = performance.now();
    m.sync(t);
    for (const s of subjects) m.probe(s, out);
    return performance.now() - from;
  };
  m.sync(0);
  const from = performance.now();
  for (const s of subjects)
    m.cue({
      patch: tween('position', { from: [0, 0, 0], to: [s.seed, 1, 0], ms: 100 }),
      subjects: [s],
    });
  const got = {
    cue: performance.now() - from,
    first: frame(16),
    finish: frame(120),
    after: frame(136),
  };
  let all = 0;
  for (const k in got) {
    parts[k].push(got[k]);
    all += got[k];
  }
  parts.all.push(all);
  await new Promise((res) => setTimeout(res, 0));
}
console.log(
  `N=${N}  ${Object.entries(parts)
    .map(([k, xs]) => `${k} ${median(xs).toFixed(1)}`)
    .join('  ')} ms  (medians of ${rounds})`,
);
