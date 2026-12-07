// @vitest-environment happy-dom
import { kit, patch, sum } from '@msb235/blits';
import { act, createElement, StrictMode } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, describe, expect, it } from 'vitest';
import { usePlayers } from './players';
import type { Scene } from './scene';

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

let root: Root | null = null;
afterEach(() => {
  act(() => root?.unmount());
  root = null;
  document.body.innerHTML = '';
});

type Pose = { x: number };

describe("an explainer's players", () => {
  it('leave nothing attached that they do not close, under StrictMode too', () => {
    let attached = 0;
    const scene: Scene<string, Pose, object> = {
      kit: kit<Pose>({ x: sum() }),
      subjects: () => ['s'],
      voices: () => [
        {
          name: 'rise',
          color: 'v1',
          spec: { patch: patch(500, (p) => ({ x: p }), { writes: ['x'] }) },
        },
      ],
      attach: () => {
        attached++;
        return { close: () => attached-- };
      },
    };
    const config = {};
    const twin = () => scene;
    function Runs() {
      usePlayers(scene, config, 1000, { main: 'players-test', twin: 'players-test: twin' }, twin);
      return null;
    }
    const host = document.body.appendChild(document.createElement('div'));
    root = createRoot(host);
    act(() => root?.render(createElement(StrictMode, null, createElement(Runs))));
    // The main player and the twin's, each attached once.
    expect(attached).toBe(2);
    act(() => root?.unmount());
    root = null;
    expect(attached).toBe(0);
  });
});
