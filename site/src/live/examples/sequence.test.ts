// @vitest-environment happy-dom
import { watched } from '@msb235/blits';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { setHeld } from '../loop';
import { fakeClock } from '../test-clock';
import sequence from './sequence';

let restore: () => void;
let fixture: HTMLElement | undefined;
let stop: (() => void) | undefined;
beforeEach(() => {
  restore = fakeClock();
});
afterEach(() => {
  stop?.();
  fixture?.remove();
  fixture = undefined;
  restore();
});

function start(held = false) {
  const root = document.body.appendChild(document.createElement('section'));
  fixture = root;
  if (held) setHeld(root, true);
  stop = sequence(root);
  const slider = root.querySelector('input') as HTMLInputElement;
  const bars = Array.from(root.querySelectorAll<HTMLElement>('.bar'));
  const seek = (to: number) => {
    slider.value = String(to);
    slider.dispatchEvent(new Event('input', { bubbles: true }));
  };
  return { root, slider, bars, seek };
}

it('uses the actual animation frame timestamp when started later in the page', () => {
  vi.advanceTimersByTime(3011);
  start();
  vi.advanceTimersByTime(32);
  const m = watched()
    .entries()
    .find((e) => e.name === 'sequence')?.mix;
  expect(m?.timestamp).toBeGreaterThan(3000);
});

it('draws a scrub immediately while the stage is paused', () => {
  const { root, bars, seek } = start();
  vi.advanceTimersByTime(32);
  const before = bars[0]?.style.left;
  setHeld(root, true);
  seek(1200);
  expect(bars[0]?.style.left).not.toBe(before);
});

it('shows the selected endpoint through the first frame after releasing the slider', () => {
  const { slider, bars, seek } = start();
  vi.advanceTimersByTime(32);
  seek(3200);
  const endpoint = bars.map((bar) => bar.style.left);
  slider.dispatchEvent(new Event('change', { bubbles: true }));
  vi.advanceTimersByTime(16);
  expect(slider.value).toBe('3200');
  expect(bars.map((bar) => bar.style.left)).toEqual(endpoint);
});

it('holds the frame from pointer down until release without input events', () => {
  const { slider } = start();
  vi.advanceTimersByTime(320);
  const before = slider.value;
  slider.dispatchEvent(new PointerEvent('pointerdown', { pointerId: 3, button: 0, bubbles: true }));
  vi.advanceTimersByTime(320);
  expect(slider.value).toBe(before);
  window.dispatchEvent(new PointerEvent('pointerup', { pointerId: 3 }));
  vi.advanceTimersByTime(160);
  expect(Number(slider.value)).toBeGreaterThan(Number(before));
});

it('draws the initial pose without advancing an already held stage', () => {
  const { slider } = start(true);
  vi.advanceTimersByTime(32);
  expect(slider.value).toBe('0');
});

it('holds while the seek key is down and resumes on keyup', () => {
  const { slider, seek } = start();
  vi.advanceTimersByTime(500);
  slider.focus();
  for (let n = 0; n < 3; n++) {
    slider.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowLeft', bubbles: true }));
    seek(Number(slider.value) - 1);
    slider.dispatchEvent(new Event('change', { bubbles: true }));
    const value = slider.value;
    vi.advanceTimersByTime(100);
    expect(slider.value).toBe(value);
  }
  slider.dispatchEvent(new KeyboardEvent('keyup', { key: 'ArrowLeft', bubbles: true }));
  const from = Number(slider.value);
  vi.advanceTimersByTime(100);
  expect(Number(slider.value)).toBeGreaterThan(from);
});

it('removes the stage on teardown so it can mount again in the same root', () => {
  const { root } = start();
  stop?.();
  expect(root.childElementCount).toBe(0);
  stop = sequence(root);
  expect(root.querySelectorAll('.lanes')).toHaveLength(1);
  expect(root.querySelectorAll('input')).toHaveLength(1);
});

it('preserves the debugger position when it seeks back after passing the loop end', () => {
  const { slider } = start();
  vi.advanceTimersByTime(1000);
  const entry = watched()
    .entries()
    .find((e) => e.name === 'sequence');
  if (!entry) throw new Error('missing sequence');
  const hold = entry.hold();
  try {
    hold.step(2500);
    vi.advanceTimersByTime(32);
    expect(
      watched()
        .entries()
        .find((e) => e.name === 'sequence'),
    ).toBe(entry);
    hold.seek(1200);
  } finally {
    hold.free();
  }
  vi.advanceTimersByTime(32);
  expect(Number(slider.value)).toBeGreaterThanOrEqual(1200);
  expect(Number(slider.value)).toBeLessThan(1300);
});

it('uses the current playback rate after a lap', () => {
  start();
  vi.advanceTimersByTime(400);
  const m = watched()
    .entries()
    .find((e) => e.name === 'sequence')?.mix;
  if (!m) throw new Error('missing sequence');
  m.rate = 2;
  vi.advanceTimersByTime(1700);
  expect(m.now).toBeLessThan(1000);
  expect(m.rate).toBe(2);
});

it('waits for the keyboard even after releasing the pointer', () => {
  const { slider, seek } = start();
  vi.advanceTimersByTime(600);
  slider.dispatchEvent(new PointerEvent('pointerdown', { pointerId: 3, button: 0, bubbles: true }));
  slider.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowLeft', bubbles: true }));
  seek(500);
  window.dispatchEvent(new PointerEvent('pointerup', { pointerId: 3 }));
  vi.advanceTimersByTime(160);
  expect(slider.value).toBe('500');
  window.dispatchEvent(new KeyboardEvent('keyup', { key: 'ArrowLeft' }));
  vi.advanceTimersByTime(160);
  expect(Number(slider.value)).toBeGreaterThan(500);
});

it('settles its current mix when focus leaves the window', () => {
  const { bars } = start();
  vi.advanceTimersByTime(550);
  const before = bars[0]?.style.left;
  window.dispatchEvent(new Event('blur'));
  vi.advanceTimersByTime(500);
  expect(bars[0]?.style.left).not.toBe(before);
  expect(bars[0]?.style.left).toContain('calc(0 *');
});

it.each([1, 2])(
  'runs again at rate %s once a debugger plays its opening out of history',
  (rate) => {
    const { slider, bars } = start();
    vi.advanceTimersByTime(400);
    const entry = watched()
      .entries()
      .find((e) => e.name === 'sequence');
    if (!entry) throw new Error('missing sequence');
    const m = entry.mix;
    m.rate = rate;
    const at = () => bars.map((bar) => Number(/calc\(([-\d.e]+)/.exec(bar.style.left)?.[1]));
    const hold = entry.hold();
    hold.rate = 1;
    vi.advanceTimersByTime(20_000);
    expect(m.now - m.horizon).toBeLessThanOrEqual(3 * 3200);
    const ended = m.now;
    expect(at()).toEqual([1, 1, 1]);
    hold.free();
    vi.advanceTimersByTime(48);
    expect(Number(slider.value)).toBeLessThan(200);
    expect(at()).toEqual([0, 0, 0]);
    const again = () => {
      vi.advanceTimersByTime(720 / rate);
      const [first, second, third] = at() as [number, number, number];
      expect(first).toBeGreaterThan(0.5);
      expect([second, third]).toEqual([0, 0]);
      vi.advanceTimersByTime(1600 / rate);
      expect(at()).toEqual([1, 1, 1]);
    };
    again();
    // The next lap seeks back to where this run began.
    while (Number(slider.value) > 200) vi.advanceTimersByTime(16);
    expect(m.now).toBeLessThan(ended + 400);
    expect(m.rate).toBe(rate);
    again();
    // A seek back into the run before shows that run.
    m.seek(ended - 1000);
    expect(at()).toEqual([1, 1, 1]);
    expect(slider.value).toBe('3200');
  },
);

it.each([false, true])(
  'turns the slider off while a debugger holds it, stage paused %s',
  (paused) => {
    const { root, slider, seek } = start();
    vi.advanceTimersByTime(500);
    // A drag under way when the hold is taken ends there.
    slider.dispatchEvent(
      new PointerEvent('pointerdown', { pointerId: 3, button: 0, bubbles: true }),
    );
    seek(300);
    setHeld(root, paused);
    const entry = watched()
      .entries()
      .find((e) => e.name === 'sequence');
    if (!entry) throw new Error('missing sequence');
    const hold = entry.hold();
    vi.advanceTimersByTime(32);
    expect(slider.disabled).toBe(true);
    hold.seek(400);
    expect(slider.value).toBe('400');
    hold.free();
    vi.advanceTimersByTime(32);
    expect(slider.disabled).toBe(false);
    setHeld(root, false);
    vi.advanceTimersByTime(160);
    expect(Number(slider.value)).toBeGreaterThan(400);
  },
);

it('keeps its end on a whole step of the slider where history starts at a fraction', () => {
  const { root, slider } = start();
  vi.advanceTimersByTime(32);
  const held = watched()
    .entries()
    .find((e) => e.name === 'sequence');
  if (!held) throw new Error('missing sequence mix');
  const from = held.mix.now;
  const hold = held.hold();
  try {
    hold.step(3 * 3200 + 700.4);
    hold.seek(from + 1500.7);
  } finally {
    setHeld(root, true);
    hold.free();
  }
  vi.advanceTimersByTime(32);
  const min = Number(slider.min);
  expect(held.mix.horizon % 1).not.toBe(0);
  expect(min).toBeGreaterThan(0);
  expect(Number.isInteger(min)).toBe(true);
});

it('keeps the panel’s final position when it frees a paused stage', () => {
  const { root, slider } = start();
  vi.advanceTimersByTime(32);
  setHeld(root, true);
  const entry = watched()
    .entries()
    .find((e) => e.name === 'sequence');
  if (!entry) throw new Error('missing sequence mix');
  const hold = entry.hold();
  hold.step(3500);
  const end = entry.mix.now;
  hold.free();
  vi.advanceTimersByTime(32);
  expect(entry.mix.now).toBe(end);
  expect(slider.value).toBe('3200');
  setHeld(root, false);
  vi.advanceTimersByTime(48);
  expect(Number(slider.value)).toBeLessThan(3200);
});
