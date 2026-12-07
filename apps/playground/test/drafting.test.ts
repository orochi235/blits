// @vitest-environment happy-dom
import { burstOf } from '@pg/app/drafting';
import { createEdits } from '@pg/app/edits';
import { expect, it } from 'vitest';

const key = (type: 'keydown' | 'keyup', key: string) =>
  window.dispatchEvent(new KeyboardEvent(type, { key }));

it('finishes a spinner gesture when the browser cancels its pointer', () => {
  const e = createEdits<number>(0, () => {});
  const step = burstOf(e, e.set);
  window.dispatchEvent(new Event('pointerdown'));
  step(1);
  window.dispatchEvent(new Event('pointercancel'));
  window.dispatchEvent(new Event('pointerdown'));
  step(2);
  window.dispatchEvent(new Event('pointerup'));
  e.undo();
  expect(e.now()).toBe(1);
});

it('records wheel and successive key steps separately', () => {
  const e = createEdits<number>(0, () => {});
  const step = burstOf(e, e.set);
  window.dispatchEvent(new Event('wheel'));
  step(1);
  key('keydown', 'ArrowUp');
  step(2);
  key('keyup', 'ArrowUp');
  key('keydown', 'ArrowUp');
  step(3);
  key('keyup', 'ArrowUp');
  window.dispatchEvent(new Event('focusout'));
  e.undo();
  expect(e.now()).toBe(2);
  e.undo();
  expect(e.now()).toBe(1);
  e.undo();
  expect(e.now()).toBe(0);
});

it('settles the most recent key when it is released before the earlier key', () => {
  const e = createEdits<number>(0, () => {});
  const step = burstOf(e, e.set);
  key('keydown', 'ArrowUp');
  step(1);
  key('keydown', 'ArrowDown');
  step(2);
  key('keyup', 'ArrowDown');
  const settled = e.now();
  e.set(3);
  key('keyup', 'ArrowUp');
  window.dispatchEvent(new Event('focusout'));
  e.undo();
  expect(e.now()).toBe(settled);
});
