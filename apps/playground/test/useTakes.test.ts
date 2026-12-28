// @vitest-environment happy-dom
import { useTakes } from '@pg/app/useTakes';
import { compile } from '@pg/blits/compile';
import { Player } from '@pg/blits/player';
import { act, createElement } from 'react';
import { createRoot } from 'react-dom/client';
import { expect, it } from 'vitest';
import { comp, play, subjects } from './helpers';

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

it('restores a canceled drag and keeps a pending take within one opening', () => {
  const levels = [{ name: 'x', value: 0, min: 0, max: 1, moves: [{ at: 0, value: 0.25 }] }];
  const score = { ...comp([]), levels };
  const player = new Player((listed) => compile(score, subjects, { listed }), subjects, {
    levels,
    listed: false,
  });
  const node = document.body.appendChild(document.createElement('div'));
  const root = createRoot(node);
  const current: { takes?: ReturnType<typeof useTakes> } = {};
  function Scene({ opened }: { opened: number }) {
    current.takes = useTakes(player, opened, levels, true);
    return null;
  }
  const show = (opened: number) => act(() => root.render(createElement(Scene, { opened })));
  try {
    show(0);
    player.seek(100);
    current.takes?.change('x', 0.75, false);
    current.takes?.cancel('x');
    expect(player.moved.has('x')).toBe(false);
    player.seek(120);
    expect(current.takes?.change('x', 0.5, true)).toEqual([[{ at: 120, value: 0.5 }]]);

    current.takes?.change('x', 1, false);
    show(1);
    expect(player.moved.get('x')).toBe(0.5);
    player.seek(200);
    expect(current.takes?.change('x', 0.2, true)).toEqual([[{ at: 200, value: 0.2 }]]);
  } finally {
    act(() => root.unmount());
    node.remove();
  }
});

it('splits a held take across forward and backward seeks', () => {
  const levels = [{ name: 'x', value: 0, min: 0, max: 1 }];
  const score = { ...comp([]), levels };
  const player = new Player((listed) => compile(score, subjects, { listed }), subjects, {
    levels,
    listed: false,
  });
  const node = document.body.appendChild(document.createElement('div'));
  const root = createRoot(node);
  const current: { takes?: ReturnType<typeof useTakes> } = {};
  function Scene() {
    current.takes = useTakes(player, 0, levels, true);
    return null;
  }
  try {
    act(() => root.render(createElement(Scene)));
    player.seek(100);
    current.takes?.change('x', 0.5, false);
    player.seek(500);
    player.seek(50);
    expect(current.takes?.change('x', 1, true)).toEqual([
      [{ at: 100, value: 0.5 }],
      [{ at: 500, value: 0.5 }],
      [{ at: 50, value: 1 }],
    ]);
  } finally {
    act(() => root.unmount());
    node.remove();
  }
});

it('holds a take to the end of a lap and on from the start of the next', () => {
  const levels = [{ name: 'x', value: 0, min: 0, max: 1 }];
  const score = { ...comp([]), levels };
  const player = new Player((listed) => compile(score, subjects, { listed }), subjects, {
    levels,
    listed: false,
  });
  const node = document.body.appendChild(document.createElement('div'));
  const root = createRoot(node);
  const current: { takes?: ReturnType<typeof useTakes> } = {};
  function Scene() {
    current.takes = useTakes(player, 0, levels, true);
    return null;
  }
  try {
    act(() => root.render(createElement(Scene)));
    play(player, 450);
    const from = player.t;
    current.takes?.change('x', 0.5, false);
    play(player, 510);
    player.lap(500);
    expect(current.takes?.change('x', 1, true)).toEqual([
      [
        { at: from, value: 0.5 },
        { at: 500, value: 0.5 },
      ],
      [
        { at: 0, value: 0.5 },
        { at: player.t, value: 1 },
      ],
    ]);
    expect(player.t).toBeGreaterThan(0);
  } finally {
    act(() => root.unmount());
    node.remove();
  }
});
