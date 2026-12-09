// @vitest-environment happy-dom
import { watched } from '@msb235/blits';
import { expect, it, vi } from 'vitest';
import { setHeld } from '../loop';
import { fakeClock } from '../test-clock';
import debugging from './debugging';

it('repaints its lamps, voice rows and idle button on a paused seek, then removes its rig', () => {
  const undo = fakeClock();
  const root = document.body.appendChild(document.createElement('div'));
  const neighbor = root.appendChild(document.createElement('p'));
  const stop = debugging(root);
  try {
    vi.advanceTimersByTime(600);
    const entry = watched()
      .entries()
      .find((e) => e.name === 'debugging: lamps');
    if (entry === undefined) throw new Error('missing mix');
    const time = entry.mix.now;
    const lamp = root.querySelector<HTMLElement>('.debug-lamp');
    const initial = lamp?.style.getPropertyValue('--y');
    const idle = [...root.querySelectorAll('button')].find((b) => b.textContent === 'Stop idle');
    const read = root.querySelector('.debug-read');
    vi.advanceTimersByTime(16);
    idle?.click();
    vi.advanceTimersByTime(500);
    expect(lamp?.style.getPropertyValue('--y')).not.toBe(initial);
    expect(idle?.textContent).toBe('Start idle');
    expect(read?.textContent).toContain('fading');
    setHeld(root, true);
    const hold = entry.hold();
    try {
      hold.seek(time);
      expect(lamp?.style.getPropertyValue('--y')).toBe(initial);
      expect(idle?.textContent).toBe('Stop idle');
      expect(read?.textContent).not.toContain('fading');
    } finally {
      hold.free();
    }
    stop();
    expect([...root.children]).toEqual([neighbor]);
  } finally {
    stop();
    root.remove();
    undo();
  }
});
