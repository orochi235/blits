// Per-frame cost of the motions that borrow buffers for a call (src/nest.ts), one voice over every
// subject. Run by ab.sh with `AB_BENCH=bench/nest.mjs`; medians.mjs reads it as it does frame.mjs.
//   node bench/nest.mjs [form...]
// `ink`, `affine` and `quat` hold a tween in flight on that channel; `inks`, `affines` and `quats` a
// spring sent somewhere else every 20 frames, so it never rests. `lands` retargets every subject's
// spring every frame, and `reads` asks each subject's value and velocity back.
import { getHeapStatistics } from 'node:v8';
import { affine, ink, matrix, mix, oklab, quat, spring, sum, tween, vec } from '../dist/index.js';

const N = Number(process.env.N ?? 2000);
const FRAMES = Number(process.env.FRAMES ?? 600);
const forms = ['ink', 'affine', 'quat', 'inks', 'affines', 'quats', 'lands', 'reads'];
const only = process.argv.slice(2);
const chosen = only.length > 0 ? only : forms;
const subjects = Array.from({ length: N }, (_, i) => ({ i }));
const ease = (u) => u * u * (3 - 2 * u);
const turned = (a) => [0, 0, Math.sin(a / 2), Math.cos(a / 2)];
const ends = {
  ink: [ink, oklab(0xffe08a), oklab(0x8ab4ff)],
  affine: [affine, matrix({}), matrix({ x: 9, rotate: 1.2, scaleX: 2, skew: 0.2 })],
  quat: [quat, turned(0.1), turned(2)],
  vec: [() => vec(3, sum()), [0, 0, 0], [4, 1, 0]],
};

for (const [i, form] of chosen.entries()) {
  if (!forms.includes(form)) throw new Error(`no form ${form}`);
  const springs = form === 'lands' || ['inks', 'affines', 'quats'].includes(form);
  const [channel, from, to] =
    ends[form === 'lands' || form === 'reads' ? 'vec' : springs ? form.slice(0, -1) : form];
  const m = mix({ at: channel() });
  m.sync(0);
  const motion = springs ? spring('at', { from, to }) : tween('at', { from, to, ms: 1e6, ease });
  m.cue({ patch: motion, subjects, freeze: 'both' });
  const every = form === 'lands' ? 1 : 20;
  let out = 0;
  let now = 0;
  const frame = (f) => {
    now += 16;
    if (springs && f % every === 0) {
      const goal = (f / every) % 2 === 0 ? to : from;
      for (const s of subjects) motion.to(s, goal);
    }
    m.sync(now);
    for (const s of subjects) out += m.probe(s).at[0];
    if (form === 'reads') for (const s of subjects) out += motion.read(s).velocity[0];
  };
  const t0 = performance.now();
  frame(1);
  const first = performance.now() - t0;
  for (let f = 2; f <= 60; f++) frame(f);
  const each = new Float64Array(FRAMES);
  const before = getHeapStatistics().total_allocated_bytes;
  for (let f = 0; f < FRAMES; f++) {
    const t = performance.now();
    frame(f + 61);
    each[f] = performance.now() - t;
  }
  const kb = (getHeapStatistics().total_allocated_bytes - before) / FRAMES / 1024;
  const ms = each.reduce((a, b) => a + b, 0) / FRAMES;
  each.sort();
  const at = (p) => each[Math.ceil(FRAMES * p) - 1].toFixed(3).padStart(8);
  if (Number.isNaN(out)) throw new Error('a pose read NaN');
  console.log(
    `${String(i + 1).padStart(2)}/${chosen.length}  ${form.padEnd(7)} N=${String(N).padStart(6)} V=1` +
      `  ${ms.toFixed(3).padStart(8)} ms/frame  ${((ms * 1e6) / N).toFixed(0).padStart(5)} ns/subject·voice` +
      `  p50 ${at(0.5)}  p99 ${at(0.99)}  worst ${at(1)}  first ${first.toFixed(1).padStart(7)} ms` +
      `  gc ${String(0).padStart(4)} ${'0.0'.padStart(6)} ms  ${kb.toFixed(1).padStart(8)} kB/frame`,
  );
}
