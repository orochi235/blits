// @vitest-environment happy-dom
import { watched } from '@msb235/blits';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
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
