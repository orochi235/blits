// @vitest-environment happy-dom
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
    load().click();
    vi.advanceTimersByTime(500);
    expect(load().disabled).toBe(true);
    setHeld(root, true);
    scrubTo(before);
    expect(load().disabled).toBe(false);
  });
});
