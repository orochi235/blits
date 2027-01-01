// Per-frame cost of a mix at scene sizes. Run with `npm run bench`, which builds dist first.
// Rows print as they finish; `first` is the first frame, where each voice meets each subject;
// `p99` and `worst` are single frames, where a collection landing mid-frame shows; `gc` counts
// collections during the timed frames and the ms they paused for, and `kB/frame` is what a timed
// frame allocated, the row's own patches included; `p50` is the median frame, which other jobs on
// a shared node move less than the mean. WINDOW=2500 also prints the mean
// of each run of that many frames, for a cost that drifts as the run goes on.
import { PerformanceObserver } from 'node:perf_hooks';
import { getHeapStatistics } from 'node:v8';
import { createHistory } from '@weasel-js/history';
// A namespace, so a release missing an export still runs the rows that do not use it.
import * as blits from '../dist/index.js';

const {
  angle,
  color,
  ink,
  keys,
  kit,
  last,
  max,
  mix,
  mixHex,
  mul,
  oklab,
  patch,
  quat,
  spring,
  sum,
  tween,
  vec,
} = blits;

const K = kit({ gain: mul(), dark: max(), position: vec(3, sum()), color: last({ lerp: mixHex }) });
// The same with color averaging as `color()`, which runs on lanes where a packed color does not.
const KC = kit({ gain: mul(), dark: max(), position: vec(3, sum()), color: color() });
// And with it replacing as `color(last())`, which runs on lanes too.
const KL = kit({ gain: mul(), dark: max(), position: vec(3, sum()), color: color(last()) });
// And as `ink()`, which blends and travels round the hue. These rows used `color({ lerp: 'oklch' })`
// before 2026-11-21; a build without `ink` (before v0.16.0) cannot run them.
const KO =
  ink === undefined
    ? undefined
    : kit({ gain: mul(), dark: max(), position: vec(3, sum()), color: ink() });
const AMBER = oklab(0xffe08a);
const SKY = oklab(0x8ab4ff);
// Round the hue and back, half a turn a second, for the `ink` rows.
const hues = (v) =>
  keys(1000 + 170 * v, [
    { at: 0, delta: { gain: 1, color: v % 2 ? SKY : AMBER } },
    { at: 0.5, delta: { gain: 0.6, color: oklab(0xff4060) } },
    { at: 1, delta: { gain: 1, color: v % 2 ? SKY : AMBER } },
  ]);

let gcs = 0;
let paused = 0;
new PerformanceObserver((list) => {
  for (const entry of list.getEntries()) {
    gcs++;
    paused += entry.duration;
  }
}).observe({ entryTypes: ['gc'] });

const flicker = (v) =>
  patch(
    180 + v,
    (ph, s) => ({ gain: 0.2 + 0.8 * Math.abs(Math.sin(ph * Math.PI + s.seed)), dark: ph * 0.1 }),
    { writes: ['gain', 'dark'] },
  );

// `flicker` as keys.
const pulse = (v) =>
  keys(180 + v, [
    { at: 0, delta: { gain: 0.2, dark: 0 } },
    { at: 0.5, delta: { gain: 1, dark: 0.05 }, ease: (u) => u * u * (3 - 2 * u) },
    { at: 1, delta: { gain: 0.2, dark: 0.1 } },
  ]);

const bounce = () =>
  keys(1000, [
    { at: 0, delta: { gain: 1, position: [0, 0, 0] } },
    { at: 0.5, delta: { gain: 0.3, position: [5, 2, 0] }, ease: (u) => u * u * (3 - 2 * u) },
    { at: 1, delta: { gain: 1, position: [0, 0, 0] } },
  ]);

// Stateful, so a read back has state to restore from a kept copy and step forward.
const drift = () =>
  patch(0, (_p, _s, st) => ({ dark: st.state.x }), {
    writes: ['dark'],
    state: () => ({ x: 0 }),
    step: (st, dt) => {
      st.x += (1 - st.x) * Math.min(1, dt / 400);
    },
  });

// The same, sending an event at every step.
const chatter = () =>
  patch(0, (_p, _s, st) => ({ dark: st.state.x }), {
    writes: ['dark'],
    state: () => ({ x: 0 }),
    step: (st, dt, _s, setting) => {
      st.x += (1 - st.x) * Math.min(1, dt / 400);
      setting.send(st.x);
    },
  });

// weasel's tween-to-target shape as a spring: each subject heads somewhere of its own.
const settle = () => spring('position', { from: [0, 0, 0], to: (s) => [s.seed, 1, 0] });

// The same shape as a tween, long enough to stay in flight for the whole run, and as weasel's
// animator wrote it before there was one: a `fn` looking each subject's endpoints up per call.
// LONG=<ms> keeps a long row's tweens in flight past FRAMES=5000 (83 s), for a profile of the in-flight frame.
const LONG = Number(process.env.LONG ?? 10000);
// READS=read reads each `springs` voice's handle every frame, as weasel's animator reads its
// springs to report them; READS=landed asks the handle's `landed` instead.
const READS = process.env.READS;
const smooth = (u) => u * u * (3 - 2 * u);
const glideTo = () =>
  tween('position', { from: [0, 0, 0], to: (s) => [s.seed, 1, 0], ms: LONG, ease: smooth });
const tweenFn = () =>
  patch(
    LONG,
    (ph, s) => {
      const u = smooth(ph);
      return { position: [s.seed * u, u, 0] };
    },
    { writes: ['position'] },
  );

// Rotations: an angle, which sums the short way round, and a quat, which composes. Keys writing
// both across 0, a `fn` writing the angle past a whole turn, and a tween on it.
const KR = angle && quat ? kit({ heading: angle(), spin: quat() }) : null;
const sway = () =>
  keys(1000, [
    { at: 0, delta: { heading: 350, spin: [0, 0, 0, 1] } },
    { at: 0.5, delta: { heading: 10, spin: [0, Math.SQRT1_2, 0, Math.SQRT1_2] }, ease: smooth },
    { at: 1, delta: { heading: 350, spin: [0, 0, 0, 1] } },
  ]);
const veer = () =>
  patch(1000, (ph, s) => ({ heading: 720 * ph + s.seed }), { writes: ['heading'] });
const swing = () => tween('heading', { from: 0, to: (s) => 90 + s.seed, ms: LONG, ease: smooth });

// A voice per subject doing a tween's job, as keys and as a `fn`, each with its own endpoints.
const keysTo = (s) =>
  keys(LONG, [
    { at: 0, delta: { position: [0, 0, 0] } },
    { at: 1, delta: { position: [s.seed, 1, 0] }, ease: smooth },
  ]);
// The same as keys a second long that freezes at both ends, so a crowd row's clock reads its freezes.
const keysHeld = (s) =>
  keys(1000, [
    { at: 0, delta: { position: [0, 0, 0] } },
    { at: 1, delta: { position: [s.seed, 1, 0] }, ease: smooth },
  ]);
const fnTo = (s) =>
  patch(
    LONG,
    (ph) => {
      const u = smooth(ph);
      return { position: [s.seed * u, u, 0] };
    },
    { writes: ['position'] },
  );

// weasel's animator-on-blits shape: string ids, each node's endpoints held in a map by id.
const easeOut = (u) => 1 - (1 - u) ** 3;
const ends = new Map();
const weaselTween = () =>
  tween('position', {
    from: (id) => ends.get(id).from,
    to: (id) => ends.get(id).to,
    ms: LONG,
    ease: easeOut,
  });
const weaselFn = () =>
  patch(
    LONG,
    (ph, id) => {
      const { from: a, to: b } = ends.get(id);
      const u = easeOut(ph);
      return { position: [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u, 0] };
    },
    { writes: ['position'] },
  );

// A text run over 40 rows, the `k`th of 100 typing in over 2 s: each row types in after the last.
const RUN = 40;
const typing = (k) =>
  patch(
    2000,
    (ph, s) => {
      const u = Math.min(1, Math.max(0, (ph * 2000 - k * 20) / 300));
      return { gain: Math.min(1, Math.max(0, u * RUN - s.row)) };
    },
    { writes: ['gain'] },
  );

const rows = [
  ['fn', 100, 1],
  ['fn', 1000, 1],
  ['fn', 1000, 3],
  ['fn', 1000, 8],
  ['fn', 10000, 3],
  ['keys', 1000, 1],
  ['keys', 1000, 3],
  ['keys', 10000, 3],
  // Named `locus` in ledger rows before 2026-10-26; a build from before then ignores `role` here.
  ['role', 10000, 3],
  // `role` with a fourth member cued first and yet to start, as a handoff waiting on its start.
  ['rolewait', 10000, 3],
  // The same three voices weighted by a signal, and `mix.blend` between them, which is both.
  ['signal', 10000, 3],
  ['blend', 10000, 3],
  // A glow around a pointer circling a 100x100 grid, weighted to 0 beyond 8 cells (about 2% of
  // subjects), over a voice on every subject; and that voice alone, so the glow's cost is the
  // difference. A reach bounded to the glow would pay for 2% of it. `glowc` also writes color,
  // as the playground's glow does; a packed color runs on no lane, so the glow and the voice under it leave
  // the lanes together. `glowk` writes it to a `color()` channel instead,
  // and `glowl` to a `color(last())`. `glowkeys` is `glowc` as keys, which a subject at weight 0
  // does not read. `glowo` is `glowk` on an `ink()`, and `glowokeys` its keys,
  // lerped round the hue.
  ['glowbase', 10000, 1],
  ['glow', 10000, 2],
  ['glowc', 10000, 2],
  ['glowk', 10000, 2],
  ['glowl', 10000, 2],
  ['glowkeys', 10000, 2],
  ['glowo', 10000, 2],
  ['glowokeys', 10000, 2],
  // `glow` and `glowkeys` with the glow's signal bounded to its radius over the subjects' positions
  // (`within` on the cue), so a fill reads only the subjects within. `glowm` is `glow` with every
  // subject moving each frame, and `glowbm` it bounded, the index built again each frame.
  // GLOWR=<cells> widens the glow from 8: 27 covers about 20% of subjects, 55 about 60%.
  // `glowbn` is `glowb` weighted by `mix.around(pointer)`, which carries its own circle. `glowbf` is
  // `glowb` with 1% of subjects moving each frame, written into the array and `moved` called;
  // `glowbp` moves the same ones with `put`.
  ['glowb', 10000, 2],
  ['glowbn', 10000, 2],
  ['glowbf', 10000, 2],
  ['glowbp', 10000, 2],
  ['glowbkeys', 10000, 2],
  ['glowm', 10000, 2],
  ['glowbm', 10000, 2],
  // Keys voices over every subject lerping an `ink()` round the hue.
  ['hues', 10000, 2],
  // One voice per subject, each targeted at its own: magicsmoke's faults on one shared mix.
  ['own', 100, 1],
  ['own', 1000, 1],
  // Clips ten to a staggered span under one owner, a span cued every four frames: children
  // start and end, and spans fit, every few frames.
  ['spans', 1000, 1],
  // Voices naming two subjects each, so each has a lane of its own, all under one owner; `pairsfree` leaves
  // all but one of them out of it.
  ['pairs', 1000, 1],
  ['pairsfree', 1000, 1],
  // The same, each voice naming its subject with `subjects`.
  ['named', 100, 1],
  ['named', 1000, 1],
  ['named', 10000, 1],
  // One spring voice over every subject, and one per subject named with `subjects`.
  ['spring', 1000, 1],
  ['spring', 10000, 1],
  ['springs', 1000, 1],
  ['springs', 10000, 1],
  // One tween voice over every subject, one per subject, and a `fn` doing a tween's job.
  ['tween', 10000, 1],
  ['tweens', 10000, 1],
  ['tweens', 100000, 1],
  ['tweenfn', 10000, 1],
  // The tween voice weighted by a signal, which its lane reads per subject.
  ['tweensig', 10000, 1],
  ['keyses', 10000, 1],
  ['frozen', 10000, 1],
  // A tween voice per subject, with one stopped, its subject dropped, and a new one cued on it
  // every frame.
  ['churn', 10000, 1],
  // A tween voice per subject, with a voice over every subject replaced each frame.
  ['swap', 10000, 1],
  // The same with the voice over every subject a keys voice.
  ['swapkeys', 10000, 1],
  // A stepped voice and flickers that freeze after, under one owner, every clock's rate written each
  // frame; `FRAMES=5000` plays past the 256 clocks a voice keeps whole.
  ['rated', 1000, 3],
  ['fns', 10000, 1],
  // Half the subjects a tween voice of their own, half a `fn`, both writing `position`.
  ['mixed', 10000, 1],
  ['weasel', 10000, 1],
  ['weaselfn', 10000, 1],
  // `atRest` asked of every subject each frame, under a tween and a `fn` voice over all of them.
  ['rest', 10000, 2],
  // A probe of every subject each frame, then `atRest` of each, as a host skipping writes does.
  ['probed', 10000, 2],
  // Lanes fill every subject they have met: this one probes all 10k once, then 5% each frame.
  ['sparse', 10000, 1],
  // astv's text runs: 100 voices of 40 rows each, typing in one after another over 2 s and again,
  // shown frozen before and after; every row is probed once, then a view of 200 rows each frame.
  ['typing', 10000, 100],
  // Three keys voices over every subject, all probed once and then a view of 40% each frame,
  // which keeps their lanes busy.
  ['view', 10000, 3],
  // A keys, a `fn` and a tween voice writing an angle, the keys a quat too.
  ['turn', 10000, 3],
  // The same rows with lanes off, for the comparison in one run.
  ['keys-', 10000, 3],
  ['spring-', 10000, 1],
  ['tween-', 10000, 1],
  ['tweenfn-', 10000, 1],
  ['blend-', 10000, 3],
  ['glowbase-', 10000, 1],
  ['glow-', 10000, 2],
  ['glowc-', 10000, 2],
  ['glowkeys-', 10000, 2],
  ['glowo-', 10000, 2],
  ['glowokeys-', 10000, 2],
  ['glowb-', 10000, 2],
  ['glowm-', 10000, 2],
  ['glowbm-', 10000, 2],
  ['hues-', 10000, 2],
  ['probed-', 10000, 2],
  ['sparse-', 10000, 1],
  ['typing-', 10000, 100],
  ['view-', 10000, 3],
  ['turn-', 10000, 3],
  // Read through `pull` into one array per channel instead of a probe per subject.
  ['fn^', 10000, 3],
  ['keys^', 1000, 3],
  ['keys^', 10000, 3],
  ['spring^', 10000, 1],
  ['tween^', 10000, 1],
  ['tweenfn^', 10000, 1],
  ['glowbase^', 10000, 1],
  ['glow^', 10000, 2],
  ['glowc^', 10000, 2],
  ['glowk^', 10000, 2],
  ['glowl^', 10000, 2],
  ['glowkeys^', 10000, 2],
  ['glowo^', 10000, 2],
  ['glowokeys^', 10000, 2],
  ['glowb^', 10000, 2],
  ['glowbn^', 10000, 2],
  ['glowbf^', 10000, 2],
  ['glowbp^', 10000, 2],
  ['glowbkeys^', 10000, 2],
  ['glowm^', 10000, 2],
  ['glowbm^', 10000, 2],
  ['hues^', 10000, 2],
  ['keyses^', 10000, 1],
  ['frozen^', 10000, 1],
  ['churn^', 10000, 1],
  // weasel's churn: the stopped voice's subject leaves for good and a new one arrives, read by
  // `pull` over a fresh copy of the list kept dense by swapping the last subject into the gap.
  ['turnover^', 10000, 1],
  // weasel's animator on blits: a tween or spring voice per animation, read by `pull`.
  ['tweens^', 10000, 1],
  ['springs^', 10000, 1],
  ['fns^', 10000, 1],
  ['weasel^', 10000, 1],
  // A projection made and probed every frame, as a continuous scrub would: 500 ms ahead, and
  // 300 ms back on a mix keeping 5 s of history.
  ['ahead', 1000, 3],
  ['back', 1000, 3],
  // A read 5 s ahead of a stateful mix, past known events: a drift voice over every subject and
  // V-1 flicker voices starting 150 ms apart for three passes each, so it stops about 3(V-1) times.
  ['far', 1000, 8],
  ['far', 1000, 32],
  ['far', 10000, 8],
  // The same voices cued 150 ms apart on a mix keeping 5 s of history and its calls, sought back to
  // before the first and read ahead to where it was, so the tape's calls are events as well.
  ['redo', 1000, 8],
  ['redo', 1000, 32],
  // A mix keeping 5 s of history and its calls, synced and probed each frame; and the same sought
  // 300 ms back and to where it was before each sync, so every subject's record is put back at
  // its next probe. The difference is what a seek back and its return cost.
  ['kept', 1000, 3],
  ['seek', 1000, 3],
  ['kept', 10000, 3],
  ['seek', 10000, 3],
  // Those two with the stateful voice sending at each 5 ms step, drained every frame.
  ['sendkept', 1000, 3],
  ['sendseek', 1000, 3],
];

// FRAMES=20000 for a profile long enough to sample a fast row.
const frames = Number(process.env.FRAMES ?? 300);
const windowed = Number(process.env.WINDOW ?? 0);
// SHARE_FRAMES=<n> has a voice over every subject share one record for n frames, where the build can.
if (process.env.SHARE_FRAMES !== undefined) {
  const everyone = await import('../dist/engine/voice/records/everyone.js');
  everyone.setShareFrames?.(Number(process.env.SHARE_FRAMES));
}
// CALLS_OFF=0 runs a crowd of fn voices on lanes where nothing else would lane its channels.
if (process.env.CALLS_OFF !== undefined) {
  const qualify = await import('../dist/engine/lanes/qualify.js');
  qualify.setCallsOff?.(process.env.CALLS_OFF !== '0');
}
// UNWATCHED=1 has a debugger watch and hold each row's mix, then let it go, before the row cues.
const unwatched = process.env.UNWATCHED === '1';
// Row names after the script, `node bench/frame.mjs keys keys^`, run only those rows; `tweens:10000`
// only the one at that size; `fn-:10000:3`, a form at a size and voice count the list need not hold.
const only = process.argv.slice(2);
const chosen =
  only.length > 0
    ? [
        ...rows.filter(([form, n]) => only.includes(form) || only.includes(`${form}:${n}`)),
        ...only
          .map((a) => a.split(':'))
          .filter((p) => p.length === 3)
          .map(([form, n, v]) => [form, Number(n), Number(v)]),
      ]
    : rows;
// Padded to the longest of every row, so rows run in separate processes still line up.
const wide = Math.max(...rows.map(([form]) => form.length));
for (const [i, [form, n, voices]] of chosen.entries()) {
  const off = form.endsWith('-');
  const pulls = form.endsWith('^');
  const kind = off || pulls ? form.slice(0, -1) : form;
  const scrub = kind === 'ahead' || kind === 'back' || kind === 'far' || kind === 'redo';
  const sends = kind === 'sendkept' || kind === 'sendseek';
  const seeks = kind === 'seek' || kind === 'sendseek';
  const taped = kind === 'kept' || seeks || sends || kind === 'redo';
  const inks = kind === 'glowo' || kind === 'glowokeys' || kind === 'hues';
  const four = kind === 'glowk' || kind === 'glowl';
  if (inks && KO === undefined) throw new Error(`${form} needs ink(), which this build lacks`);
  const m = mix(
    kind === 'turn' ? KR : kind === 'glowk' ? KC : kind === 'glowl' ? KL : inks ? KO : K,
    {
      ...(kind === 'back' ? { history: { ms: 5000 }, stepMs: 5 } : {}),
      ...(taped ? { history: { ms: 5000, every: 50, tape: createHistory }, stepMs: 5 } : {}),
      lanes: !off,
      // RETARGETS=1 keeps each probed subject's last two poses, as `retargets: true` asks.
      ...(process.env.RETARGETS === '1' ? { retargets: true } : {}),
      // GRID=<ms> rounds the mix's sampling time onto a grid, so most frames hold their poses.
      ...(process.env.GRID !== undefined ? { grid: Number(process.env.GRID) } : {}),
    },
  );
  if (unwatched) {
    const entry = blits
      .watched()
      .entries()
      .find((e) => e.mix === m);
    entry.watch(() => {})();
    entry.hold().free();
  }
  const weasel = kind.startsWith('weasel');
  const turnover = kind === 'turnover';
  const glow = kind.startsWith('glow');
  const side = Math.round(Math.sqrt(n));
  const subjects = Array.from({ length: n }, (_, j) =>
    weasel
      ? `n${j}`
      : turnover
        ? j
        : glow
          ? { seed: j * 0.37, x: j % side, y: Math.floor(j / side) }
          : kind === 'typing'
            ? { seed: j * 0.37, row: j % 100 }
            : { seed: j * 0.37 },
  );
  if (weasel)
    for (let j = 0; j < n; j++)
      ends.set(`n${j}`, { from: [j, 300 - j, 0], to: [j + 500, 300 - j, 0] });
  const own =
    kind === 'own' ||
    kind === 'named' ||
    kind === 'springs' ||
    kind === 'tweens' ||
    kind === 'keyses' ||
    kind === 'frozen' ||
    kind === 'churn' ||
    kind === 'turnover' ||
    kind === 'swap' ||
    kind === 'swapkeys' ||
    kind === 'fns' ||
    kind === 'mixed' ||
    kind === 'pairs' ||
    kind === 'pairsfree' ||
    kind === 'spans';
  if (kind === 'own')
    for (const mine of subjects)
      m.cue({ patch: flicker(0), target: (s) => s === mine, loop: true });
  if (kind === 'named')
    for (const mine of subjects) m.cue({ patch: flicker(0), subjects: [mine], loop: true });
  if (kind.startsWith('pairs')) {
    const owner = m.owns({ weight: 0.5 });
    for (let k = 0; k < n; k++)
      m.cue({
        patch: flicker(0),
        subjects: [subjects[k], subjects[(k + 1) % n]],
        loop: true,
        ...(k === 0 || kind === 'pairs' ? { owner } : {}),
      });
  }
  const springs = [];
  if (kind === 'springs')
    for (const mine of subjects) springs.push([m.cue({ patch: settle(), subjects: [mine] }), mine]);
  // A span of ten clips every four frames, each starting 2 s after it is cued, so as many play.
  const reel = kind === 'spans' ? m.owns({ start: 0 }) : null;
  let spanned = 0;
  const nextSpan = (start) => {
    const s = m.span({ owner: reel, start, duration: 2000, order: 'stagger', share: 0.5 });
    for (let k = 0; k < 10; k++) {
      const mine = subjects[(spanned * 10 + k) % n];
      m.cue({ owner: s, patch: pulse(mine.seed * 1000), subjects: [mine], faster: 3, slower: 3 });
    }
    spanned++;
  };
  if (reel !== null) for (let k = 0; k < 30; k++) nextSpan(k * 66.8);
  const glideOf = (mine) =>
    turnover
      ? tween('position', { from: [mine, 0, 0], to: [mine, 1, 0], ms: LONG, ease: smooth })
      : glideTo();
  const handles =
    kind === 'tweens' ||
    kind === 'churn' ||
    kind === 'turnover' ||
    kind === 'swap' ||
    kind === 'swapkeys'
      ? subjects.map((mine) => m.cue({ patch: glideOf(mine), subjects: [mine] }))
      : [];
  // Replaces the voice of one subject a frame, walking through them all.
  let turn = 0;
  const swapped = kind === 'swap' ? flicker : kind === 'swapkeys' ? pulse : null;
  let shared = swapped === null ? null : m.cue({ patch: swapped(0), loop: true });
  const clocks = kind === 'rated' ? [m.owns({})] : [];
  const churn = () => {
    if (glow) aim();
    for (let j = 0; j < clocks.length; j++)
      clocks[j].rate = 1 + 0.5 * Math.sin(turn++ / 20) + (turn % 2) / 100;
    // `t`, not `m.now`: the first warm frame churns before its first sync, when `now` is NaN.
    if (reel !== null && turn++ % 4 === 0) nextSpan(t + 2000);
    if (shared !== null) {
      shared.fade({ over: 0 });
      shared = m.cue({ patch: swapped(turn++ % 3), loop: true });
      return;
    }
    if (turnover) {
      const k = (turn++ * 7919) % n;
      handles[k].fade({ over: 0 });
      m.drop(probed[k]);
      const fresh = n + turn;
      probed = probed.slice();
      probed[k] = probed[n - 1];
      handles[k] = handles[n - 1];
      probed[n - 1] = fresh;
      // As weasel's codec does: cue a tween resting where it starts, then retarget it at its start.
      const glide = tween('position', {
        from: [fresh, 0, 0],
        to: [fresh, 0, 0],
        ms: LONG,
        ease: smooth,
      });
      handles[n - 1] = m.cue({ patch: glide, subjects: [fresh] });
      glide.to(fresh, [fresh, 1, 0], 0);
      return;
    }
    if (kind !== 'churn') return;
    const k = turn++ % n;
    handles[k].fade({ over: 0 });
    m.drop(subjects[k]);
    handles[k] = m.cue({ patch: glideTo(), subjects: [subjects[k]] });
  };
  if (kind === 'frozen')
    for (const mine of subjects) m.cue({ patch: keysHeld(mine), subjects: [mine], freeze: 'both' });
  if (kind === 'keyses')
    for (const mine of subjects) m.cue({ patch: keysTo(mine), subjects: [mine], loop: true });
  if (kind === 'typing')
    for (let k = 0; k < voices; k++)
      m.cue({
        patch: typing(k),
        subjects: subjects.slice(k * 100, k * 100 + RUN),
        loop: true,
        freeze: 'both',
      });
  if (kind === 'fns')
    for (const mine of subjects) m.cue({ patch: fnTo(mine), subjects: [mine], loop: true });
  if (kind === 'mixed')
    subjects.forEach((mine, j) => {
      m.cue(
        j % 2 === 0
          ? { patch: glideTo(), subjects: [mine] }
          : { patch: fnTo(mine), subjects: [mine], loop: true },
      );
    });
  // Weighted per subject by a signal holding no state: three voices, or a blend between three.
  const by = (s) => 0.5 + 0.5 * Math.sin(s.seed);
  if (kind === 'blend')
    m.blend([flicker(0), flicker(1), flicker(2)], by, { fade: { in: 100 }, loop: true });
  const RADIUS = Number(process.env.GLOWR ?? 8);
  const pointer = { x: 0, y: 0, r: RADIUS };
  const near = (s) => Math.max(0, 1 - Math.hypot(s.x - pointer.x, s.y - pointer.y) / RADIUS);
  const few = kind === 'glowbf' || kind === 'glowbp';
  const bounded =
    kind === 'glowb' || kind === 'glowbkeys' || kind === 'glowbm' || kind === 'glowbn' || few;
  let wave = 0;
  const moving = kind === 'glowm' || kind === 'glowbm';
  const xy = glow ? new Float64Array(n * 2) : null;
  if (xy !== null)
    for (let j = 0; j < n; j++) {
      xy[2 * j] = subjects[j].x;
      xy[2 * j + 1] = subjects[j].y;
    }
  if (bounded) m.plot(subjects, xy, { cell: RADIUS });
  const aim = () => {
    const a = t / 2000;
    pointer.x = side / 2 + (side / 3) * Math.cos(a);
    pointer.y = side / 2 + (side / 3) * Math.sin(a);
    if (few) {
      // 1% of subjects, a different hundred each frame, each half a cell from its own.
      wave++;
      for (let k = 0; k < n / 100; k++) {
        const j = (wave * 7919 + k * 101) % n;
        const x = (j % side) + 0.5 * Math.sin(wave + j);
        const y = Math.floor(j / side) + 0.5 * Math.cos(wave + j);
        subjects[j].x = x;
        subjects[j].y = y;
        if (kind === 'glowbp') m.put(subjects[j], x, y);
        else {
          xy[2 * j] = x;
          xy[2 * j + 1] = y;
        }
      }
      if (kind === 'glowbf') m.moved();
    }
    if (!moving) return;
    // Each subject wobbles about its cell, half a cell each way.
    const u = t / 300;
    for (let j = 0; j < n; j++) {
      const s = subjects[j];
      s.x = (j % side) + 0.5 * Math.sin(u + j);
      s.y = Math.floor(j / side) + 0.5 * Math.cos(u + j);
      xy[2 * j] = s.x;
      xy[2 * j + 1] = s.y;
    }
    if (bounded) m.moved();
  };
  if (glow) m.cue({ patch: flicker(0), loop: true });
  const within = bounded ? { within: pointer } : {};
  if (kind === 'glow' || kind === 'glowb' || kind === 'glowm' || kind === 'glowbm' || few)
    m.cue({
      patch: patch(1000, () => ({ gain: 1.5 }), { writes: ['gain'] }),
      weight: near,
      loop: true,
      ...within,
    });
  if (kind === 'glowbn')
    m.cue({
      patch: patch(1000, () => ({ gain: 1.5 }), { writes: ['gain'] }),
      weight: m.around(pointer),
      loop: true,
    });
  if (kind === 'glowk' || kind === 'glowl' || kind === 'glowo')
    m.cue({
      patch: patch(1000, () => ({ gain: 1.5, color: AMBER }), { writes: ['gain', 'color'] }),
      weight: near,
      loop: true,
    });
  if (kind === 'glowc')
    m.cue({
      patch: patch(1000, () => ({ gain: 1.5, color: 0xffe08a }), { writes: ['gain', 'color'] }),
      weight: near,
      loop: true,
    });
  if (kind === 'glowkeys' || kind === 'glowbkeys')
    m.cue({
      patch: keys(1000, [
        { at: 0, delta: { gain: 1.5, color: 0xffe08a } },
        { at: 1, delta: { gain: 1.2, color: 0xffffff } },
      ]),
      weight: near,
      loop: true,
      ...within,
    });
  if (kind === 'glowokeys')
    m.cue({
      patch: keys(1000, [
        { at: 0, delta: { gain: 1.5, color: AMBER } },
        { at: 1, delta: { gain: 1.2, color: SKY } },
      ]),
      weight: near,
      loop: true,
    });
  const later = kind === 'far' || kind === 'redo';
  // The flicker voices of `far` and `redo`, the `k`th starting 150 ms after the one before.
  const cueLater = (k, start) =>
    m.cue({
      patch: flicker(k % 3),
      fade: { in: 100 },
      loop: 3,
      ...(start === undefined ? {} : { start }),
    });
  if (kind === 'far') for (let k = 1; k < voices; k++) cueLater(k, 450 + 150 * k);
  if (kind === 'rolewait') m.cue({ patch: flicker(3), role: 'one', start: 1e9, loop: true });
  for (
    let v = 0;
    !own && !glow && kind !== 'blend' && kind !== 'typing' && v < (later ? 1 : voices);
    v++
  ) {
    const p =
      kind === 'keys' || kind === 'view'
        ? bounce()
        : kind === 'turn'
          ? [sway, veer, swing][v]()
          : kind === 'spring'
            ? settle()
            : kind === 'tween' ||
                kind === 'tweensig' ||
                ((kind === 'rest' || kind === 'probed') && v === 0)
              ? glideTo()
              : kind === 'tweenfn'
                ? tweenFn()
                : kind === 'weasel'
                  ? weaselTween()
                  : kind === 'weaselfn'
                    ? weaselFn()
                    : (scrub || taped || kind === 'rated') && v === 0
                      ? sends
                        ? chatter()
                        : drift()
                      : kind === 'hues'
                        ? hues(v)
                        : flicker(v);
    const cued = m.cue({
      ...(kind === 'rated' ? { owner: clocks[0], freeze: 'after' } : {}),
      patch: p,
      fade: { in: 100 },
      role: kind === 'role' || kind === 'rolewait' ? 'one' : undefined,
      weight: kind === 'signal' || kind === 'tweensig' ? by : undefined,
      loop: true,
    });
    if (kind === 'rated') clocks.push(cued);
  }
  // RETARGET=1 cues a `from: 'current'` voice that reaches no subject, so the mix keeps poses as a
  // host that retargets has it do.
  if (process.env.RETARGET === '1')
    m.cue({
      patch: blits.keys(1000, [{ at: 1, delta: { gain: 1 } }]),
      from: 'current',
      target: () => false,
    });
  let probed =
    kind === 'sparse'
      ? subjects.filter((_, j) => j % 20 === 0)
      : kind === 'typing'
        ? subjects.slice(0, 200)
        : kind === 'view'
          ? subjects.slice(0, n * 0.4)
          : subjects;
  // OUT=blank probes into a pose of the mix's own shape instead of a host's `{}`.
  const scratch = process.env.OUT === 'blank' ? m.pose() : {};
  const columns = {
    gain: new Float64Array(n),
    dark: new Float64Array(n),
    position: new Float64Array(n * 3),
    color: new Float64Array(inks ? n * 5 : four ? n * 4 : n),
  };
  // Indexed, not `for...of`: an iterator V8 leaves unoptimized in some processes and not others
  // allocates a result a subject, about 390 kB a frame at 10,000 (`glow`, 2026-10-20).
  const read = (list) => {
    if (kind === 'rest') for (let j = 0; j < list.length; j++) m.atRest(list[j]);
    else if (kind === 'probed')
      for (let j = 0; j < list.length; j++) {
        m.probe(list[j], scratch);
        m.atRest(list[j]);
      }
    else if (pulls) m.pull(list, columns);
    else for (let j = 0; j < list.length; j++) m.probe(list[j], scratch);
    if (sends) m.drain();
    if (READS === 'read')
      for (let j = 0; j < springs.length; j++) springs[j][0].read(springs[j][1]);
    else if (READS === 'landed') for (let j = 0; j < springs.length; j++) springs[j][0].landed;
  };
  let t = 0;
  let first = 0;
  // `redo` plays on until its last voice is cued, then goes back to before the first.
  const warm = kind === 'redo' ? 30 + Math.ceil((150 * voices) / 16.7) : 30;
  let cued = 1;
  for (let f = 0; f < warm; f++) {
    const f0 = performance.now();
    t += 16.7;
    churn();
    m.sync(t);
    if (kind === 'redo' && cued < voices && m.now >= 450 + 150 * cued) cueLater(cued++);
    read(f === 0 ? subjects : probed);
    if (f === 0) first = performance.now() - f0;
  }
  const until = m.now;
  if (kind === 'redo') m.seek(450);
  await new Promise((r) => setTimeout(r, 0));
  const before = gcs;
  const pausedBefore = paused;
  const allocatedBefore = getHeapStatistics().total_allocated_bytes;
  const each = new Float64Array(frames);
  for (let f = 0; f < frames; f++) {
    const f0 = performance.now();
    if (scrub) {
      const p = m.project(
        kind === 'ahead'
          ? t + 500
          : kind === 'far'
            ? t + 5000
            : kind === 'redo'
              ? until
              : t - 300 + (f % 20) * 5,
      );
      for (let j = 0; j < probed.length; j++) p.probe(probed[j], scratch);
    } else {
      t += 16.7;
      churn();
      if (seeks) {
        const now = m.now;
        m.seek(now - 300);
        m.seek(now);
      }
      m.sync(t);
      read(probed);
    }
    each[f] = performance.now() - f0;
    if (windowed > 0 && (f + 1) % windowed === 0) {
      let sum = 0;
      for (let g = f + 1 - windowed; g <= f; g++) sum += each[g];
      console.log(
        `      frames ${String(f + 1).padStart(6)}  ${(sum / windowed).toFixed(3).padStart(8)} ms/frame`,
      );
    }
  }
  const kb = (getHeapStatistics().total_allocated_bytes - allocatedBefore) / frames / 1024;
  const ms = each.reduce((a, b) => a + b, 0) / frames;
  each.sort();
  const p50 = each[(frames - 1) >> 1];
  const p99 = each[Math.ceil(frames * 0.99) - 1];
  const worst = each[frames - 1];
  await new Promise((r) => setTimeout(r, 0));
  // FIELDS=1, under node --allow-natives-syntax, prints the probe's out object as V8 holds it.
  if (process.env.FIELDS === '1') new Function('o', '%DebugPrint(o)')(scratch);
  const ns = (ms * 1e6) / (n * voices);
  console.log(
    `${String(i + 1).padStart(2)}/${chosen.length}  ${form.padEnd(wide)} N=${String(n).padStart(6)} V=${voices}` +
      `  ${ms.toFixed(3).padStart(8)} ms/frame  ${ns.toFixed(0).padStart(5)} ns/subject·voice` +
      `  p50 ${p50.toFixed(3).padStart(8)}  p99 ${p99.toFixed(3).padStart(8)}  worst ${worst.toFixed(3).padStart(8)}` +
      `  first ${first.toFixed(1).padStart(7)} ms` +
      `  gc ${String(gcs - before).padStart(4)} ${(paused - pausedBefore).toFixed(1).padStart(6)} ms` +
      `  ${kb.toFixed(1).padStart(8)} kB/frame`,
  );
}
