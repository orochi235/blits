// Medians of each round's median from a log of start.mjs under bench/lineage.sh, and cue plus first frame each round.
//   node bench/start-reduce.mjs <log>
import { readFileSync } from 'node:fs';

const med = (x) => [...x].sort((a, b) => a - b)[x.length >> 1];
const got = {};
let rev;
for (const l of readFileSync(process.argv[2], 'utf8').split('\n')) {
  const h = l.match(/== round \S+ (\S+)/);
  if (h) {
    rev = h[1];
    continue;
  }
  const m = l.match(
    /\d+\/\d+\s+(\w+)\s+N=\d+\s+cue\s+([\d.]+) ms\s+first frame\s+([\d.]+) ms\s+second\s+([\d.]+)/,
  );
  if (!m) continue;
  got[m[1]] ??= {};
  got[m[1]][rev] ??= [];
  got[m[1]][rev].push(m.slice(2).map(Number));
}
for (const f in got)
  for (const r in got[f]) {
    const x = got[f][r],
      both = x.map((a) => a[0] + a[1]);
    const s = (v) => v.toFixed(1).padStart(6);
    console.log(
      f.padEnd(8),
      r.padEnd(10),
      'cue',
      s(med(x.map((a) => a[0]))),
      ' first',
      s(med(x.map((a) => a[1]))),
      ' both',
      s(med(both)),
      ' second',
      s(med(x.map((a) => a[2]))),
      '  each',
      both.map((b) => b.toFixed(0)).join(' '),
    );
  }
