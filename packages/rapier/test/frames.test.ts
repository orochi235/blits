import { expect, it } from 'vitest';
import { FrameLog } from '../src/frames.js';

it('can find an exact frame when an older frame is on the open tolerance boundary', () => {
  const frames = new FrameLog('test', Math.floor);
  for (const at of [0, 1]) frames.record({ at, seq: at, pushes: {}, holds: {}, goals: {} }, at - 1);
  expect(frames.has(1, 1)).toBe(true);
  expect(frames.has(2, 1)).toBe(false);
});
