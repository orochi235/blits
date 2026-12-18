// Per-frame cost of stepped voices under two owners, one voice a subject, where a frame has to find
// when a clock reached a time: a start, an end, or the start run back to. Run by ab.sh with
// `AB_BENCH=bench/owned.mjs`; medians.mjs reads it as it does frame.mjs.
//   node bench/owned.mjs [form...]
// `meet` cues every voice afresh each 20 frames, so each subject's start is looked up. `ends` holds
// voices past their end, which a seek that keeps state took them over. `turns` turns the inner owner
// round every 10 frames, across each voice's start, so past clocks build up. `still` plays on untouched.
// `written` writes the rate of one staggered voice every frame and meets 20 subjects afresh in each, so
// their starts are looked up among all the clocks it has had.
import { getHeapStatistics } from 'node:v8';
import { createHistory } from '@weasel-js/history';
import { mix, patch, sum } from '../dist/index.js';

const N = Number(process.env.N ?? 500);
const FRAMES = Number(process.env.FRAMES ?? 600);
const forms = ['meet', 'ends', 'turns', 'still', 'written'];
const only = process.argv.slice(2);
const chosen = only.length > 0 ? only : forms;
const subjects = Array.from({ length: N }, (_, i) => ({ i }));
const stepped = (ms) =>
  patch(ms, (_u, _s, { state }) => ({ x: state.n }), {
    writes: ['x'],
    state: () => ({ n: 0 }),
    step: (s, dt) => {
      s.n += dt;
    },
  });

for (const [i, form] of chosen.entries()) {
  if (!forms.includes(form)) throw new Error(`no form ${form}`);
  // Under history an owner keeps the voices that fade, so `meet` would pile up every crowd.
  const opts = form === 'meet' ? {} : { history: { ms: 1000, tape: createHistory } };
  const m = mix({ x: sum() }, opts);
  m.sync(0);
  const outer = m.owns({});
  const inner = m.owns({ owner: outer });
  // Keeps the owners in the mix between crowds.
  m.cue({ owner: inner, patch: stepped(1e9), subjects: [subjects[0]], freeze: 'both' });
  const delay = (s) => (s.i % 10) * 8;
  let crowd = [];
  const cue = (ms) => {
    crowd = subjects.map((s) =>
      m.cue({
        owner: inner,
        patch: stepped(ms),
        subjects: [s],
        stagger: delay,
        loop: false,
        freeze: 'both',
      }),
    );
  };
  const t0 = performance.now();
  let written = null;
  if (form === 'written')
    written = m.cue({ owner: inner, patch: stepped(1e9), stagger: delay, freeze: 'both' });
  else cue(form === 'ends' ? 100 : 1e9);
  let out = 0;
  let now = 0;
  const frame = (f) => {
    now += 16;
    if (form === 'meet' && f % 20 === 0) {
      for (const h of crowd) h.fade({ over: 0 });
      cue(1e9);
    }
    if (form === 'turns' && f % 10 === 0) inner.rate = (f / 10) % 2 === 0 ? 1 : -1;
    m.sync(now);
    if (written !== null) {
      written.rate = 1 + (f % 2);
      for (let i = 0; i < 20; i++) out += m.probe({ i }).x;
      return;
    }
    for (const s of subjects) out += m.probe(s).x;
    if (form === 'ends' && f % 20 === 10) inner.seek(50 + (f % 40) * 10, { state: 'keep' });
  };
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
    `${String(i + 1).padStart(2)}/${chosen.length}  ${form.padEnd(6)} N=${String(N).padStart(6)} V=1` +
      `  ${ms.toFixed(3).padStart(8)} ms/frame  ${((ms * 1e6) / N).toFixed(0).padStart(5)} ns/subject·voice` +
      `  p50 ${at(0.5)}  p99 ${at(0.99)}  worst ${at(1)}  first ${first.toFixed(1).padStart(7)} ms` +
      `  gc ${String(0).padStart(4)} ${'0.0'.padStart(6)} ms  ${kb.toFixed(1).padStart(8)} kB/frame`,
  );
}
