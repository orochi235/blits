// @vitest-environment happy-dom
import { watched } from '@msb235/blits';
import { expect, it, vi } from 'vitest';
import { fakeClock } from '../test-clock';
import run from './scrubbing';

it('keeps the left edge seekable after a delayed mount and a rewind', () => {
  const undo = fakeClock();
  vi.advanceTimersByTime(1500);
  const root = document.body.appendChild(document.createElement('div'));
  const stop = run(root);
  try {
    vi.advanceTimersByTime(500);
    const slider = root.querySelector('input');
    const mix = watched()
      .entries()
      .find((entry) => entry.name === 'scrubbing')?.mix;
    if (!slider || !mix) throw new Error('scrubbing guide did not start');
    expect(Number(slider.min)).toBe(mix.horizon);
    expect(Number(slider.min)).toBeGreaterThan(0);
    vi.advanceTimersByTime(11_000);
    slider.value = slider.min;
    slider.dispatchEvent(new Event('input'));
    slider.dispatchEvent(new Event('change'));
    vi.advanceTimersByTime(40);
    expect(Number(slider.min)).toBe(mix.horizon);
    expect(Number(slider.min)).toBeLessThanOrEqual(mix.now);
  } finally {
    stop();
    root.remove();
    undo();
  }
});
