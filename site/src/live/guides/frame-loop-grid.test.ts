// @vitest-environment happy-dom
import { watched } from '@msb235/blits';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { setHeld } from '../loop';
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
const entry = (name: string) => {
  const found = watched()
    .entries()
    .find((e) => e.name === name);
  if (!found) throw new Error(`missing ${name}`);
  return found;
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

it('moves the lanes and the rate slider where the panel seeks their clocks', () => {
  stop = run(root);
  vi.advanceTimersByTime(1000);
  const clocks = [entry('grid-raw'), entry('grid-fps')];
  setRate(0.5);
  vi.advanceTimersByTime(1000);
  const input = root.querySelector('input[type=range]') as HTMLInputElement;
  const readout = root.querySelector('.grid-rate');
  const bars = () => [...root.querySelectorAll<HTMLElement>('.lane .bar')].map((b) => b.style.left);
  const held = clocks.map((e) => e.hold());
  try {
    const was = bars();
    held[0]?.seek(300);
    const now = bars();
    expect(now[0]).not.toBe(was[0]);
    expect(now[1]).toBe(was[1]);
    expect(now[2]).not.toBe(was[2]);
    expect(readout?.textContent).toBe('1.00× 0.50×');
    for (const hold of held) hold.seek(300);
    expect(input.value).toBe('1');
    expect(readout?.textContent).toBe('1.00×');
  } finally {
    for (const hold of held) hold.free();
  }
});

it('applies an unchanged range value to both clocks after a seek splits their rates', () => {
  stop = run(root);
  vi.advanceTimersByTime(500);
  setRate(0);
  vi.advanceTimersByTime(200);
  const capped = entry('grid-fps');
  const hold = capped.hold();
  hold.seek(200);
  hold.free();
  expect(capped.mix.rate).toBe(1);
  const slider = root.querySelector<HTMLInputElement>('input[type=range]');
  expect(slider?.value).toBe('0');
  slider?.click();
  expect(capped.mix.rate).toBe(0);
});

it('turns the two clocks at the same timestamp between capped ticks', () => {
  stop = run(root);
  const raw = entry('grid-raw').mix;
  const capped = entry('grid-fps').mix;
  for (const rate of [0.5, 2, 0.25, 1]) {
    vi.advanceTimersByTime(47);
    setRate(rate);
    expect(capped.now).toBeCloseTo(raw.now);
  }
  window.dispatchEvent(new Event('blur'));
  vi.advanceTimersByTime(420);
  window.dispatchEvent(new Event('focus'));
  vi.advanceTimersByTime(200);
  setRate(0.75);
  expect(capped.now).toBeCloseTo(raw.now);
});

it('probes the capped lane on its own ticks throughout a focus gain ramp', () => {
  stop = run(root);
  vi.advanceTimersByTime(1000);
  window.dispatchEvent(new Event('blur'));
  vi.advanceTimersByTime(350);
  const capped = entry('grid-fps').mix;
  const probe = vi.spyOn(capped, 'probe');
  window.dispatchEvent(new Event('focus'));
  vi.advanceTimersByTime(1000);
  expect(probe.mock.calls.length).toBeGreaterThanOrEqual(11);
  expect(probe.mock.calls.length).toBeLessThanOrEqual(13);
  expect(counts().fps).toBeLessThanOrEqual(13);
});

it('does not count a seek paint as playback at rate zero', () => {
  stop = run(root);
  vi.advanceTimersByTime(500);
  setRate(0);
  const raw = entry('grid-raw').mix;
  vi.advanceTimersByTime(200);
  const still = raw.seq;
  vi.advanceTimersByTime(900);
  setRate(1);
  vi.advanceTimersByTime(500);
  setRate(0);
  vi.advanceTimersByTime(1100);
  expect(counts().raw).toBe(0);
  const hold = entry('grid-raw').hold();
  hold.seek({ frame: still });
  expect(raw.rate).toBe(0);
  hold.free();
  vi.advanceTimersByTime(32);
  expect(counts().raw).toBe(0);
});

it('keeps the capped pose when a paused rate change lines up the clocks', () => {
  stop = run(root);
  vi.advanceTimersByTime(80);
  const raw = entry('grid-raw').mix;
  const capped = entry('grid-fps').mix;
  expect(raw.now).toBeGreaterThan(capped.now);
  setHeld(root, true);
  const bar = root.querySelectorAll<HTMLElement>('.lane .bar')[1];
  const was = bar?.style.left;
  setRate(0.5);
  expect(capped.now).toBeCloseTo(raw.now);
  expect(bar?.style.left).toBe(was);
});

it('consumes both rebases on the same frame after a brief pause', () => {
  stop = run(root);
  vi.advanceTimersByTime(35);
  const raw = entry('grid-raw').mix;
  const capped = entry('grid-fps').mix;
  setHeld(root, true);
  vi.advanceTimersByTime(10);
  setHeld(root, false);
  vi.advanceTimersByTime(67);
  expect(capped.timestamp).toBeGreaterThan(50);
  expect(capped.now).toBeCloseTo(raw.now - (raw.timestamp - capped.timestamp));
});

it('leaves both slider rates alone while just the capped clock is held', () => {
  stop = run(root);
  vi.advanceTimersByTime(200);
  const capped = entry('grid-fps');
  const raw = entry('grid-raw').mix;
  const hold = capped.hold();
  try {
    vi.advanceTimersByTime(32);
    expect(root.querySelector<HTMLInputElement>('input[type=range]')?.disabled).toBe(true);
    setRate(0.5);
    setRate(1);
    expect(raw.rate).toBe(1);
  } finally {
    hold.free();
  }
  vi.advanceTimersByTime(32);
  expect(capped.mix.rate).toBe(1);
  expect(root.querySelector<HTMLInputElement>('input[type=range]')?.disabled).toBe(false);
});
