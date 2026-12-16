// Times the playground's score in node: compiling a composition and drawing its clips, drawing them
// again from the same build as a fold does, and the edits that ask a clip its snap points.
//   node bench/score.mjs [scene...]          scenes: see `scenes`; all of them by default
// `LINEAGE_BENCH=score.mjs bench/lineage.sh <rounds> <rev> <rev> -- <scene>...` compares builds,
// and `bench/medians.mjs` reads it, each figure the median of `RUNS` (40) after a warm-up, ms.
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { build } from 'esbuild';

const RUNS = Number(process.env.RUNS ?? 40);
const at = (path) => resolve(process.cwd(), path);

const dir = mkdtempSync(join(tmpdir(), 'blits-score-'));
const entry = join(dir, 'entry.ts');
writeFileSync(
  entry,
  `export { compile, close } from '@pg/blits/compile';
export { applyEdit, clipsOf } from '@pg/blits/score';
export { subjectsOf } from '@pg/blits/stage';`,
);
await build({
  entryPoints: [entry],
  bundle: true,
  format: 'esm',
  platform: 'node',
  outfile: join(dir, 'score.mjs'),
  alias: { '@msb235/blits': at('src/index.ts'), '@pg': at('apps/playground/src') },
  nodePaths: [at('node_modules')],
  // The score's lanes are a React widget, which nothing timed here draws.
  plugins: [
    {
      name: 'no widgets',
      setup: (b) =>
        b.onLoad({ filter: /\.tsx$/ }, () => ({ contents: 'export const ScoreLanes = null;' })),
    },
  ],
  logLevel: 'error',
});
const { applyEdit, clipsOf, close, compile, subjectsOf } = await import(
  pathToFileURL(join(dir, 'score.mjs')).href
);
rmSync(dir, { recursive: true });

const voice = (i, over = {}) => ({
  id: `v${i}`,
  name: `v${i}`,
  hue: 0,
  patch: { kind: 'keys', period: 400 + 50 * (i % 5), stops: [{ at: 0, delta: { glow: 1 } }] },
  start: 100 * (i % 20),
  rate: 1,
  loop: 2 + (i % 3),
  weight: 1,
  fade: { in: 50, out: 50 },
  ...over,
});
const group = (i, over = {}) => ({
  id: `g${i}`,
  name: `g${i}`,
  hue: 0,
  kind: 'owner',
  start: 100 * i,
  rate: 1,
  weight: 1,
  fade: {},
  ...over,
});
const small = { kind: 'dots', cols: 12, rows: 6 };
const large = { kind: 'dots', cols: 64, rows: 64 };
const comp = (stage, voices, groups = []) => ({
  version: 1,
  title: 'bench',
  stage,
  length: 8000,
  levels: [],
  voices,
  groups,
});
const many = (n, over) => Array.from({ length: n }, (_, i) => voice(i, over(i)));
const columns = { code: '(s) => s.col * 20 + s.row * 7' };
/** A delay of its own for every subject, so no two share a snap point. */
const each = { code: '(s) => s.index * 0.5' };

const scenes = {
  small: () =>
    comp(
      small,
      many(6, (i) => (i < 3 ? { owner: 'g0' } : {})),
      [group(0, { rate: 2 })],
    ),
  'small-stagger': () =>
    comp(
      small,
      many(6, (i) => ({ stagger: columns, ...(i % 2 ? { seek: 150 } : {}) })),
    ),
  large: () =>
    comp(
      large,
      many(64, (i) => ({ owner: `g${i % 16}`, ...(i % 16 >= 12 ? { start: 0 } : {}) })),
      Array.from({ length: 16 }, (_, i) =>
        group(i, {
          ...(i >= 8 && i < 12 ? { owner: `g${i - 8}` } : {}),
          ...(i >= 12 ? { kind: 'span', span: { duration: 2000 } } : {}),
        }),
      ),
    ),
  partway: () =>
    comp(
      large,
      many(64, (i) => (i % 2 ? { seek: 150 } : { rate: -1 })),
    ),
  'large-stagger': () =>
    comp(
      large,
      many(64, (i) => ({ stagger: columns, ...(i % 2 ? { seek: 150 } : {}) })),
    ),
  'large-each': () =>
    comp(
      large,
      many(64, (i) => ({ stagger: each, ...(i % 2 ? { seek: 900 } : {}) })),
    ),
  'large-target': () =>
    comp(
      large,
      many(64, () => ({ target: { code: '(s) => s.col > 31' } })),
    ),
  backward: () =>
    comp(
      large,
      many(64, (i) => ({ owner: `g${i % 4}`, stagger: columns })),
      Array.from({ length: 4 }, (_, i) => group(i, { rate: -1, seek: 3000 + 500 * i })),
    ),
};

const median = (xs) => xs.sort((a, b) => a - b)[(xs.length - 1) >> 1];
const asked = process.argv.slice(2);
for (const name of asked.length > 0 ? asked : Object.keys(scenes)) {
  const c = scenes[name]();
  const subjects = subjectsOf(c.stage);
  const made = () => compile(c, subjects, { listed: false, name: 'score placement' });
  const times = { open: [], redraw: [], passes: [], move: [] };
  const clock = (list, fn) => {
    const from = performance.now();
    const out = fn();
    list.push(performance.now() - from);
    return out;
  };
  for (let run = -10; run < RUNS; run++) {
    if (run === 0) for (const list of Object.values(times)) list.length = 0;
    const [built, score] = clock(times.open, () => {
      const b = made();
      return [b, clipsOf(c, subjects, { built: b })];
    });
    clock(times.redraw, () => clipsOf(c, subjects, { built }));
    const clip = score.clips.find((k) => k.id === 'v1');
    const stop = clip.stops?.at(1) ?? 5;
    clock(times.passes, () => applyEdit(c, { clip: 'v1', kind: 'passes', passes: stop }, built));
    clock(times.move, () => applyEdit(c, { clip: 'v1', kind: 'move', start: 333 }, built));
    close(built);
  }
  for (const [what, list] of Object.entries(times))
    console.log(
      `  1/1  ${name}-${what} N=${subjects.length} V=${c.voices.length}  ${median(list).toFixed(4)} ms/frame`,
    );
}
