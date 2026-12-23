// @vitest-environment happy-dom
import { useComposition } from '@pg/app/useComposition';
import { useScore } from '@pg/app/useScore';
import { act, createElement } from 'react';
import { createRoot } from 'react-dom/client';
import { expect, it } from 'vitest';
import { comp, group, subjects, voice } from './helpers';

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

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
