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
