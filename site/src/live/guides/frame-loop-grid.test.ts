// @vitest-environment happy-dom
import { watched } from '@msb235/blits';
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

it('counts down to no new poses at rate 0, then sleeps', () => {
  stop = run(root);
  vi.advanceTimersByTime(2000);
  setRate(0);
  vi.advanceTimersByTime(500);
  expect(counts().raw).toBeGreaterThan(0);
  vi.advanceTimersByTime(600);
  expect(counts()).toEqual({ raw: 0, fps: 0, grid: 0 });
  const frames = vi.spyOn(window, 'requestAnimationFrame');
  vi.advanceTimersByTime(500);
  expect(frames).not.toHaveBeenCalled();
  setRate(1);
  vi.advanceTimersByTime(500);
  expect(counts().raw).toBeGreaterThan(20);
});

it('moves the lanes and the rate slider where the panel seeks them', () => {
  stop = run(root);
  vi.advanceTimersByTime(1000);
  const lanes = ['grid-raw', 'grid-fps', 'grid-grid'].map((name) => {
    const entry = watched()
      .entries()
      .find((e) => e.name === name);
    if (!entry) throw new Error(`missing ${name}`);
    return entry;
  });
  setRate(0.5);
  vi.advanceTimersByTime(1000);
  const input = root.querySelector('input[type=range]') as HTMLInputElement;
  const readout = root.querySelector('.grid-rate');
  const bar = () => (root.querySelector('.lane .bar') as HTMLElement).style.left;
  const held = lanes.map((entry) => entry.hold());
  try {
    const was = bar();
    held[0]?.seek(300);
    expect(bar()).not.toBe(was);
    expect(readout?.textContent).toBe('1.00× 0.50×');
    for (const hold of held) hold.seek(300);
    expect(input.value).toBe('1');
    expect(readout?.textContent).toBe('1.00×');
  } finally {
    for (const hold of held) hold.free();
  }
});
