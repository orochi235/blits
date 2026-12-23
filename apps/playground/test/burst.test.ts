// @vitest-environment happy-dom
import { createBursts } from '@pg/app/drafting';
import { createEdits } from '@pg/app/edits';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { key, pointer, spinner } from './spinner';

const offs: (() => void)[] = [];
afterEach(() => {
  for (const off of offs.splice(0)) off();
  document.body.innerHTML = '';
  vi.useRealTimers();
});

const setup = () => {
  const e = createEdits<number>(0, () => {});
  const bursts = createBursts(e);
  offs.push(bursts.listen());
  return { e, step: bursts.burst((n: number) => bursts.set(n)) };
};

describe('burstOf', () => {
  it('records a held spinner as one step when the key comes up', () => {
    const { e, step } = setup();
    const { field, up } = spinner();
    key('keydown', 'ArrowUp', field);
    step(1);
    step(2);
    step(3);
    expect(e.now()).toBe(3);
    key('keyup', 'ArrowUp', field);
    step(4);
    pointer('pointerup', up);
    e.undo();
    expect(e.now()).toBe(3);
    e.undo();
    expect(e.now()).toBe(0);
    expect(e.canUndo()).toBe(false);
  });

  it('waits for the key that began the burst', () => {
    const { e, step } = setup();
    const { field } = spinner();
    key('keydown', 'ArrowUp', field);
    step(1);
    key('keydown', 'b', field);
    key('keyup', 'b', field);
    step(2);
    key('keyup', 'ArrowUp', field);
    e.undo();
    expect(e.now()).toBe(0);
    e.redo();
    expect(e.now()).toBe(2);
  });

  it('settles each independent composition with a draft', () => {
    const a = setup();
    const b = setup();
    const { up } = spinner();
    pointer('pointerdown', up);
    a.step(1);
    b.step(2);
    pointer('pointerup', up);
    for (const { e } of [a, b]) {
      const was = e.now();
      e.undo();
      expect(e.now()).toBe(0);
      e.redo();
      expect(e.now()).toBe(was);
    }
  });

  it('settles a commit made on blur in the same focusout', () => {
    const { e, step } = setup();
    const { field } = spinner();
    field.addEventListener('focusout', () => step(5), { once: true });
    field.dispatchEvent(new FocusEvent('focusout', { bubbles: true }));
    step(6);
    field.dispatchEvent(new FocusEvent('focusout', { bubbles: true }));
    e.undo();
    expect(e.now()).toBe(5);
  });

  it('settles a burst nothing ends once it rests', () => {
    vi.useFakeTimers();
    const { e, step } = setup();
    step(1);
    step(2);
    vi.advanceTimersByTime(5000);
    step(3);
    vi.advanceTimersByTime(5000);
    e.undo();
    expect(e.now()).toBe(2);
    e.undo();
    expect(e.now()).toBe(0);
  });
});
