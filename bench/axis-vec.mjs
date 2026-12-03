// Per-frame cost of `pull` over a 9-axis vec: every axis a sum (`plain`), one axis of nine an angle
// as a rect pose has (`mixed`, the turn-per-axis lane), every axis an angle (`angles`), and sums
// with a mul axis among them (`own`, folded on a lane through the channel's own fold). `generic`
// is `mixed` with lanes off, the path such a vec took before it had a lane entry. `quat` is nine
// axes of which four are one `quat` member (sum, sum, quat, sum, angle, sum), folded on a lane
// through its own fold, and `quatoff` the same with lanes off. Two scenes: one looping keys over
// every subject, and one spring per subject, weasel's animator shape.
//   node bench/axis-vec.mjs [--rounds N] [--frames N] [--out runs.jsonl] [--modes a,b] [--scenes a,b]
//     [--sizes N,N] [--label L]
// `--modes`, `--scenes` and `--sizes` run only those, as for a profile of one case; `--label` (default: `LINEAGE_REV`, which bench/lineage.sh sets)
// is written into each JSON line, to tell builds apart.
// Each run appends one JSON line holding every timed frame's ms; the table is the median of those
// per run, then the median of runs. Modes interleave within each round. Build dist first.
import { appendFileSync } from 'node:fs';
import { hostname, loadavg } from 'node:os';
import * as blits from '../dist/index.js';

const { angle, keys, kit, mix, mul, quat, spring, sum, vec } = blits;

const args = process.argv.slice(2);
if (args.includes('-h') || args.includes('--help')) {
  console.log(
    'usage: node bench/axis-vec.mjs [--rounds N] [--frames N] [--out runs.jsonl] [--modes a,b] [--scenes keys,springs] [--sizes 1000,10000] [--label L]',
  );
  process.exit(0);
}
const flag = (name, dflt) => {
  const i = args.indexOf(name);
  return i < 0 ? dflt : args[i + 1];
};
for (let i = 0; i < args.length; i += 2)
  if (
    !['--rounds', '--frames', '--out', '--modes', '--scenes', '--sizes', '--label'].includes(
      args[i],
    )
  ) {
    console.error(`bench/axis-vec.mjs: unknown flag ${args[i]}`);
    process.exit(2);
  }
const ROUNDS = Number(flag('--rounds', 5));
const FRAMES = Number(flag('--frames', 600));
const OUT = flag('--out', undefined);
const LABEL = flag('--label', process.env.LINEAGE_REV);
const WARM = 30;
const TURN = 2 * Math.PI;

const nine = (of) => Array.from({ length: 9 }, (_, i) => of(i));
const MODES = {
  plain: { pose: vec(9, sum()), lanes: true },
  mixed: { pose: vec(nine((i) => (i === 4 ? angle({ turn: TURN }) : sum()))), lanes: true },
  angles: { pose: vec(9, angle({ turn: TURN })), lanes: true },
  own: { pose: vec(nine((i) => (i === 2 || i === 3 ? mul() : sum()))), lanes: true },
  generic: { pose: vec(nine((i) => (i === 4 ? angle({ turn: TURN }) : sum()))), lanes: false },
  quat: {
    pose: () => vec([sum(), sum(), quat(), sum(), angle({ turn: TURN }), sum()]),
    lanes: true,
  },
  quatoff: {
    pose: () => vec([sum(), sum(), quat(), sum(), angle({ turn: TURN }), sum()]),
    lanes: false,
  },
};
const PICKED = flag('--modes', undefined)?.split(',') ?? Object.keys(MODES);
for (const m of PICKED)
  if (!(m in MODES)) {
    console.error(`bench/axis-vec.mjs: unknown mode ${m}`);
    process.exit(2);
  }
const SIZES = (flag('--sizes', undefined)?.split(',') ?? [1000, 10000]).map(Number);
const SCENES = flag('--scenes', undefined)?.split(',') ?? ['keys', 'springs'];
for (const s of SCENES)
  if (s !== 'keys' && s !== 'springs') {
    console.error(`bench/axis-vec.mjs: unknown scene ${s}`);
    process.exit(2);
  }
for (const n of SIZES)
  if (!(n >= 1 && Number.isInteger(n))) {
    console.error(`bench/axis-vec.mjs: a size is a whole number above 0, not ${n}`);
    process.exit(2);
  }

const atPlain = (base, k) => nine((i) => base + 0.37 * i + (i === 4 ? 2.9 * k : k));
/** `at` for the quat modes: axes 2 to 5 a unit quaternion turning with `base` and `k`. */
const atQuat = (base, k) => {
  const v = atPlain(base, k);
  const h = 0.25 * (base + k);
  v.splice(2, 4, Math.sin(h) * 0.6, Math.sin(h) * 0.8, 0, Math.cos(h));
  return v;
};

function frameTimes(mode, scene, n) {
  const { pose: made, lanes } = MODES[mode];
  // A quat mode's channel is made here, so a build whose vec cannot take it fails only its own rows.
  const pose = typeof made === 'function' ? made() : made;
  const at = mode.startsWith('quat') ? atQuat : atPlain;
  const m = mix(kit({ pose }), { lanes, name: `axis-vec ${mode}` });
  const subjects = Array.from({ length: n }, (_, id) => ({ id }));
  if (scene === 'keys')
    m.cue({
      patch: keys(900, [
        { at: 0, delta: { pose: at(1, 1) } },
        { at: 0.5, delta: { pose: at(1.5, -1) } },
        { at: 1, delta: { pose: at(1, 1) } },
      ]),
      loop: true,
    });
  else
    for (const s of subjects)
      m.cue({
        patch: spring('pose', {
          from: at(0, 1),
          to: at(0.1 * (s.id % 7), -1),
          stiffness: 120,
          damping: 1.5,
          settle: 0,
        }),
        subjects: [s],
      });
  const columns = { pose: new Float64Array(n * 9) };
  const ms = [];
  let t = 0;
  for (let f = 0; f < WARM + FRAMES; f++) {
    t += 16.7;
    const t0 = performance.now();
    m.sync(t);
    m.pull(subjects, columns);
    const dt = performance.now() - t0;
    if (f >= WARM) ms.push(dt);
  }
  return ms;
}

const median = (xs) => {
  const s = [...xs].sort((a, b) => a - b);
  const h = s.length >> 1;
  return s.length % 2 ? s[h] : (s[h - 1] + s[h]) / 2;
};

const host = hostname().split('.')[0];
const medians = new Map();
const total = ROUNDS * SCENES.length * SIZES.length * PICKED.length;
let done = 0;
for (let r = 1; r <= ROUNDS; r++)
  for (const scene of SCENES)
    for (const n of SIZES)
      for (const mode of PICKED) {
        const ms = frameTimes(mode, scene, n);
        const med = median(ms);
        done++;
        const key = `${scene.padEnd(8)} ${String(n).padStart(6)} ${mode.padEnd(8)}`;
        medians.set(key, [...(medians.get(key) ?? []), med]);
        console.log(
          `${String(done).padStart(3)}/${total} round ${r} ${key} ${med.toFixed(3).padStart(8)} ms/frame`,
        );
        if (OUT !== undefined)
          appendFileSync(
            OUT,
            `${JSON.stringify({ label: LABEL, host, load: loadavg()[0], node: process.version, round: r, scene, n, mode, frames: FRAMES, warm: WARM, median: med, ms })}\n`,
          );
      }

console.log(`\n# ${host}, ${ROUNDS} rounds of ${FRAMES} frames: median of per-run medians`);
console.log('scene         N mode      ms/frame  vs plain');
for (const [key, ms] of medians) {
  const plain = median(medians.get(`${key.slice(0, 16)}plain   `) ?? [Number.NaN]);
  const m = median(ms);
  console.log(`${key} ${m.toFixed(3).padStart(8)}  ${(m / plain).toFixed(2).padStart(7)}×`);
}
