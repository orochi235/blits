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

it('holds from a seek key that moves nothing until focus leaves, and not on another key', async () => {
  const { mix, slider, finish } = await played(1000);
  const press = (key: string) => slider.dispatchEvent(new KeyboardEvent('keydown', { key }));
  try {
    slider.focus();
    press('Tab');
    vi.advanceTimersByTime(100);
    const at = mix.now;
    expect(at).toBeGreaterThan(1000);
    press('End');
    vi.advanceTimersByTime(500);
    expect(mix.now).toBe(at);
    slider.blur();
    vi.advanceTimersByTime(100);
    expect(mix.now).toBeGreaterThan(at);
    expect(mix.now - at).toBeLessThan(150);
  } finally {
    finish();
  }
});

it('draws on every frame, held or not, and never from the handler', async () => {
  const { slider, draw, grab, seek, finish } = await played(1000);
  try {
    expect(draw).toHaveBeenCalled();
    grab();
    vi.advanceTimersByTime(32);
    draw.mockClear();
    seek(Number(slider.max) - 500);
    expect(draw).not.toHaveBeenCalled();
    vi.advanceTimersByTime(16);
    expect(draw).toHaveBeenCalledTimes(1);
  } finally {
    finish();
  }
});
