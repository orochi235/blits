// @vitest-environment happy-dom
import { watched } from '@msb235/blits';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { hasFuture, setHeld } from '../loop';
import { fakeClock } from '../test-clock';
import run from './patch-library';

let undo = () => {};
let root: HTMLElement;
let stop = () => {};
beforeEach(() => {
  undo = fakeClock();
  root = document.body.appendChild(document.createElement('div'));
});
afterEach(() => {
  stop();
  root.remove();
  undo();
});

const lamps = () => {
  const found = watched()
    .entries()
    .find((e) => e.name === 'patch-library: lamps');
  if (!found) throw new Error('missing lamps');
  return found.mix;
};

it('puts the faults and the check back on a seek back, playing on from there', () => {
  stop = run(root);
  vi.advanceTimersByTime(500);
  const entry = watched()
    .entries()
    .find((e) => e.name === 'patch-library: lamps');
  if (!entry) throw new Error('missing lamps');
  const before = entry.mix.now;
  const fault = root.querySelector<HTMLButtonElement>('button[aria-pressed]');
  if (!fault) throw new Error('missing fault button');
  const text = root.textContent;
  vi.advanceTimersByTime(100);
  fault.click();
  vi.advanceTimersByTime(500);
  expect(fault.getAttribute('aria-pressed')).toBe('true');
  expect(root.textContent).not.toBe(text);
  const hold = entry.hold();
  hold.seek(before);
  expect(fault.getAttribute('aria-pressed')).toBe('false');
  expect(root.textContent).toBe(text);
  hold.free();
  fault.click();
  vi.advanceTimersByTime(100);
  expect(fault.getAttribute('aria-pressed')).toBe('true');
});

it('keeps the recorded future through a layout notice that moves nothing', () => {
  stop = run(root);
  vi.advanceTimersByTime(500);
  const m = lamps();
  const before = m.now;
  vi.advanceTimersByTime(100);
  root.querySelector<HTMLButtonElement>('button[aria-pressed]')?.click();
  vi.advanceTimersByTime(100);
  m.seek(before);
  expect(hasFuture(m)).toBe(true);
  window.dispatchEvent(new Event('resize'));
  root.dispatchEvent(new Event('scroll'));
  expect(hasFuture(m)).toBe(true);
});

it('moves the glow as the page scrolls under a still pointer', () => {
  let top = 0;
  vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockImplementation(
    () => new DOMRect(0, top, 400, 300),
  );
  stop = run(root);
  vi.advanceTimersByTime(100);
  const lamp = root.querySelector<HTMLElement>('.glow-lamp');
  const glow = () => Number(lamp?.style.getPropertyValue('--glow'));
  root
    .querySelector('.glow-lamps')
    ?.dispatchEvent(new PointerEvent('pointermove', { clientX: 200, clientY: 250 }));
  setHeld(root, true);
  const far = glow();
  top = 100;
  root.dispatchEvent(new Event('scroll'));
  vi.advanceTimersByTime(32);
  expect(glow()).toBeGreaterThan(far);
});

it('measures ancestor layout changes and restores the recorded glow through a reflow', () => {
  let top = 0;
  let spacing = 60;
  const notices = new Map<Element, () => void>();
  const OriginalObserver = ResizeObserver;
  class LayoutObserver extends OriginalObserver {
    #notify: () => void;
    constructor(notify: () => void) {
      super(notify);
      this.#notify = notify;
    }
    override observe(el: Element) {
      notices.set(el, this.#notify);
    }
  }
  vi.stubGlobal('ResizeObserver', LayoutObserver);
  vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockImplementation(function (
    this: HTMLElement,
  ) {
    if (!this.classList.contains('glow-lamp')) return new DOMRect(0, top, 400, 96);
    const index = Array.from(this.parentElement?.children ?? []).indexOf(this);
    return new DOMRect(190 + (index - 2) * spacing, top + 38, 20, 20);
  });
  try {
    stop = run(root);
    vi.advanceTimersByTime(160);
    const stage = root.querySelector('.glow-lamps');
    const first = root.querySelector<HTMLElement>('.glow-lamp');
    const glow = () => Number(first?.style.getPropertyValue('--glow'));
    stage?.dispatchEvent(new PointerEvent('pointermove', { clientX: 80, clientY: 48 }));
    vi.advanceTimersByTime(32);
    const time = lamps().now;
    expect(glow()).toBe(1);
    vi.advanceTimersByTime(48);
    top = 100;
    spacing = 35;
    expect(notices.has(root)).toBe(true);
    notices.get(root)?.();
    expect(glow()).toBeLessThan(1);
    vi.advanceTimersByTime(64);
    lamps().seek(time);
    expect(glow()).toBe(1);
  } finally {
    vi.unstubAllGlobals();
  }
});

it('reconciles a pointer leave after playing through a held recording', async () => {
  vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockReturnValue(
    new DOMRect(0, 0, 400, 300),
  );
  stop = run(root);
  const entry = watched()
    .entries()
    .find((e) => e.name === 'patch-library: lamps');
  if (!entry) throw new Error('missing lamps');
  const stage = root.querySelector('.glow-lamps');
  vi.advanceTimersByTime(100);
  stage?.dispatchEvent(new PointerEvent('pointermove', { clientX: 200, clientY: 150 }));
  vi.advanceTimersByTime(100);
  const during = entry.mix.now;
  vi.advanceTimersByTime(100);
  root.querySelector<HTMLButtonElement>('button[aria-pressed]')?.click();
  vi.advanceTimersByTime(100);
  const hold = entry.hold();
  try {
    hold.seek(during);
    expect(hasFuture(entry.mix)).toBe(true);
    expect(entry.mix.voices('near')).toHaveLength(1);
    stage?.dispatchEvent(new PointerEvent('pointerout', { bubbles: true }));
    expect(entry.mix.voices('near')).toHaveLength(1);
    hold.rate = 1;
    await vi.advanceTimersByTimeAsync(500);
    expect(hasFuture(entry.mix)).toBe(false);
    expect(entry.mix.voices('near').some((voice) => voice.state === 'live')).toBe(false);
  } finally {
    hold.free();
  }
});

it('restores the glow when the lamps scroll back under an unmoved pointer', () => {
  let top = 0;
  vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockImplementation(
    () => new DOMRect(0, top, 400, 300),
  );
  stop = run(root);
  vi.advanceTimersByTime(100);
  const stage = root.querySelector('.glow-lamps');
  const near = () =>
    lamps()
      .voices('near')
      .some((voice) => voice.state === 'live');
  stage?.dispatchEvent(
    new PointerEvent('pointermove', { clientX: 200, clientY: 150, bubbles: true }),
  );
  vi.advanceTimersByTime(32);
  expect(near()).toBe(true);
  top = 500;
  stage?.dispatchEvent(new PointerEvent('pointerleave'));
  window.dispatchEvent(new Event('scroll'));
  vi.advanceTimersByTime(32);
  expect(near()).toBe(false);
  top = 0;
  window.dispatchEvent(new Event('scroll'));
  vi.advanceTimersByTime(32);
  expect(near()).toBe(true);
});
