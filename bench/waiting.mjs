// What a frame costs while anchored voices wait: syncs a mix whose N voices each ask their anchor again.
//   node bench/waiting.mjs [shape]...
//   AB_BENCH=bench/waiting.mjs bench/ab.sh <rev-a> <rev-b> 5
// Shapes: `lone` one anchor each; `join` an `all` of two; `next` a next query over announcements; `kept`
// a lone anchor under history; `slewed` a join on an owner whose rate changes every frame, under history.
// Prints µs a frame, the median of five runs after two to warm up.
import { createHistory } from '@weasel-js/history';
import { keys, kit, mix, sum } from '../dist/index.js';

const N = 200;
const FRAMES = 1500;
const K = kit({ x: sum() });
const patch = keys(100, [
  { at: 0, delta: { x: 0 } },
  { at: 1, delta: { x: 1 } },
]);
const both = { all: [{ with: 'lead' }, { after: 'lead', by: 50 }] };
const SHAPES = {
  lone: { anchor: { with: 'lead', by: 10 } },
  join: { anchor: both },
  next: { anchor: { with: { tag: 'beat', resolver: 'next' }, by: 1e6 } },
  kept: { anchor: { with: 'lead', by: 10 }, history: true },
  slewed: { anchor: both, history: true, owned: true },
};

function run({ anchor, history, owned }) {
  const m = mix(K, history ? { history: { ms: 1000, tape: createHistory } } : {});
  m.sync(0);
  const owner = owned ? m.owns({}) : undefined;
  m.cue({ patch, name: 'lead', start: 1e6, ...(owned && { owner }) });
  m.announce('b', { at: 5, tags: ['beat'] });
  for (let i = 0; i < N; i++) m.cue({ patch, anchor: { start: anchor }, ...(owned && { owner }) });
  const from = performance.now();
  for (let f = 1; f <= FRAMES; f++) {
    if (owned) owner.rate = f % 2 ? 1 : 0.5;
    m.sync(f * 16);
  }
  const took = performance.now() - from;
  m.close();
  return (took * 1000) / FRAMES;
}

const asked = process.argv.slice(2);
for (const name of asked.length > 0 ? asked : Object.keys(SHAPES)) {
  const all = [];
  for (let k = -2; k < 5; k++) {
    const us = run(SHAPES[name]);
    if (k >= 0) all.push(us);
  }
  all.sort((a, b) => a - b);
  console.log(`${name.padEnd(8)} ${all[2].toFixed(2)} us/frame`);
}
