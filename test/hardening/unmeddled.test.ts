import { expect, it } from 'vitest';
import { camera, follower } from './fuzz/unmeddled.js';

const pause = () => new Promise<void>((resolve) => setTimeout(resolve, 0));

it('a follower whose input stands still never starts again: seeds 1..1000', async () => {
  const failed: string[] = [];
  for (let seed = 1; seed <= 1000; seed++) {
    if (seed % 50 === 0) await pause();
    for (const lanes of [true, false]) {
      const fell = follower(seed, lanes);
      if (fell !== undefined) failed.push(`seed ${seed}, lanes ${lanes}: ${fell}`);
    }
  }
  expect(failed.slice(0, 5)).toEqual([]);
}, 60_000);

it('a patch reads a subject the same whether or not the host reads it too: seeds 1..1000', async () => {
  const failed: string[] = [];
  for (let seed = 1; seed <= 1000; seed++) {
    if (seed % 50 === 0) await pause();
    for (const lanes of [true, false]) {
      const alone = camera(seed, lanes, false);
      const both = camera(seed, lanes, true);
      const at = alone.findIndex((x, i) => Math.abs(x - (both[i] as number)) > 1e-9);
      if (at >= 0)
        failed.push(
          `seed ${seed}, lanes ${lanes}, frame ${at}: ${alone[at]}, with the host ${both[at]}`,
        );
    }
  }
  expect(failed.slice(0, 5)).toEqual([]);
}, 60_000);
