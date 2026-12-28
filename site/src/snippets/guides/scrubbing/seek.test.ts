// @vitest-environment happy-dom
import { watched } from '@msb235/blits';
import { expect, it, vi } from 'vitest';
import { fakeClock } from '../../../live/test-clock';

/** The listing, played for `ms`. */
async function played(ms: number) {
  vi.resetModules();
  const undo = fakeClock();
  const slider = document.body.appendChild(document.createElement('input'));
  slider.type = 'range';
  const draw = vi.fn();
  vi.stubGlobal('scrubber', slider);
  vi.stubGlobal('draw', draw);
  await import('./seek');
  const mix = watched()
    .entries()
    .find((entry) => entry.name === 'cards')?.mix;
  if (!mix) throw new Error('missing cards mix');
  vi.advanceTimersByTime(ms);
  const pointer = (type: string, on: EventTarget) =>
    on.dispatchEvent(new PointerEvent(type, { pointerId: 1, button: 0, isPrimary: true }));
  return {
    mix,
    slider,
    draw,
    grab: () => pointer('pointerdown', slider),
    letGo: () => pointer('pointerup', window),
    seek(to: number) {
      slider.value = String(to);
      slider.dispatchEvent(new Event('input'));
    },
    finish() {
      mix.close();
      slider.remove();
      vi.unstubAllGlobals();
      undo();
    },
  };
}

it('still reaches what was played after a drag back is let go', async () => {
  const { mix, slider, grab, letGo, seek, finish } = await played(8000);
  try {
    const latest = mix.now;
    grab();
    seek(3000);
    letGo();
    vi.advanceTimersByTime(32);
    expect(mix.now).toBeLessThan(3100);
    expect(Number(slider.value)).toBe(mix.now);
    expect(Number(slider.max)).toBe(latest);
    grab();
    seek(latest);
    expect(mix.now).toBe(latest);
  } finally {
    finish();
  }
});
