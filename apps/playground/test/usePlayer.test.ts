// @vitest-environment happy-dom
import { useComposition } from '@pg/app/useComposition';
import { usePlayer } from '@pg/app/usePlayer';
import { Player } from '@pg/blits/player';
import { subjectsOf } from '@pg/blits/stage';
import { act, createElement, useMemo } from 'react';
import { createRoot } from 'react-dom/client';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { comp, voice } from './helpers';

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

const made = (weight: number) =>
  comp([voice({ id: 'a', weight, patch: { kind: 'keys', period: 1000, stops: [] } })]);
const tick = () => {};

let at: ReturnType<typeof useComposition>;
let player: Player;
let unmount: () => void;
beforeEach(() => {
  (globalThis as { localStorage?: Storage }).localStorage?.clear();
  function Workspace() {
    at = useComposition(made(1));
    const { stage } = at.comp;
    const subjects = useMemo(() => subjectsOf(stage), [stage]);
    player = usePlayer(at.comp, subjects, at.opened, tick);
    return null;
  }
  const root = createRoot(document.createElement('div'));
  act(() => root.render(createElement(Workspace)));
  unmount = () => act(() => root.unmount());
});
afterEach(() => {
  unmount();
  vi.restoreAllMocks();
});

/** Changes the running mix, as a live control does. */
const enliven = () => {
  player.liveMix((m) => m.mute());
  expect(player.livened).toBe(true);
};

it('drops the live changes on an open, of what is showing too, and on an undo and redo across one', () => {
  const steps: [string, () => void][] = [
    ['open', () => at.open(made(0.5))],
    ['reopen', () => at.open(made(0.5))],
    ['undo', () => at.history.undo()],
    ['redo', () => at.history.redo()],
  ];
  for (const [name, step] of steps) {
    enliven();
    act(step);
    expect(player.livened, name).toBe(false);
  }
});

it('builds once for each open, edit, or new stage', () => {
  const rebuild = vi.spyOn(Player.prototype, 'rebuild');
  const count = (step: () => void) => {
    rebuild.mockClear();
    act(step);
    return rebuild.mock.calls.length;
  };
  expect(count(() => at.open(made(0.5)))).toBe(1);
  expect(count(() => at.open(made(0.5)))).toBe(1);
  expect(count(() => at.set(made(0.25)))).toBe(1);
  const was = player;
  // A new player is built as it is made, and once more as it goes on the debug panel's list.
  expect(count(() => at.open({ ...made(1), stage: { kind: 'dots', cols: 2, rows: 1 } }))).toBe(1);
  expect(player).not.toBe(was);
});
