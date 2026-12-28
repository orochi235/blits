// @vitest-environment happy-dom
import { patch, watched } from '@msb235/blits';
import { expect, it, vi } from 'vitest';
import { fakeClock } from '../../../live/test-clock';

/** The listing on a page that has been open 5 s. */
async function open() {
  vi.resetModules();
  const undo = fakeClock();
  const draw = vi.fn();
  vi.stubGlobal('draw', draw);
  vi.advanceTimersByTime(5000);
  const { stop } = await import('./by-hand');
  const mix = watched()
    .entries()
    .find((entry) => entry.name === 'cards')?.mix;
  if (!mix) throw new Error('missing cards mix');
  const finish = () => {
    stop();
    vi.unstubAllGlobals();
    undo();
  };
  return { mix, draw, finish };
}

const entrance = patch<unknown, Record<string, never>>(500, () => ({}), { writes: [] });

it('starts a voice cued during setup now, on a page that has been open a while', async () => {
  const { mix, draw, finish } = await open();
  try {
    const voice = mix.cue({ patch: entrance });
    vi.advanceTimersByTime(100);
    expect(draw).toHaveBeenCalled();
    expect(voice.state).toBe('live');
    expect(voice.elapsed).toBeLessThanOrEqual(100);
    vi.advanceTimersByTime(1000);
    expect(voice.state).toBe('done');
  } finally {
    finish();
  }
});

it('draws a seek at once, with no frame running', async () => {
  const { mix, draw, finish } = await open();
  try {
    mix.cue({ patch: entrance });
    vi.advanceTimersByTime(300);
    draw.mockClear();
    mix.seek(mix.now - 100);
    expect(draw).toHaveBeenCalledTimes(1);
  } finally {
    finish();
  }
});
