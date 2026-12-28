// @vitest-environment happy-dom
import { createBursts } from '@pg/app/drafting';
import { createEdits } from '@pg/app/edits';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { key, pointer, spinner, wheel } from './spinner';

const setup = () => {
  const e = createEdits<number>(0, () => {});
  const bursts = createBursts(e);
  offs.push(bursts.listen());
  return { e, bursts, step: bursts.burst(bursts.set) };
};
const offs: (() => void)[] = [];
beforeEach(() => {
  vi.useFakeTimers();
});
afterEach(() => {
  for (const off of offs.splice(0)) off();
  document.body.innerHTML = '';
  vi.useRealTimers();
});

/** Every value `e` steps back through to its start. */
const undone = (e: ReturnType<typeof setup>['e']) => {
  const seen: number[] = [];
  while (e.canUndo()) {
    e.undo();
    seen.push(e.now());
  }
  return seen;
};

it('finishes a spinner gesture when the browser cancels its pointer', () => {
  const { e, step } = setup();
  const { up } = spinner();
  pointer('pointerdown', up);
  step(1);
  pointer('pointercancel', up);
  pointer('pointerdown', up);
  step(2);
  pointer('pointerup', up);
  e.undo();
  expect(e.now()).toBe(1);
});

it('records wheel and successive key steps separately', () => {
  const { e, step } = setup();
  const { field } = spinner();
  wheel(field);
  step(1);
  key('keydown', 'ArrowUp', field);
  step(2);
  key('keyup', 'ArrowUp', field);
  key('keydown', 'ArrowUp', field);
  step(3);
  key('keyup', 'ArrowUp', field);
  field.blur();
  expect(undone(e)).toEqual([2, 1, 0]);
});

it('settles the most recent key when it is released before the earlier key', () => {
  const { e, bursts, step } = setup();
  const { field } = spinner();
  key('keydown', 'ArrowUp', field);
  step(1);
  key('keydown', 'ArrowDown', field);
  step(2);
  key('keyup', 'ArrowDown', field);
  const settled = e.now();
  bursts.set(3);
  key('keyup', 'ArrowUp', field);
  field.blur();
  e.undo();
  expect(e.now()).toBe(settled);
});

it.each([
  ['another key', () => key('keydown', 'Shift', document.activeElement as Element)],
  [
    'a tap elsewhere',
    () => {
      pointer('pointerdown', document.body, 2);
      pointer('pointerup', document.body, 2);
    },
  ],
  ['the wheel elsewhere', () => wheel(document.body)],
  ['a slow repeat', () => vi.advanceTimersByTime(5000)],
])('keeps a held key or button one step through %s', (_, meanwhile) => {
  const { field, up } = spinner();
  const byKey = setup();
  key('keydown', 'ArrowUp', field);
  byKey.step(1);
  meanwhile();
  key('keydown', 'ArrowUp', field, true);
  byKey.step(2);
  key('keyup', 'ArrowUp', field);
  expect(undone(byKey.e)).toEqual([0]);

  const byPointer = setup();
  pointer('pointerdown', up);
  byPointer.step(1);
  meanwhile();
  byPointer.step(2);
  pointer('pointerup', up);
  expect(undone(byPointer.e)).toEqual([0]);
});

it.each([
  ['the same field', false],
  ['another field', true],
])('gives a held button its own repeats while a key or the wheel steps %s', (_, elsewhere) => {
  const { e, step } = setup();
  const { field: beside, up } = spinner();
  const field = elsewhere ? spinner().field : beside;
  let n = 0;
  const next = () => step(++n);
  // As weasel's field steps: at once for a key, the wheel and a press, then from a timer for a held button.
  field.addEventListener('keydown', (ev) => {
    ev.stopPropagation();
    next();
  });
  field.addEventListener('wheel', next);
  let repeat: ReturnType<typeof setInterval> | undefined;
  up.addEventListener('pointerdown', () => {
    next();
    repeat = setInterval(next, 60);
  });
  up.addEventListener('pointerup', () => clearInterval(repeat));

  pointer('pointerdown', up);
  vi.advanceTimersByTime(60);
  key('keydown', 'ArrowUp', field);
  vi.advanceTimersByTime(120);
  key('keyup', 'ArrowUp', field);
  vi.advanceTimersByTime(60);
  expect(n).toBe(6);
  wheel(field);
  vi.advanceTimersByTime(120);
  pointer('pointerup', up);
  // Letting the button go settles its last repeats, with nothing left to rest.
  expect(vi.getTimerCount()).toBe(0);
  expect(undone(e)).toEqual([7, 6, 3, 2, 0]);
});

it('forgets a key held as the window loses focus', () => {
  const { e, step } = setup();
  const { field } = spinner();
  key('keydown', 'ArrowUp', field);
  step(1);
  window.dispatchEvent(new Event('blur'));
  key('keydown', 'ArrowUp', field);
  step(2);
  key('keyup', 'ArrowUp', field);
  expect(undone(e)).toEqual([1, 0]);
});

it('settles a pending burst before another control drafts or sets', () => {
  const { e, bursts, step } = setup();
  const { field } = spinner();
  const drag = bursts.draft(bursts.set);
  wheel(field);
  step(1);
  drag(5);
  vi.advanceTimersByTime(5000);
  drag(6);
  bursts.set(7);
  expect(undone(e)).toEqual([1, 0]);

  wheel(field);
  step(1);
  bursts.set(2);
  expect(undone(e)).toEqual([1, 0]);
});

it('takes a panel draft made inside a burst as part of it', () => {
  const { e, bursts } = setup();
  const { field } = spinner();
  const step = bursts.burst(bursts.draft(bursts.set));
  key('keydown', 'ArrowUp', field);
  step(1);
  step(2);
  key('keyup', 'ArrowUp', field);
  expect(undone(e)).toEqual([0]);
});

it('leaves no timer or listener once it stops listening, and listens again', () => {
  const e = createEdits<number>(0, () => {});
  const settle = vi.spyOn(e, 'settle');
  const bursts = createBursts(e);
  const step = bursts.burst(bursts.set);
  const { field } = spinner();
  const off = bursts.listen();
  wheel(field);
  step(1);
  off();
  settle.mockClear();
  expect(vi.getTimerCount()).toBe(0);
  field.blur();
  expect(settle).not.toHaveBeenCalled();
  step(2);
  expect(vi.getTimerCount()).toBe(0);

  offs.push(bursts.listen());
  key('keydown', 'ArrowUp', field);
  step(3);
  step(4);
  key('keyup', 'ArrowUp', field);
  expect(undone(e)).toEqual([2, 1, 0]);
});
