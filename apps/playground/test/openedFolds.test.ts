// @vitest-environment happy-dom
import { useComposition } from '@pg/app/useComposition';
import { useScore } from '@pg/app/useScore';
import { act, createElement } from 'react';
import { createRoot } from 'react-dom/client';
import { beforeEach, expect, it } from 'vitest';
import { comp, group, subjects, voice } from './helpers';

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

beforeEach(() => (globalThis as { localStorage?: Storage }).localStorage?.clear());

it('starts the folds over on undo and redo across an opening, and keeps them within one', () => {
  const made = (title: string) => ({
    ...comp(
      [voice({ id: 'a', owner: 'g', patch: { kind: 'keys', period: 1000, stops: [] } })],
      [group({ id: 'g' })],
    ),
    title,
  });
  const start = made('first');
  let at!: ReturnType<typeof useComposition>;
  let score!: ReturnType<typeof useScore>;
  function Workspace() {
    at = useComposition(start);
    score = useScore(at.comp, subjects, at.opened);
    return null;
  }
  const root = createRoot(document.createElement('div'));
  act(() => root.render(createElement(Workspace)));
  const folded = () => score.headers.some((h) => h.folded);
  const fold = () => act(() => score.fold('g', true));
  try {
    act(() => at.open(made('second')));
    fold();
    expect(folded()).toBe(true);
    act(() => at.set({ ...at.comp, length: 3000 }));
    act(() => at.history.undo());
    expect(folded()).toBe(true);

    act(() => at.history.undo());
    expect(at.comp.title).toBe('first');
    expect(folded()).toBe(false);
    fold();
    act(() => at.history.redo());
    expect(at.comp.title).toBe('second');
    expect(folded()).toBe(false);

    fold();
    act(() => at.open(made('second')));
    expect(folded()).toBe(false);
    act(() => at.history.redo());
    expect(at.comp.length).toBe(3000);
  } finally {
    act(() => root.unmount());
  }
});

it('keeps one opening through undo and redo on both sides of a reopening', () => {
  const start = { ...comp([]), title: 'first' };
  let at!: ReturnType<typeof useComposition>;
  const root = createRoot(document.createElement('div'));
  function Workspace() {
    at = useComposition(start);
    return null;
  }
  act(() => root.render(createElement(Workspace)));
  try {
    act(() => at.open({ ...start, title: 'second' }));
    const opened = at.opened;
    act(() => at.set({ ...at.comp, length: 3000 }));
    act(() => at.set({ ...at.comp, length: 4000 }));
    act(() => at.history.undo());
    expect(at.opened).toBe(opened);

    act(() => at.open({ ...at.comp }));
    const { opening } = at;
    expect(at.opened).not.toBe(opened);
    for (const step of ['redo', 'undo', 'undo', 'redo'] as const) {
      act(() => at.history[step]());
      expect(at.opening).toBe(opening);
    }

    act(() => at.history.undo());
    act(() => at.history.undo());
    expect(at.comp.title).toBe('first');
    expect(at.opening).not.toBe(opening);
    act(() => at.history.redo());
    expect(at.opening).toBe(opening);
  } finally {
    act(() => root.unmount());
  }
});
