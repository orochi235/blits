import { createEdits } from '@pg/app/edits';
import { withAhead } from '@pg/blits/edit';
import { sameJson } from '@pg/blits/same';
import { describe, expect, it } from 'vitest';
import { comp } from './helpers';

const track = (start: number) => {
  const shown: number[] = [];
  const e = createEdits<number>(start, (x) => shown.push(x));
  return { e, shown };
};

describe('createEdits', () => {
  it('records each set as its own step', () => {
    const { e } = track(1);
    e.set(2);
    e.set(3);
    e.undo();
    expect(e.now()).toBe(2);
    e.undo();
    expect(e.now()).toBe(1);
    expect(e.canUndo()).toBe(false);
  });

  it('shows a draft without recording it, and records the set that follows as one step from before it', () => {
    const { e, shown } = track(1);
    e.draft(1.5);
    e.draft(2.5);
    expect(shown).toEqual([1.5, 2.5]);
    e.set(4);
    expect(e.now()).toBe(4);
    e.undo();
    expect(e.now()).toBe(1);
    expect(e.canUndo()).toBe(false);
    e.redo();
    expect(e.now()).toBe(4);
  });

  it('routes the sets made inside `drafting` to `draft`', () => {
    const { e } = track(1);
    e.drafting(() => e.set(2));
    e.drafting(() => e.set(3));
    expect(e.now()).toBe(3);
    e.set(3.5);
    e.undo();
    expect(e.now()).toBe(1);
  });

  it('keeps routing to `draft` after a nested `drafting` returns', () => {
    const { e } = track(1);
    e.drafting(() => {
      e.drafting(() => e.set(2));
      e.set(3);
    });
    expect(e.now()).toBe(3);
    e.set(3.5);
    e.undo();
    expect(e.now()).toBe(1);
  });

  it('records nothing when a drag settles where it began, and shows that value again', () => {
    const { e } = track(1);
    e.draft(2);
    e.set(1);
    expect(e.now()).toBe(1);
    expect(e.canUndo()).toBe(false);
  });

  it('undo while drafting drops the draft and goes back to before it', () => {
    const { e } = track(1);
    e.set(2);
    e.draft(5);
    e.undo();
    expect(e.now()).toBe(2);
    e.undo();
    expect(e.now()).toBe(1);
  });

  it('settle records the drafts on screen as one step, and does nothing with none', () => {
    const { e } = track(1);
    e.settle();
    expect(e.canUndo()).toBe(false);
    e.draft(2);
    e.draft(3);
    e.settle();
    expect(e.now()).toBe(3);
    e.undo();
    expect(e.now()).toBe(1);
    expect(e.canUndo()).toBe(false);
  });

  it("tells the lab's Undo when a draft alone makes it live, and steps the draft back", () => {
    const { e } = track(1);
    let heard = 0;
    const off = e.source.subscribe(() => heard++);
    e.draft(2);
    expect(heard).toBeGreaterThan(0);
    expect(e.source.canUndo()).toBe(true);
    e.source.undo();
    expect(e.now()).toBe(1);
    expect(e.source.canUndo()).toBe(false);
    off();
  });
});

it('clears the draft’s undo baseline while retaining the displayed value', () => {
  const { e } = track(1);
  e.set(2);
  e.draft(3);
  e.source.clear?.();
  expect(e.canUndo()).toBe(false);
  e.undo();
  expect(e.now()).toBe(3);
  e.set(4);
  e.undo();
  expect(e.now()).toBe(3);
});

it('notifies the history source when clearing a draft with no recorded edits', () => {
  const { e } = track(1);
  const undo: boolean[] = [];
  const off = e.source.subscribe(() => undo.push(e.canUndo()));
  e.draft(2);
  e.source.clear?.();
  expect(undo).toEqual([true, false]);
  off();
});

it('says a draft is over as soon as it comes back to where it began', () => {
  const { e } = track(1);
  const undo: boolean[] = [];
  const off = e.source.subscribe(() => undo.push(e.canUndo()));
  e.draft(2);
  e.draft(1);
  e.settle();
  expect(undo).toEqual([true, false]);
  off();
});

it('keeps undo and redo as they were through an edit that rebuilds the value it began from', () => {
  // `withAhead` rebuilds the composition with `book` moved to its end.
  const start = { book: { ahead: 100 }, ...comp([]) };
  const e = createEdits(start, () => {}, { same: sameJson });
  e.set(withAhead(start, 110) as typeof start);
  e.undo();
  const there = () => withAhead(e.now(), 120) as typeof start;
  const back = () => withAhead(e.now(), 100) as typeof start;
  e.draft(there());
  e.draft(back());
  expect(e.now()).toBe(start);
  expect(e.canUndo()).toBe(false);
  e.draft(there());
  e.set(back());
  expect(e.now()).toBe(start);
  expect(e.canUndo()).toBe(false);
  e.redo();
  expect(e.now().book.ahead).toBe(110);
});
