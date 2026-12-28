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

it.each(['touch', 'pen'])(
  'releases only the capture a %s press takes for the stage around the cards',
  (pointerType) => {
    const undo = fakeClock();
    const stage = document.body.appendChild(document.createElement('div'));
    const root = stage.appendChild(document.createElement('div'));
    const sibling = root.appendChild(document.createElement('div'));
    const stop = glow(root);
    const press = (el: HTMLElement) => {
      el.setPointerCapture(4);
      el.dispatchEvent(
        new PointerEvent('pointerdown', { bubbles: true, pointerId: 4, pointerType }),
      );
      return el.hasPointerCapture(4);
    };
    try {
      const row = root.querySelector('.cards') as HTMLElement;
      expect([stage, root, row].map(press)).toEqual([false, false, false]);
      expect(press(sibling)).toBe(true);
      sibling.releasePointerCapture(4);
      expect([stage, root, row].some((el) => el.hasAttribute('data-clicks'))).toBe(false);
      stop();
      expect(press(stage)).toBe(true);
    } finally {
      stop();
      stage.remove();
      undo();
    }
  },
);

it('leaves a control the mouse capture it takes for a drag', () => {
  const undo = fakeClock();
  const root = document.body.appendChild(document.createElement('div'));
  const grip = root.appendChild(document.createElement('div'));
  const stop = glow(root);
  try {
    grip.addEventListener('pointerdown', (e) => grip.setPointerCapture(e.pointerId));
    const mouse = { bubbles: true, pointerId: 1, pointerType: 'mouse' };
    grip.dispatchEvent(new PointerEvent('pointerdown', mouse));
    grip.dispatchEvent(new PointerEvent('gotpointercapture', mouse));
    expect(grip.hasPointerCapture(1)).toBe(true);
  } finally {
    stop();
    root.remove();
    undo();
  }
});
