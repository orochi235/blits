// Frame cost of weights that read input signals: a level, a host's own input per subject, a follower
// over a level, and a wrapper over one with an `around` ball, probed. Run two revisions with
//   AB_BENCH=bench/inputs.mjs bench/ab.sh <rev-a> <rev-b> <rounds> [rows...]
import { performance } from 'node:perf_hooks';
import { input, kit, level, mix, patch, peak, slew, sum } from '../dist/index.js';

const N = 10_000;
const FRAMES = Number(process.env.FRAMES ?? 300);
const WARM = 100;

const weights = {
  level: ({ knob }) => knob,
  own: () => input((s) => s.w),
  nest: ({ knob }) =>
    peak(
      knob,
      input((s) => s.w),
    ),
  slew: ({ knob }) => slew(knob, { riseMs: 500, fallMs: 500 }),
  ball: ({ knob, near }) => input((s, st) => knob(s, st) * near(s, st), [knob, near]),
};

function run(name, history) {
  const m = mix(kit({ x: sum() }), history ? { history: { ms: 200, inputs: true } } : {});
  const subjects = Array.from({ length: N }, (_, i) => ({ w: (i % 10) / 10 }));
  const xy = new Float64Array(2 * N);
  for (let i = 0; i < N; i++) {
    xy[2 * i] = i % 100;
    xy[2 * i + 1] = Math.floor(i / 100);
  }
  m.plot(subjects, xy);
  const knob = level(0.5);
  const near = m.around({ x: 50, y: 50, r: 40 });
  m.cue({
    patch: patch(1000, (p) => ({ x: p }), { writes: ['x'] }),
    loop: true,
    weight: weights[name]({ knob, near }),
  });
  const out = { x: 0 };
  const took = [];
  for (let f = 0; f < WARM + FRAMES; f++) {
    knob.set(0.5 + 0.4 * Math.sin(f / 20));
    const from = performance.now();
    m.sync(f * 16.7);
    for (const s of subjects) m.probe(s, out);
    if (f >= WARM) took.push(performance.now() - from);
  }
  took.sort((a, b) => a - b);
  return took[took.length >> 1];
}

const asked = process.argv.slice(2);
for (const name of Object.keys(weights))
  for (const history of [false, true]) {
    const row = history ? `${name}+rec` : name;
    if (asked.length > 0 && !asked.includes(row)) continue;
    console.log(`${row}\t${run(name, history).toFixed(3)} ms`);
  }
