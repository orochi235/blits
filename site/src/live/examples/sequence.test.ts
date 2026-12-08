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
