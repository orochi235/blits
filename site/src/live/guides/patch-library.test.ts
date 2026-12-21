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
