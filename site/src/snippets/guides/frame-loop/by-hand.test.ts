// @vitest-environment happy-dom
import { watched } from '@msb235/blits';
import { expect, it, vi } from 'vitest';
import { fakeClock } from '../../../live/test-clock';

it('starts a voice cued during setup now, on a page that has been open a while', async () => {
  const undo = fakeClock();
  const draw = vi.fn();
  vi.stubGlobal('draw', draw);
  vi.advanceTimersByTime(5000);
  const { stop } = await import('./by-hand');
  try {
    const mix = watched()
      .entries()
      .find((entry) => entry.name === 'cards')?.mix;
    if (!mix) throw new Error('missing cards mix');
    const entrance = mix.cue({ patch: { duration: 500, writes: [], at: () => ({}) } });
    vi.advanceTimersByTime(100);
    expect(draw).toHaveBeenCalled();
    expect(entrance.state).toBe('live');
    expect(entrance.elapsed).toBeLessThanOrEqual(100);
    vi.advanceTimersByTime(1000);
    expect(entrance.state).toBe('done');
  } finally {
    stop();
    vi.unstubAllGlobals();
    undo();
  }
});
