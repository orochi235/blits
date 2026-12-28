// @vitest-environment happy-dom
import { DiagramTabs } from '@pg/app/DiagramTabs';
import { useComposition } from '@pg/app/useComposition';
import { compile } from '@pg/blits/compile';
import type { Voice } from '@pg/blits/composition';
import { Player } from '@pg/blits/player';
import type { FlowDiagramProps } from '@pg/widgets/FlowDiagram/FlowDiagram';
import { act, createElement, useEffect } from 'react';
import { createRoot } from 'react-dom/client';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { comp, subjects, voice } from './helpers';

const { drawn, made } = vi.hoisted(() => ({
  drawn: { current: null as unknown },
  made: vi.fn(),
}));
vi.mock('@pg/app/useSize', () => ({ useSize: () => [{ width: 400, height: 300 }, () => {}] }));
vi.mock('@pg/widgets/FlowDiagram', () => ({
  FlowDiagram: (props: FlowDiagramProps) => {
    drawn.current = props;
    useEffect(() => made(), []);
    return null;
  },
}));

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

const writing = (delta: Record<string, number>) => {
  const patch: Voice['patch'] = {
    kind: 'keys',
    period: 1000,
    stops: [
      { at: 0, delta },
      { at: 1, delta },
    ],
  };
  return comp([voice({ id: 'flash', patch })]);
};
const first = writing({ scale: 2, glow: 1 });
const second = writing({ scale: 3 });
const player = new Player(() => compile(first, subjects, { listed: false }), subjects, {
  levels: [],
  length: first.length,
  listed: false,
});

let at: ReturnType<typeof useComposition>;
let host: HTMLElement;
let unmount: () => void;
beforeEach(() => {
  // Not every Node the tests run on gives the page one, and the last test's composition is kept in it.
  (globalThis as { localStorage?: Storage }).localStorage?.clear();
  made.mockClear();
  function Workspace() {
    at = useComposition(first);
    return createElement(DiagramTabs, {
      comp: at.comp,
      opening: at.opening,
      faulted: new Set<string>(),
      player,
      selected: null,
      onVoice: () => {},
      onComp: at.set,
    });
  }
  host = document.body.appendChild(document.createElement('div'));
  const root = createRoot(host);
  act(() => root.render(createElement(Workspace)));
  unmount = () => act(() => root.unmount());
});
afterEach(() => {
  unmount();
  host.remove();
});

const props = () => drawn.current as FlowDiagramProps;
const tab = (name: string) =>
  act(() =>
    [...host.querySelectorAll<HTMLElement>('[role="tab"]')]
      .find((t) => t.textContent === name)
      ?.click(),
  );
const placed = () => props().positions?.get('voice:flash');

it('starts the channel fold over on an open, and on an undo across one, but not on an edit', () => {
  const fold = () => act(() => props().onSelect?.('ch:glow'));
  const folded = () => host.querySelector('nav button') !== null;
  fold();
  expect(folded()).toBe(true);
  act(() => at.set({ ...at.comp, voices: second.voices }));
  expect(folded()).toBe(true);
  expect(host.textContent).toContain('nothing writes glow');
  act(() => at.open(first));
  expect(folded()).toBe(false);
  fold();
  act(() => at.history.undo());
  expect(folded()).toBe(false);
});

it('keeps where nodes were dragged to the composition they were dragged in, across tabs', () => {
  tab('Both');
  act(() => host.querySelector<HTMLElement>('[role="switch"], input[type="checkbox"]')?.click());
  expect(props().hold).toBe(true);
  act(() => props().onMove?.([{ id: 'voice:flash', x: 40, y: 50 }]));
  expect(placed()).toEqual({ x: 40, y: 50 });
  act(() => at.set({ ...at.comp, length: 3000 }));
  tab('Timing');
  tab('Both');
  expect(placed()).toEqual({ x: 40, y: 50 });

  act(() => host.querySelector<HTMLElement>('[role="switch"], input[type="checkbox"]')?.click());
  made.mockClear();
  act(() => at.open(second));
  expect(placed()).toBeUndefined();
  // A diagram of its own, which holds none of the last one's nodes in place, with edit still on.
  expect(made).toHaveBeenCalledTimes(1);
  expect(props().hold).toBe(true);

  act(() => at.history.undo());
  expect(placed()).toEqual({ x: 40, y: 50 });
});

it("finds an opening's layout on a redo into it, or the one made since it was opened again", () => {
  const drag = (x: number) => act(() => props().onMove?.([{ id: 'voice:flash', x, y: 5 }]));
  tab('Both');
  act(() => host.querySelector<HTMLElement>('[role="switch"], input[type="checkbox"]')?.click());
  drag(10);
  act(() => at.open(second));
  drag(20);
  act(() => at.history.undo());
  expect(placed()).toEqual({ x: 10, y: 5 });
  act(() => at.history.redo());
  expect(placed()).toEqual({ x: 20, y: 5 });

  // No step of its own, but an undo and a redo come back to it as opened last.
  act(() => at.open(second));
  expect(placed()).toBeUndefined();
  drag(30);
  act(() => at.history.undo());
  expect(placed()).toEqual({ x: 10, y: 5 });
  act(() => at.history.redo());
  expect(placed()).toEqual({ x: 30, y: 5 });
});

it('keeps one opening object through edits, and makes one for each open', () => {
  const start = at.opening;
  act(() => at.set({ ...at.comp, length: 3000 }));
  expect(at.opening).toBe(start);
  act(() => at.open(second));
  const next = at.opening;
  expect(next).not.toBe(start);
  act(() => at.open(second));
  expect(at.opening).not.toBe(next);
  act(() => at.history.undo());
  expect(at.opening).toBe(start);
});

it('starts the desk scrolled to its start on an open, but not on an edit', () => {
  tab('Desk');
  const scroller = () => host.querySelector('section[aria-label="desk"] > div') as HTMLElement;
  scroller().scrollLeft = 40;
  act(() => at.set({ ...at.comp, length: 3000 }));
  expect(scroller().scrollLeft).toBe(40);
  act(() => at.open(second));
  expect(scroller().scrollLeft).toBe(0);
});
