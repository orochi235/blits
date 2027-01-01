// @vitest-environment happy-dom
import { watched } from '@msb235/blits';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { setHeld } from '../loop';
import { fakeClock } from '../test-clock';
import run from './frame-loop';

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

const frames = () =>
  Number(/frames\s+(\d+)/.exec(root.querySelector('.rig-read')?.textContent ?? '')?.[1]);
const status = () => root.querySelector('.rig-read')?.textContent?.trim().split(/\s+/)[0];
const x = () =>
  Number(/calc\(([-\d.e]+)/.exec((root.querySelector('.bar') as HTMLElement).style.left)?.[1]);
const press = (label: string) =>
  [...root.querySelectorAll('button')].find((b) => b.textContent?.startsWith(label))?.click();

describe('the frame-loop guide', () => {
  it('opened paused, waits without a frame', () => {
    setHeld(root, true);
    stop = run(root);
    vi.advanceTimersByTime(200);
    expect(frames()).toBe(0);
  });

  it('says paused when its hidden interval ends while paused', () => {
    stop = run(root);
    vi.advanceTimersByTime(100);
    press('Hide');
    setHeld(root, true);
    vi.advanceTimersByTime(2000);
    expect(status()).toBe('paused');
  });

  it('catches up only the hidden time it spent playing', () => {
    stop = run(root);
    press('Catch up');
    vi.advanceTimersByTime(1000);
    press('Hide');
    vi.advanceTimersByTime(200);
    setHeld(root, true);
    vi.advanceTimersByTime(2000);
    setHeld(root, false);
    vi.advanceTimersByTime(40);
    // About 1.25 s into the 4 s trip; counting the paused time would put it near 2.5 s.
    expect(x()).toBeGreaterThan(0.75);
    expect(x()).toBeLessThan(0.87);
  });

  it('settles the trip to rest as the window loses focus, then stops', () => {
    stop = run(root);
    vi.advanceTimersByTime(1000);
    const at = x();
    const before = frames();
    window.dispatchEvent(new Event('blur'));
    vi.advanceTimersByTime(1000);
    const after = frames();
    expect(after).toBeGreaterThan(before);
    expect(x()).toBeLessThan(at / 2);
    vi.advanceTimersByTime(1000);
    expect(frames()).toBe(after);
  });
});

it('starts its first trip on Play after an initially paused mount', () => {
  setHeld(root, true);
  stop = run(root);
  vi.advanceTimersByTime(2000);
  setHeld(root, false);
  vi.advanceTimersByTime(1000);
  expect(x()).toBeGreaterThan(0.5);
  expect(x()).toBeLessThan(0.9);
});

it.each(['hidden', 'paused'] as const)(
  'does not wake the ticker after a seek while %s',
  (state) => {
    stop = run(root);
    vi.advanceTimersByTime(400);
    const mix = watched()
      .entries()
      .find((e) => e.name === 'frame-loop')?.mix;
    if (mix === undefined) throw new Error('missing mix');
    if (state === 'hidden') press('Hide');
    else setHeld(root, true);
    const before = frames();
    mix.seek(mix.now - 100);
    vi.advanceTimersByTime(300);
    expect(status()).toBe(state);
    expect(frames()).toBe(before);
  },
);

it('removes its controls and stops old controls from scheduling after teardown', () => {
  const neighbor = root.appendChild(document.createElement('p'));
  stop = run(root);
  const hide = [...root.querySelectorAll('button')].find((b) => b.textContent?.startsWith('Hide'));
  stop();
  hide?.click();
  expect([...root.children]).toEqual([neighbor]);
  expect(vi.getTimerCount()).toBe(0);
  stop = run(root);
  expect(root.querySelectorAll('.lanes')).toHaveLength(1);
});

it('reads the reduced-motion preference and pauses on blur without a fade', () => {
  const original = window.matchMedia.bind(window);
  vi.spyOn(window, 'matchMedia').mockImplementation((query) => {
    const result = original(query);
    if (query === '(prefers-reduced-motion: reduce)')
      Object.defineProperty(result, 'matches', { value: true });
    return result;
  });
  stop = run(root);
  vi.advanceTimersByTime(500);
  const before = frames();
  expect(x()).toBeGreaterThan(0);
  window.dispatchEvent(new Event('blur'));
  expect(x()).toBe(0);
  vi.advanceTimersByTime(500);
  expect(status()).toBe('paused');
  expect(frames()).toBe(before);
});

it('repaints the bar after a panel seek while the ticker is paused', () => {
  stop = run(root);
  vi.advanceTimersByTime(1000);
  const current = watched()
    .entries()
    .find((e) => e.name === 'frame-loop');
  if (!current) throw new Error('missing frame-loop mix');
  expect(x()).toBeGreaterThan(0.5);
  setHeld(root, true);
  const count = frames();
  current.mix.seek(0);
  vi.advanceTimersByTime(32);
  expect(frames()).toBe(count);
  expect(x()).toBe(0);
});

it('locks both return policies while the stage is hidden', () => {
  stop = run(root);
  vi.advanceTimersByTime(750);
  press('Hide');
  const choices = [...root.querySelectorAll('button')].filter(
    (button) => button.textContent === 'Catch up' || button.textContent === 'Pick up',
  );
  expect(choices.every((button) => button.disabled)).toBe(true);
  vi.advanceTimersByTime(1600);
  expect(choices.every((button) => !button.disabled)).toBe(true);
});

it('holds recorded trips across a silent gap and ignores blur as a tape edit', () => {
  stop = run(root);
  vi.advanceTimersByTime(4500);
  const current = watched()
    .entries()
    .find((e) => e.name === 'frame-loop');
  if (!current) throw new Error('missing frame-loop mix');
  const { mix } = current;
  mix.sync(5200);
  press('Cue a trip');
  vi.advanceTimersByTime(800);
  setHeld(root, true);
  mix.seek(3500);
  const tape = mix.tape;
  const before = tape?.depthAt(Infinity);
  setHeld(root, false);
  window.dispatchEvent(new Event('blur'));
  expect(tape?.depthAt(Infinity)).toBe(before);
  window.dispatchEvent(new Event('focus'));
  vi.advanceTimersByTime(2200);
  expect(mix.voices()).toHaveLength(1);
  expect(x()).toBeGreaterThan(0.1);
});

it('discards the hidden gap after returning with Pick up', () => {
  stop = run(root);
  vi.advanceTimersByTime(500);
  press('Hide');
  vi.advanceTimersByTime(1550);
  const before = x();
  press('Catch up');
  expect(x()).toBe(before);
});

it('syncs a hidden Catch up trip up to the pause and rebases on resume', () => {
  stop = run(root);
  press('Catch up');
  vi.advanceTimersByTime(500);
  press('Hide');
  const before = x();
  vi.advanceTimersByTime(600);
  setHeld(root, true);
  const paused = x();
  expect(paused).toBeGreaterThan(before);
  vi.advanceTimersByTime(1000);
  expect(x()).toBe(paused);
  setHeld(root, false);
  vi.advanceTimersByTime(48);
  expect(x()).toBeGreaterThan(before);
  expect(x()).toBeLessThan(0.9);
});

it('idles under a stationary panel hold before a recorded trip', () => {
  stop = run(root);
  vi.advanceTimersByTime(4500);
  const entry = watched()
    .entries()
    .find((item) => item.name === 'frame-loop');
  if (entry === undefined) throw new Error('missing mix');
  entry.mix.sync(5200);
  press('Cue a trip');
  vi.advanceTimersByTime(300);
  const hold = entry.hold();
  try {
    hold.seek(4500);
    vi.advanceTimersByTime(100);
    const before = frames();
    vi.advanceTimersByTime(1000);
    expect(frames()).toBe(before);
    hold.rate = 1;
    vi.advanceTimersByTime(1000);
    expect(frames()).toBeGreaterThan(before);
    expect(entry.mix.voices()).toHaveLength(1);
  } finally {
    hold.free();
  }
});

it('keeps the hidden Catch up gap when Pause preempts the first returning frame', () => {
  stop = run(root);
  press('Catch up');
  vi.advanceTimersByTime(500);
  press('Hide');
  const before = x();
  const suspend = vi.spyOn(window, 'requestAnimationFrame').mockReturnValue(0);
  try {
    vi.advanceTimersByTime(1505);
    setHeld(root, true);
    expect(x()).toBeGreaterThan(before);
  } finally {
    suspend.mockRestore();
  }
  vi.advanceTimersByTime(1000);
  setHeld(root, false);
  vi.advanceTimersByTime(48);
  expect(x()).toBeGreaterThan(0.99);
});

it('keeps gain down when a seek restores a trip after blurring asleep', () => {
  stop = run(root);
  vi.advanceTimersByTime(4500);
  expect(status()).toBe('asleep');
  window.dispatchEvent(new Event('blur'));
  const entry = watched()
    .entries()
    .find((e) => e.name === 'frame-loop');
  if (!entry) throw new Error('missing frame-loop mix');
  entry.mix.seek(1000);
  expect(x()).toBe(0);
  window.dispatchEvent(new Event('focus'));
  vi.advanceTimersByTime(400);
  expect(x()).toBeGreaterThan(0);
});

it('writes the bar position once per counted blur frame', () => {
  stop = run(root);
  vi.advanceTimersByTime(1000);
  const entry = watched()
    .entries()
    .find((e) => e.name === 'frame-loop');
  if (!entry) throw new Error('missing frame-loop mix');
  const draws = vi.spyOn(entry.mix, 'probe');
  const before = frames();
  window.dispatchEvent(new Event('blur'));
  vi.advanceTimersByTime(500);
  expect(frames()).toBeGreaterThan(before);
  expect(draws).toHaveBeenCalledTimes(frames() - before);
});

it('finishes settling at the end of a Hide interval while blurred', () => {
  stop = run(root);
  vi.advanceTimersByTime(1000);
  const before = x();
  press('Hide');
  window.dispatchEvent(new Event('blur'));
  vi.advanceTimersByTime(700);
  expect(x()).toBe(before);
  vi.advanceTimersByTime(850);
  expect(x()).toBe(0);
  window.dispatchEvent(new Event('focus'));
  vi.advanceTimersByTime(350);
  expect(x()).toBeGreaterThan(0);
});

it('disables the trip cue during a held silent gap with a later recorded trip', () => {
  stop = run(root);
  vi.advanceTimersByTime(4500);
  const entry = watched()
    .entries()
    .find((item) => item.name === 'frame-loop');
  if (entry === undefined) throw new Error('missing frame-loop mix');
  entry.mix.sync(5200);
  press('Cue a trip');
  vi.advanceTimersByTime(200);
  const hold = entry.hold();
  try {
    hold.seek(4500);
    const cue = [...root.querySelectorAll('button')].find((b) => b.textContent === 'Cue a trip');
    expect(cue?.disabled).toBe(true);
    cue?.dispatchEvent(new Event('click'));
    expect(entry.mix.voices('trip')).toHaveLength(0);
  } finally {
    hold.free();
  }
});

it('finishes a focus fade begun on the frame that ends the trip', () => {
  const blurAtEnd = (now: number) => {
    if (now >= 4000) window.dispatchEvent(new Event('blur'));
    else pending = requestAnimationFrame(blurAtEnd);
  };
  // Register ahead of the ticker so both callbacks see the same frame timestamp.
  let pending = requestAnimationFrame(blurAtEnd);
  try {
    stop = run(root);
    const m = watched()
      .entries()
      .find((e) => e.name === 'frame-loop')?.mix;
    if (m === undefined) throw new Error('missing frame-loop mix');
    vi.advanceTimersByTime(4450);
    expect(m.gain).toBe(0);
    const completed = frames();
    vi.advanceTimersByTime(150);
    expect(frames()).toBe(completed);
  } finally {
    cancelAnimationFrame(pending);
  }
});

it('starts settling when the page pause is released while the window is still away', () => {
  stop = run(root);
  vi.advanceTimersByTime(900);
  const m = watched()
    .entries()
    .find((e) => e.name === 'frame-loop')?.mix;
  if (m === undefined) throw new Error('missing frame-loop mix');
  setHeld(root, true);
  window.dispatchEvent(new Event('blur'));
  vi.advanceTimersByTime(500);
  expect(m.gain).toBe(1);
  setHeld(root, false);
  vi.advanceTimersByTime(450);
  expect(m.gain).toBe(0);
});
