// @vitest-environment happy-dom
import { watched } from '@msb235/blits';
import { expect, it } from 'vitest';
import { fakeClock } from '../test-clock';
import burst from './burst';

it('bounds retained bursts when many clicks arrive without a frame', () => {
  const undo = fakeClock();
  const root = document.body.appendChild(document.createElement('div'));
  const stop = burst(root);
  try {
    const canvas = root.querySelector('canvas') as HTMLCanvasElement;
    const mix = watched()
      .entries()
      .find((e) => e.name === 'burst')?.mix;
    expect(Number.isFinite(mix?.now)).toBe(true);
    for (let i = 0; i < 100; i++) canvas.click();
    expect(mix?.voices()).toHaveLength(33);
  } finally {
    stop();
    undo();
  }
});
