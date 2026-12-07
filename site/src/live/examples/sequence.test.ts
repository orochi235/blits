// @vitest-environment happy-dom
import { watched } from '@msb235/blits';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { setHeld } from '../loop';
import { fakeClock } from '../test-clock';
import sequence from './sequence';

let restore: () => void;
let stop: (() => void) | undefined;
beforeEach(() => {
  restore = fakeClock();
});
afterEach(() => {
  stop?.();
  restore();
});

function start() {
  const root = document.body.appendChild(document.createElement('section'));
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
