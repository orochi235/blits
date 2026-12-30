import { describe, expect, it, vi } from 'vitest';
import { check } from './fuzz/back.js';

// The scenes that still fail, exactly: one that starts failing fails here, and so does one that
// stops, so that a fix takes its seed off the list. docs/TODO.md says what is known of each.
const KNOWN = {
  back: [93, 166, 248, 985, 1790, 3148],
  project: [166, 248, 3165],
};

// `BLITS_BACK_SEEDS=4001-9000` sweeps other scenes.
const [FROM, TO] = (process.env.BLITS_BACK_SEEDS ?? '1-4000').split('-').map(Number) as [
  number,
  number,
];
const PART = 500;
const REFUSED = ['a span places the voices it holds', "'s placement waits on itself"];

describe.each(['back', 'project'] as const)('%s reads what play read', (kind) => {
  for (let from = FROM; from <= TO; from += PART) {
    const to = Math.min(from + PART - 1, TO);
    it(`scenes ${from} to ${to}`, () => {
      vi.spyOn(console, 'warn').mockImplementation(() => {});
      const failed: Record<number, string> = {};
      for (let seed = from; seed <= to; seed++) {
        try {
          const why = check(seed, kind);
          if (why !== null) failed[seed] = why;
        } catch (e) {
          // A scene the engine refuses shows nothing to compare: `k0` cued into a queue behind a voice
          // already waiting on it, say, where neither could start.
          const said = (e as Error).message;
          if (!REFUSED.some((why) => said.includes(why))) failed[seed] = `threw ${said}`;
        }
      }
      const known = KNOWN[kind].filter((s) => s >= from && s <= to);
      expect(Object.keys(failed).map(Number), JSON.stringify(failed, null, 1)).toEqual(known);
    });
  }
});
