// How often a ticker wakes over a playing mix with no grid and on a grid, on a simulated 60 Hz
// display: animation frames it ran, syncs it made, and `after` calls. Run after `npx tsc -b`:
//   node bench/ticker-wakes.mjs [seconds]
import * as blits from '../dist/index.js';

const { kit, mix, patch, sum, ticker } = blits;
const seconds = Number(process.argv[2] ?? 10);
const VSYNC = 1000 / 60;

function run(grid) {
  let clock = 0;
  const timers = [];
  const real = { setTimeout: globalThis.setTimeout, clearTimeout: globalThis.clearTimeout };
  globalThis.setTimeout = (fn, ms) => {
    const t = { at: clock + Math.max(0, ms), fn };
    timers.push(t);
    return t;
  };
  globalThis.clearTimeout = (t) => {
    const i = timers.indexOf(t);
    if (i >= 0) timers.splice(i, 1);
  };
  let queued = [];
  let frames = 0;
  let syncs = 0;
  let afters = 0;
  try {
    const K = kit({ x: sum() });
    const m = mix(K, { listed: false, ...(grid === undefined ? {} : { grid }) });
    m.cue({ patch: patch(1000, (p) => ({ x: p }), { writes: ['x'] }), loop: true });
    const sync = m.sync.bind(m);
    m.sync = (t) => {
      syncs++;
      sync(t);
    };
    const tk = ticker({ raf: (cb) => queued.push(cb), now: () => clock });
    tk.add(m);
    tk.after(() => {
      afters++;
      m.probe('s');
    });
    const end = seconds * 1000;
    for (let vsync = 0; vsync <= end; vsync += VSYNC) {
      // Timers due before this refresh fire first, at their own times.
      timers.sort((a, b) => a.at - b.at);
      while (timers.length > 0 && timers[0].at <= vsync) {
        const t = timers.shift();
        clock = t.at;
        t.fn();
      }
      clock = vsync;
      const now = queued;
      queued = [];
      for (const cb of now) {
        frames++;
        cb(vsync);
      }
    }
  } finally {
    globalThis.setTimeout = real.setTimeout;
    globalThis.clearTimeout = real.clearTimeout;
  }
  return { frames, syncs, afters };
}

const pad = (v, n) => String(v).padStart(n);
console.log(`${seconds} s at 60 Hz, one looping voice`);
console.log(`${'grid'.padEnd(10)} ${pad('frames', 7)} ${pad('syncs', 7)} ${pad('afters', 7)}`);
for (const grid of [undefined, 1000 / 30, 1000 / 12, 1000 / 6]) {
  const { frames, syncs, afters } = run(grid);
  const name = grid === undefined ? 'none' : `${(1000 / grid).toFixed(0)}/s`;
  console.log(`${name.padEnd(10)} ${pad(frames, 7)} ${pad(syncs, 7)} ${pad(afters, 7)}`);
}
