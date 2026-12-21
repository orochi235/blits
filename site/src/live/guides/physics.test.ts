// @vitest-environment happy-dom
import { watched } from '@msb235/blits';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { fakeClock } from '../test-clock';
import run from './physics';

let undo = () => {};
let stop = () => {};
let root: HTMLElement;
/** Where the last paint drew each box, in canvas pixels. */
let drawn: [number, number][] = [];
beforeEach(() => {
  undo = fakeClock();
  const ctx = {
    scale: () => {
      drawn = [];
    },
    translate: (x: number, y: number) => drawn.push([x, y]),
    fillRect() {},
    save() {},
    restore() {},
    rotate() {},
  };
  vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(ctx as never);
  vi.spyOn(HTMLCanvasElement.prototype, 'clientWidth', 'get').mockReturnValue(600);
  root = document.body.appendChild(document.createElement('div'));
});
afterEach(() => {
  stop();
  root.remove();
  undo();
});

it('tidies the boxes, lets them go from their places, and seeks back through both', async () => {
  stop = run(root);
  const button = root.querySelector('button') as HTMLButtonElement;
  await vi.waitFor(() => expect(button.disabled).toBe(false));
  vi.advanceTimersByTime(300);
  const found = watched()
    .entries()
    .find((e) => e.name === 'physics');
  if (!found) throw new Error('missing physics mix');
  const m = found.mix;
  const early = drawn;
  const before = m.now;
  vi.advanceTimersByTime(100);
  const loose = drawn;
  button.click();
  expect(button.textContent).toBe('Let go');
  // The move starts where physics had each box.
  drawn.forEach((at, i) => {
    expect(at[0]).toBeCloseTo(loose[i]?.[0] as number, 3);
    expect(at[1]).toBeCloseTo(loose[i]?.[1] as number, 3);
  });
  vi.advanceTimersByTime(200);
  const midway = m.now;
  const moving = drawn;
  vi.advanceTimersByTime(600);
  const row = drawn;
  const tidied = m.now;
  expect(row).not.toEqual(moving);
  vi.advanceTimersByTime(200);
  expect(drawn).toEqual(row);

  button.click();
  expect(button.textContent).toBe('Tidy');
  vi.advanceTimersByTime(32);
  drawn.forEach((at, i) => {
    expect(Math.hypot(at[0] - (row[i]?.[0] ?? 0), at[1] - (row[i]?.[1] ?? 0))).toBeLessThan(2);
  });

  m.seek(tidied);
  expect(button.textContent).toBe('Let go');
  expect(drawn).toEqual(row);
  m.seek(midway);
  expect(drawn).toEqual(moving);
  m.seek(before);
  expect(button.textContent).toBe('Tidy');
  expect(drawn).toEqual(early);
});
