import { describe, expect, it } from 'vitest';
import {
  type CallbackOptions,
  differs,
  type Meddle,
  play,
  program,
  throwsFor,
} from './fuzz/callbacks.js';

// Each program is played plain, then with one callback throwing once and the host making its call
// again, and with callbacks that read the mix and ignore the answer, with lanes on and off.
// `BLITS_CALLBACK_SEEDS=1-5000` sweeps a wider range. What it found is cut down in
// `test/callbacks.test.ts`.

const SWEEPS: { name: string; options: CallbackOptions; seeds: number }[] = [
  { name: 'plain', options: {}, seeds: 100 },
  { name: 'owners', options: { owners: true }, seeds: 100 },
  { name: 'history', options: { history: true }, seeds: 60 },
  {
    name: 'owners and history',
    options: { owners: true, history: true },
    seeds: 60,
  },
  { name: 'followers under owners', options: { owners: true, followers: true }, seeds: 100 },
];
/** As `SWEEPS`, for throws alone. */
const SPARSE: typeof SWEEPS = [
  { name: 'sparse reads', options: { sparse: true }, seeds: 60 },
  {
    name: 'sparse reads, owners, followers and history',
    options: { owners: true, followers: true, history: true, sparse: true },
    seeds: 60,
  },
];

/**
 * Seeds found failing in a sweep of 1 to 3000 and left open, each left out of a sweep and checked to
 * fail still. A throw that starts to pass is fixed: take it off. A peek may only have moved, since a
 * change to how often a callback is called changes which calls read the mix: try other `peeks`
 * seeds first, and pin one that fails.
 */
const OPEN: {
  seed: number;
  options: CallbackOptions;
  what: 'throws' | 'peeks';
  /** Chooses the calls that read, where the program's own seed no longer finds the failure. */
  peeks?: number;
  why: string;
}[] = [
  {
    seed: 2297,
    options: { owners: true },
    what: 'throws',
    why: 'a span’s fit throws in a sync, and an earlier child’s marks stay 96 ms early',
  },
  {
    seed: 2297,
    options: { owners: true, history: true },
    what: 'throws',
    why: 'a span’s fit throws in a sync, and an earlier child’s marks stay 96 ms early',
  },
  {
    seed: 2406,
    options: { owners: true, history: true },
    what: 'peeks',
    peeks: 2,
    why: 'a fit asked before its cue joins the mix reads a subject a blend is about to start on',
  },
  {
    seed: 2988,
    options: { owners: true },
    what: 'peeks',
    peeks: 2,
    why: 'a fade’s easing reads subjects an anchored voice in the same frame has yet to meet',
  },
];

function range(seeds: number): [number, number] {
  const given = process.env.BLITS_CALLBACK_SEEDS?.split('-').map(Number);
  return given?.length === 2 ? (given as [number, number]) : [1, seeds];
}

async function sweep(
  options: CallbackOptions,
  seeds: number,
  what: 'throws' | 'peeks',
): Promise<string[]> {
  const failed: string[] = [];
  const [from, to] = range(seeds);
  for (let seed = from; seed <= to; seed++) {
    if (OPEN.some((o) => o.seed === seed && o.what === what && same(o.options, options))) continue;
    failed.push(...(await tried(seed, options, what)));
  }
  return failed;
}

const same = (a: CallbackOptions, b: CallbackOptions): boolean =>
  a.owners === b.owners &&
  a.history === b.history &&
  a.followers === b.followers &&
  a.sparse === b.sparse;

/** How program `seed` differs from its plain run, with lanes on and off. */
async function tried(
  seed: number,
  options: CallbackOptions,
  what: 'throws' | 'peeks',
  peeks = seed,
): Promise<string[]> {
  const failed: string[] = [];
  // A `WeakRef` holds its target until a macrotask turn, so a wide range fills memory without one.
  await new Promise<void>((resolve) => setTimeout(resolve, 0));
  const p = program(seed, options);
  for (const lanes of [true, false]) {
    const plain = play(p, lanes);
    const tries: Meddle[] =
      what === 'throws'
        ? throwsFor(p, plain).map((throws) => ({ throws }))
        : [{ peeks: { seed: peeks } }];
    for (const by of tries) {
      const d = differs(p, lanes, by, new Set(), plain);
      if (d !== undefined)
        failed.push(
          `seed ${seed}, lanes ${lanes}, options ${JSON.stringify(options)}, ${JSON.stringify(by)}, caught from ${d.caught}\n  plain:   ${d.plain}\n  meddled: ${d.meddled}`,
        );
    }
  }
  return failed;
}

const hint = 'shrink one with shrink(program(seed, options), lanes, meddle) in fuzz/callbacks.ts';

describe('a callback that throws once leaves nothing behind once the call is made again', () => {
  for (const { name, options, seeds } of [...SWEEPS, ...SPARSE])
    it(`${name}: seeds 1..${seeds}`, async () => {
      expect((await sweep(options, seeds, 'throws')).slice(0, 3), hint).toEqual([]);
    }, 3_600_000);
});

describe('a callback that reads the mix changes nothing', () => {
  for (const { name, options, seeds } of SWEEPS)
    it(`${name}: seeds 1..${seeds}`, async () => {
      expect((await sweep(options, seeds, 'peeks')).slice(0, 3), hint).toEqual([]);
    }, 3_600_000);
});

describe('open', () => {
  for (const { seed, options, what, peeks, why } of OPEN)
    it.fails(`seed ${seed}, ${JSON.stringify(options)}, ${what}: ${why}`, async () => {
      expect(await tried(seed, options, what, peeks)).toEqual([]);
    }, 60_000);
});
