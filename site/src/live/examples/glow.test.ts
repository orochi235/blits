// @vitest-environment happy-dom
import { expect, it, vi } from 'vitest';
import { fakeClock } from '../test-clock';
import glow from './glow';

it('raises the card face while its hit area stays fixed', () => {
  const undo = fakeClock();
  const root = document.body.appendChild(document.createElement('div'));
  const stop = glow(root);
  try {
    const face = root.querySelector<HTMLElement>('.card');
    const hit = face?.parentElement;
    expect(hit?.className).toBe('card-hit');
    hit?.dispatchEvent(new PointerEvent('pointerover', { bubbles: true }));
    vi.advanceTimersByTime(150);
    expect(face?.style.transform).toMatch(/translateY\(-/);
    expect(hit?.style.transform).toBe('');
  } finally {
    stop();
    root.remove();
    undo();
  }
});

it('keeps the other touch glowing and removes only the row on teardown', () => {
  const undo = fakeClock();
  const root = document.body.appendChild(document.createElement('div'));
  const neighbor = root.appendChild(document.createElement('p'));
  const stop = glow(root);
  try {
    const hits = root.querySelectorAll<HTMLElement>('.card-hit');
    const pointer = (type: string, pointerId: number) =>
      new PointerEvent(type, { pointerId, pointerType: 'touch', bubbles: true });
    hits[0]?.dispatchEvent(pointer('pointerover', 1));
    hits[1]?.dispatchEvent(pointer('pointerover', 2));
    vi.advanceTimersByTime(1000);
    hits[0]?.dispatchEvent(pointer('pointerup', 1));
    vi.advanceTimersByTime(1500);
    const glowOf = (i: number) =>
      hits[i]?.querySelector<HTMLElement>('.card')?.style.getPropertyValue('--glow');
    expect(Number(glowOf(0))).toBeLessThan(0.05);
    expect(Number(glowOf(1))).toBeGreaterThan(0.95);
    stop();
    expect([...root.children]).toEqual([neighbor]);
  } finally {
    stop();
    root.remove();
    undo();
  }
});
