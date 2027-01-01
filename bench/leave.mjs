// What many one-subject tweens cost from the cue until they leave: cueing N, the first frame, fading them
// all out at once with the frame they leave on, and the one after, in a fresh mix each round. A tween that
// only reaches its end holds there, and never leaves.
//   node bench/leave.mjs [N] [rounds]   HISTORY=1 keeps history, so they are kept as gone voices
import { kit, mix, sum, tween, vec } from '../dist/index.js';

const N = Number(process.argv[2] ?? 10000);
const rounds = Number(process.argv[3] ?? 9);
const K = kit({ position: vec(3, sum()) });
const opts = process.env.HISTORY ? { history: { ms: 1000 } } : {};
const parts = { cue: [], first: [], leave: [], after: [], all: [] };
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
  const voices = subjects.map((s) =>
    m.cue({
      patch: tween('position', { from: [0, 0, 0], to: [s.seed, 1, 0], ms: 100 }),
      subjects: [s],
    }),
  );
  const got = { cue: performance.now() - from, first: frame(16) };
  const ending = performance.now();
  for (const v of voices) v.fade({ over: 0 });
  frame(32);
  got.leave = performance.now() - ending;
  got.after = frame(48);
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
