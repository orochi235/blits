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
    // A `WeakRef` holds its target until a macrotask turn, so a wide range fills memory without one.
    await new Promise<void>((resolve) => setTimeout(resolve, 0));
    const p = program(seed, options);
    for (const lanes of [true, false]) {
      const plain = play(p, lanes);
      const tries: Meddle[] =
        what === 'throws'
          ? throwsFor(p, plain).map((throws) => ({ throws }))
          : [{ peeks: { seed } }];
      for (const by of tries) {
        const d = differs(p, lanes, by, new Set(), plain);
        if (d !== undefined)
          failed.push(
            `seed ${seed}, lanes ${lanes}, options ${JSON.stringify(options)}, ${JSON.stringify(by)}, caught from ${d.caught}\n  plain:   ${d.plain}\n  meddled: ${d.meddled}`,
          );
      }
    }
  }
  return failed;
}

const hint = 'shrink one with shrink(program(seed, options), lanes, meddle) in fuzz/callbacks.ts';

describe('a callback that throws once leaves nothing behind once the call is made again', () => {
  for (const { name, options, seeds } of SWEEPS)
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
