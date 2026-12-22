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
    hits[0]?.dispatchEvent(pointer('pointerout', 1));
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

it('starts a hover before its first draw at rest and eases on subsequent frames', () => {
  const undo = fakeClock();
  const root = document.body.appendChild(document.createElement('div'));
  const stop = glow(root);
  try {
    const hit = root.querySelector('.card-hit');
    const face = hit?.querySelector<HTMLElement>('.card');
    hit?.dispatchEvent(new PointerEvent('pointerover', { bubbles: true }));
    vi.advanceTimersByTime(16);
    expect(Number(face?.style.getPropertyValue('--glow'))).toBe(0);
    vi.advanceTimersByTime(64);
    const lift = Number(face?.style.getPropertyValue('--glow'));
    expect(lift).toBeGreaterThan(0);
    expect(lift).toBeLessThan(1);
  } finally {
    stop();
    root.remove();
    undo();
  }
});

it.each(['touch', 'pen'])('follows a %s the browser captured from card to card', (pointerType) => {
  const undo = fakeClock();
  const root = document.body.appendChild(document.createElement('div'));
  const stop = glow(root);
  try {
    const [first, second] = root.querySelectorAll<HTMLElement>('.card-hit');
    if (first === undefined || second === undefined) throw new Error('missing cards');
    const send = (hit: HTMLElement, type: string, relatedTarget: HTMLElement | null = null) =>
      hit.dispatchEvent(
        new PointerEvent(type, { bubbles: true, pointerId: 4, pointerType, relatedTarget }),
      );
    // As a browser does, a captured pointer crosses no boundary.
    const cross = (from: HTMLElement, to: HTMLElement) => {
      if (first.hasPointerCapture(4)) return;
      send(from, 'pointerout', to);
      send(to, 'pointerover', from);
    };
    const at = (hit: HTMLElement) =>
      Number(hit.querySelector<HTMLElement>('.card')?.style.getPropertyValue('--glow'));
    send(first, 'pointerover');
    first.setPointerCapture(4);
    send(first, 'pointerdown');
    vi.advanceTimersByTime(800);
    expect(at(first)).toBeGreaterThan(0.95);
    cross(first, second);
    vi.advanceTimersByTime(1800);
    expect(at(first)).toBeLessThan(0.05);
    expect(at(second)).toBeGreaterThan(0.95);
  } finally {
    stop();
    root.remove();
    undo();
  }
});

it.each(['touch', 'pen'])('releases %s capture from outside the card row', (pointerType) => {
  const undo = fakeClock();
  const root = document.body.appendChild(document.createElement('div'));
  const stop = glow(root);
  try {
    root.setPointerCapture(4);
    root.dispatchEvent(
      new PointerEvent('gotpointercapture', { bubbles: true, pointerId: 4, pointerType }),
    );
    expect(root.hasPointerCapture(4)).toBe(false);
    expect(root.hasAttribute('data-clicks')).toBe(false);
  } finally {
    stop();
    root.remove();
    undo();
  }
});
