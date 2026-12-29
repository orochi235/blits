// @vitest-environment happy-dom
import { watched } from '@msb235/blits';
import { expect, it, vi } from 'vitest';
import { fakeClock } from '../test-clock';
import burst from './burst';

it('bounds retained bursts when many clicks arrive without a frame', () => {
  const undo = fakeClock();
  vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue({} as never);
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
    root.remove();
    undo();
  }
});

it('exposes each Auto round’s stagger and repeats its flight after a seek', () => {
  const undo = fakeClock();
  vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue({
    scale() {},
    fillRect() {},
  } as never);
  const root = document.body.appendChild(document.createElement('div'));
  const stop = burst(root);
  try {
    const m = watched()
      .entries()
      .find((e) => e.name === 'burst')?.mix;
    const auto = m?.voices()[0];
    if (!m || !auto) throw new Error('missing Auto voice');
    const later = m.timing(auto).subjects[40];
    expect(later?.delay).toBe(1400);
    const alpha = () => (m.probe(later?.subject) as { alpha: number }).alpha;
    m.sync(1399);
    expect(alpha()).toBe(0);
    m.sync(1401);
    expect(alpha()).toBeGreaterThan(0.99);
    m.sync(9799);
    expect(alpha()).toBe(0);
    m.sync(9801);
    expect(alpha()).toBeGreaterThan(0.99);
    m.seek(1399);
    expect(alpha()).toBe(0);
    m.seek(1401);
    expect(alpha()).toBeGreaterThan(0.99);
  } finally {
    stop();
    root.remove();
    undo();
  }
});
