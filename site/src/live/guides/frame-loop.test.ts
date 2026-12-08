// @vitest-environment happy-dom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { setHeld } from '../loop';
import { fakeClock } from '../test-clock';
import run from './frame-loop';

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

const frames = () =>
  Number(/frames\s+(\d+)/.exec(root.querySelector('.rig-read')?.textContent ?? '')?.[1]);
const status = () => root.querySelector('.rig-read')?.textContent?.trim().split(/\s+/)[0];
const x = () =>
  Number(/calc\(([-\d.e]+)/.exec((root.querySelector('.bar') as HTMLElement).style.left)?.[1]);
const press = (label: string) =>
  [...root.querySelectorAll('button')].find((b) => b.textContent?.startsWith(label))?.click();

describe('the frame-loop guide', () => {
  it('opened paused, waits without a frame', () => {
    setHeld(root, true);
    stop = run(root);
    vi.advanceTimersByTime(200);
    expect(frames()).toBe(0);
  });

  it('says paused when its hidden interval ends while paused', () => {
    stop = run(root);
    vi.advanceTimersByTime(100);
    press('Hide');
    setHeld(root, true);
    vi.advanceTimersByTime(2000);
    expect(status()).toBe('paused');
  });

  it('catches up only the hidden time it spent playing', () => {
    stop = run(root);
    press('Catch up');
    vi.advanceTimersByTime(1000);
    press('Hide');
    vi.advanceTimersByTime(200);
    setHeld(root, true);
    vi.advanceTimersByTime(2000);
    setHeld(root, false);
    vi.advanceTimersByTime(40);
    // About 1.25 s into the 4 s trip; counting the paused time would put it near 2.5 s.
    expect(x()).toBeGreaterThan(0.75);
    expect(x()).toBeLessThan(0.87);
  });

  it('settles the trip to rest as the window loses focus, then stops', () => {
    stop = run(root);
    vi.advanceTimersByTime(1000);
    const at = x();
    const before = frames();
    window.dispatchEvent(new Event('blur'));
    vi.advanceTimersByTime(1000);
    const after = frames();
    expect(after).toBeGreaterThan(before);
    expect(x()).toBeLessThan(at / 2);
    vi.advanceTimersByTime(1000);
    expect(frames()).toBe(after);
  });
});

it('starts its first trip on Play after an initially paused mount', () => {
  setHeld(root, true);
  stop = run(root);
  vi.advanceTimersByTime(2000);
  setHeld(root, false);
  vi.advanceTimersByTime(1000);
  expect(x()).toBeGreaterThan(0.5);
  expect(x()).toBeLessThan(0.9);
});
