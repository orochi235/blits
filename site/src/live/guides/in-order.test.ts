// @vitest-environment happy-dom
import { watched } from '@msb235/blits';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { setHeld } from '../loop';
import { fakeClock } from '../test-clock';
import run from './in-order';

let undo = () => {};
let root: HTMLElement;
let stop = () => {};
beforeEach(() => {
  undo = fakeClock();
  root = document.body.appendChild(document.createElement('div'));
  stop = run(root);
});
afterEach(() => {
  stop();
  root.remove();
  undo();
});

const heading = () => root.querySelector('.in-order-heading')?.firstChild?.textContent;
const scrub = () => root.querySelector('input[type=range]') as HTMLInputElement;
const load = () => root.querySelector('button') as HTMLButtonElement;
const scrubTo = (value: string) => {
  scrub().value = value;
  scrub().dispatchEvent(new Event('input', { bubbles: true }));
};

describe('the in-order guide', () => {
  it('draws a scrub on a paused stage at once', () => {
    vi.advanceTimersByTime(3000);
    expect(heading()).toBe('Quarterly report');
    setHeld(root, true);
    scrubTo(scrub().min);
    expect(heading()).toBe('');
  });

  it('offers Data loaded again after a scrub to before it', () => {
    vi.advanceTimersByTime(1000);
    const before = scrub().value;
    vi.advanceTimersByTime(32);
    load().click();
    vi.advanceTimersByTime(500);
    expect(load().disabled).toBe(true);
    setHeld(root, true);
    scrubTo(before);
    expect(load().disabled).toBe(false);
  });
});

it('allows arbitrary fractional scrub endpoints', () => {
  expect(scrub().step).toBe('any');
});

it('resumes the clock when the browser cancels a scrub', () => {
  vi.advanceTimersByTime(1000);
  scrubTo(scrub().min);
  expect(heading()).toBe('');
  scrub().dispatchEvent(new Event('pointercancel', { bubbles: true }));
  vi.advanceTimersByTime(1000);
  expect(heading()).toBe('Quarterly report');
});

it('follows a panel seek and updates the retained range on a paused stage', () => {
  vi.advanceTimersByTime(2500);
  setHeld(root, true);
  const entry = watched()
    .entries()
    .find((item) => item.name === 'in-order');
  if (!entry) throw new Error('missing in-order mix');
  const hold = entry.hold();
  try {
    hold.seek(Number(scrub().min));
    vi.advanceTimersByTime(32);
    expect(heading()).toBe('');
    hold.step(61_000);
    vi.advanceTimersByTime(32);
    expect(Number(scrub().min)).toBeCloseTo(entry.mix.horizon);
    expect(Number(scrub().value)).toBeCloseTo(entry.mix.now);
    expect(() => scrubTo(scrub().min)).not.toThrow();
  } finally {
    hold.free();
  }
});

it('exposes the live badge only while its reveal is visible, including after rewinding', () => {
  const badge = root.querySelector('.in-order-badge');
  expect(badge?.getAttribute('aria-hidden')).toBe('true');
  vi.advanceTimersByTime(1000);
  const before = scrub().value;
  load().click();
  vi.advanceTimersByTime(500);
  expect(badge?.hasAttribute('aria-hidden')).toBe(false);
  scrubTo(before);
  expect(badge?.getAttribute('aria-hidden')).toBe('true');
});

it('stops offering the recorded future when an announcement starts a new branch', () => {
  vi.advanceTimersByTime(2500);
  const before = Number(scrub().max);
  setHeld(root, true);
  scrubTo(scrub().min);
  expect(Number(scrub().max)).toBe(before);
  load().click();
  expect(scrub().max).toBe(scrub().value);
  expect(Number(scrub().max)).toBeLessThan(before);
});

it('removes the report and controls on stop so the guide can be restarted', () => {
  stop();
  expect(root.childElementCount).toBe(0);
  stop = run(root);
  expect(root.querySelectorAll('article.in-order')).toHaveLength(1);
  expect(root.querySelectorAll('input[type=range]')).toHaveLength(1);
});

it('keeps Data loaded disabled through a queued paused redraw before the shine starts', () => {
  vi.advanceTimersByTime(1000);
  setHeld(root, true);
  scrubTo(scrub().min);
  load().click();
  vi.advanceTimersByTime(34);
  expect(load().disabled).toBe(true);
  const entry = watched()
    .entries()
    .find((item) => item.name === 'in-order');
  expect(
    entry?.mix.marks(-Infinity, Infinity).filter((mark) => mark.name === 'loaded'),
  ).toHaveLength(1);
});

it('releases a pointer scrub without a change event', () => {
  vi.advanceTimersByTime(1000);
  scrub().dispatchEvent(new PointerEvent('pointerdown', { button: 0, pointerId: 2 }));
  scrubTo(scrub().min);
  expect(heading()).toBe('');
  window.dispatchEvent(new PointerEvent('pointerup', { pointerId: 2 }));
  vi.advanceTimersByTime(1000);
  expect(heading()).toBe('Quarterly report');
});

it.each([true, false])(
  'leaves a touch scrub under its original pointer, secondary ends first %s',
  (secondaryFirst) => {
    vi.advanceTimersByTime(1000);
    const fire = (target: EventTarget, type: string, pointerId: number) =>
      target.dispatchEvent(new PointerEvent(type, { button: 0, pointerId }));
    fire(scrub(), 'pointerdown', 1);
    scrubTo(scrub().min);
    fire(scrub(), 'pointerdown', 2);
    if (secondaryFirst) fire(window, 'pointerup', 2);
    vi.advanceTimersByTime(1000);
    expect(heading()).toBe('');
    fire(window, 'pointerup', 1);
    vi.advanceTimersByTime(1000);
    expect(heading()).toBe('Quarterly report');
  },
);

it('keeps the full heading and paragraph available during a partial reveal', () => {
  vi.advanceTimersByTime(100);
  expect(heading()).not.toBe('Quarterly report');
  const accessible = (selector: string) =>
    [...root.querySelectorAll(`${selector} > span:not([aria-hidden="true"])`)]
      .map((span) => span.textContent)
      .join('');
  expect(accessible('.in-order-heading')).toBe('Quarterly report');
  expect(root.querySelector('.in-order-heading')?.textContent).toBe('Quarterly report');
  expect(accessible('.in-order-line')).toContain('Revenue rose twelve percent on the quarter.');
});

it('turns the slider off while the panel holds the mix, and plays on from the panel’s seek', () => {
  vi.advanceTimersByTime(1000);
  const entry = watched()
    .entries()
    .find((item) => item.name === 'in-order');
  if (entry === undefined) throw new Error('missing mix');
  scrub().dispatchEvent(new PointerEvent('pointerdown', { button: 0, pointerId: 1 }));
  scrubTo(String(entry.mix.now - 100));
  const hold = entry.hold();
  const held = entry.mix.now;
  // An input between the hold and the next paint does nothing, now or once the panel lets go.
  scrubTo(scrub().min);
  expect(scrub().disabled).toBe(true);
  vi.advanceTimersByTime(80);
  expect(entry.mix.now).toBe(held);
  hold.seek(held - 300);
  expect(Number(scrub().value)).toBe(held - 300);
  hold.free();
  // The drag the hold cut short no longer keeps the mix still.
  vi.advanceTimersByTime(80);
  expect(scrub().disabled).toBe(false);
  expect(entry.mix.now).toBeGreaterThan(held - 300);
  expect(entry.mix.now).toBeLessThan(held - 200);
});

it('plays on after a value committed with neither a pointer nor focus on the slider', () => {
  vi.advanceTimersByTime(1000);
  scrubTo(scrub().min);
  scrub().dispatchEvent(new Event('change', { bubbles: true }));
  expect(heading()).toBe('');
  vi.advanceTimersByTime(1000);
  expect(heading()).toBe('Quarterly report');
});

it('keeps a pointer drag through a change event', () => {
  vi.advanceTimersByTime(1000);
  scrub().dispatchEvent(new PointerEvent('pointerdown', { button: 0, pointerId: 2 }));
  scrubTo(scrub().min);
  scrub().dispatchEvent(new Event('change', { bubbles: true }));
  vi.advanceTimersByTime(500);
  expect(heading()).toBe('');
});

it('offers Data loaded only while the panel leaves the mix free to take it', () => {
  vi.advanceTimersByTime(1000);
  const entry = watched()
    .entries()
    .find((item) => item.name === 'in-order');
  if (entry === undefined) throw new Error('missing mix');
  const hold = entry.hold();
  vi.advanceTimersByTime(32);
  expect(load().disabled).toBe(true);
  hold.free();
  vi.advanceTimersByTime(32);
  expect(load().disabled).toBe(false);
});
