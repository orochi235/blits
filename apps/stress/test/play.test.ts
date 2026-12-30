import { play } from '@stress/play';
import type { Scenario } from '@stress/scenario';
import { expect, it, vi } from 'vitest';

const clock = vi.hoisted(() => ({ ms: 0 }));
const touched = vi.hoisted(() => [] as number[]);

vi.mock('node:perf_hooks', () => ({ performance: { now: () => clock.ms } }));
vi.mock('@stress/dirs', () => ({ HEARTBEAT_MS: 60_000, touch: () => touched.push(clock.ms) }));

it('refreshes the run directory before a progress window finishes when frames are slow', async () => {
  const scenario: Scenario = {
    name: 'slow',
    frameMs: 16,
    width: 0,
    step: () => {
      clock.ms += 30_001;
    },
    read() {},
    stats: () => ({}),
    check: () => [],
    close() {},
  };
  const records = { write() {}, async drain() {}, async end() {} };
  // Progress prints every four frames. The first two already take a minute.
  await play(scenario, { frames: 200, quiet: true }, records, 'slow-run');
  expect(touched.slice(0, 2)).toEqual([60_002, 120_004]);
});
