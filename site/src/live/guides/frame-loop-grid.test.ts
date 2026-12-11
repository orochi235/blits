// @vitest-environment happy-dom
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { fakeClock } from '../test-clock';
import run from './frame-loop-grid';

let undo = () => {};
let root: HTMLElement;
let stop = () => {};
beforeEach(() => {
  undo = fakeClock();
  root = document.body.appendChild(document.createElement('div'));
});
afterEach(() => {
  stop();
  root.remove();
  undo();
});

/** The new poses each lane showed in the last second, as the readout gives them. */
const counts = () => {
  const text = root.querySelector('.rig .rig-read:not(.grid-rate)')?.textContent ?? '';
  return Object.fromEntries(
    [...text.matchAll(/(raw|fps|grid)\s+(\d+)/g)].map((m) => [m[1], Number(m[2])]),
  );
};
const setRate = (rate: number) => {
  const input = root.querySelector<HTMLInputElement>('input[type=range]') as HTMLInputElement;
  input.value = String(rate);
  input.dispatchEvent(new Event('input'));
};

it('caps the frame rate in wall time and the grid in mix time', () => {
  stop = run(root);
  vi.advanceTimersByTime(2000);
  const one = counts();
  expect(one.raw).toBeGreaterThan(40);
  expect(one.fps).toBeGreaterThanOrEqual(11);
  expect(one.fps).toBeLessThanOrEqual(13);
  expect(one.grid).toBeGreaterThanOrEqual(11);
  expect(one.grid).toBeLessThanOrEqual(13);

  setRate(0.5);
  vi.advanceTimersByTime(2000);
  const half = counts();
  expect(half.fps).toBeGreaterThanOrEqual(11);
  expect(half.fps).toBeLessThanOrEqual(13);
  expect(half.grid).toBeGreaterThanOrEqual(5);
  expect(half.grid).toBeLessThanOrEqual(7);
});
