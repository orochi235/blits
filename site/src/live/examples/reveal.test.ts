// @vitest-environment happy-dom
import { watched } from '@msb235/blits';
import { expect, it, vi } from 'vitest';
import { fakeClock } from '../test-clock';
import reveal from './reveal';

it('keeps one looping voice through a debugger seek and a focus settle', () => {
  const undo = fakeClock();
  const root = document.body.appendChild(document.createElement('div'));
  const stop = reveal(root);
  try {
    const entry = watched()
      .entries()
      .find((e) => e.name === 'reveal');
    if (!entry) throw new Error('missing reveal mix');
    const first = entry.mix.voices()[0];
    vi.advanceTimersByTime(4700);
    const hold = entry.hold();
    hold.seek(300);
    hold.free();
    window.dispatchEvent(new Event('blur'));
    vi.advanceTimersByTime(800);
    window.dispatchEvent(new Event('focus'));
    vi.advanceTimersByTime(4700);
    expect(entry.mix.voices()).toEqual([first]);
    expect(entry.mix.voices()[0]?.elapsed).toBeGreaterThan(4300);
  } finally {
    stop();
    root.remove();
    undo();
  }
});
