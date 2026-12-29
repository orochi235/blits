// @vitest-environment happy-dom
import { act, createElement, useLayoutEffect } from 'react';
import { createRoot } from 'react-dom/client';
import { afterEach, describe, expect, it, vi } from 'vitest';
import type { Event, Sample, Source } from '../src/protocol.js';
import * as arms from '../src/ui/arm.js';
import { Panel } from '../src/ui/Panel.js';
import { initial, reduce } from '../src/ui/state.js';

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

afterEach(() => {
  document.body.innerHTML = '';
});

/** A source that answers a subscribe with `snapshot`, and can send more later. */
function source(snapshot: Event[]) {
  const fns = new Set<(e: Event) => void>();
  const s: Source = {
    subscribe(fn) {
      fns.add(fn);
      for (const e of snapshot) fn(e);
      return () => fns.delete(fn);
    },
    send: () => {},
  };
  const emit = (e: Event) => {
    for (const fn of [...fns]) fn(e);
  };
  return { source: s, emit };
}

const frame = () => new Promise((r) => requestAnimationFrame(() => r(undefined)));
const sample = (now: number, x: number): Sample => ({
  now,
  values: { x },
  weights: {},
  read: false,
});
const picked = (subject: number): Event[] => [
  { kind: 'mixes', mixes: [{ id: 1, name: 'show', release: '', channels: [], history: null }] },
  { kind: 'picked', mix: 1, subject },
];
const plotted = (host: Element) =>
  [...host.querySelectorAll('.bp-plot-label')].map((l) => l.textContent);

describe("the panel's samples", () => {
  it('are forgotten when the panel is given another source', async () => {
    const a = source(picked(5));
    const b = source(picked(5));
    const host = document.createElement('div');
    document.body.append(host);
    const root = createRoot(host);
    await act(async () => root.render(createElement(Panel, { docked: true, source: a.source })));
    await act(async () => {
      a.emit({ kind: 'samples', samples: [sample(0, 1), sample(100, 2)], reset: true });
      await frame();
    });
    expect(plotted(host)).toContain('x');
    await act(async () => {
      root.render(createElement(Panel, { docked: true, source: b.source }));
      await frame();
    });
    expect(plotted(host)).not.toContain('x');
    await act(async () => root.unmount());
  });

  it("are cleared as soon as another subject is picked, before the next frame's", async () => {
    const a = source(picked(5));
    const host = document.createElement('div');
    document.body.append(host);
    const root = createRoot(host);
    await act(async () => root.render(createElement(Panel, { docked: true, source: a.source })));
    await act(async () => {
      a.emit({ kind: 'samples', samples: [sample(0, 1), sample(100, 2)], reset: true });
      await frame();
    });
    expect(plotted(host)).toContain('x');
    await act(async () => {
      a.emit({ kind: 'picked', mix: 1, subject: 6 });
    });
    expect(plotted(host)).not.toContain('x');
    await act(async () => root.unmount());
  });
});

it('filters subject labels by Unicode case folding, and keeps dotless i apart', async () => {
  const a = source([
    ...picked(5),
    {
      kind: 'subjects',
      subjects: [
        { id: 5, label: 'ΚΟΣΜΟΣ' },
        { id: 6, label: 'Cafe\u0301' },
        { id: 7, label: 'kir' },
        { id: 8, label: 'kır' },
        { id: 9, label: 'Straße' },
        { id: 10, label: 'İzmir' },
        { id: 11, label: 'İ\u0301ber' },
        { id: 12, label: 'İ\u0323zar' },
      ],
    },
  ]);
  const host = document.body.appendChild(document.createElement('div'));
  const root = createRoot(host);
  await act(async () => root.render(createElement(Panel, { docked: true, source: a.source })));
  try {
    const input = host.querySelector('.bp-search') as HTMLInputElement;
    const search = (query: string) =>
      act(async () => {
        Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')?.set?.call(
          input,
          query,
        );
        input.dispatchEvent(new Event('input', { bubbles: true }));
      });
    const labels = () => Array.from(host.querySelectorAll('.bp-item'), (el) => el.textContent);
    await search('Σ');
    expect(labels()).toEqual(['ΚΟΣΜΟΣ']);
    await search('Café');
    expect(labels()).toEqual(['Cafe\u0301']);
    await search('κοσμος');
    expect(labels()).toEqual(['ΚΟΣΜΟΣ']);
    await search('KIR');
    expect(labels()).toEqual(['kir']);
    await search('kır');
    expect(labels()).toEqual(['kır']);
    await search('STRASSE');
    expect(labels()).toEqual(['Straße']);
    await search('izmir');
    expect(labels()).toEqual(['İzmir']);
    await search('\u00edber');
    expect(labels()).toEqual(['İ\u0301ber']);
    await search('\u1ecbzar');
    expect(labels()).toEqual(['İ\u0323zar']);
  } finally {
    await act(async () => root.unmount());
  }
});

it('clears stale weights on subject switches and plans on mix switches', () => {
  const voice = {
    id: 1,
    name: 'leading voice',
    track: null,
    tags: [],
    state: 'running',
    weight: 0.8,
    bounded: false,
  };
  const mark = { at: 1000, mark: 'start', voice: 1, name: null, tags: [], track: null };
  const state = { ...initial, mix: 1, subject: 1, voices: [voice], marks: [mark] };
  const nextSubject = reduce(state, { kind: 'picked', mix: 1, subject: 2 });
  expect(nextSubject.voices).toEqual([{ ...voice, weight: Number.NaN }]);
  expect(nextSubject.marks).toEqual([mark]);
  const nextMix = reduce(state, { kind: 'picked', mix: 2, subject: null });
  expect(nextMix.voices).toEqual([]);
  expect(nextMix.marks).toEqual([]);
});

it('leaves nothing listening to a source whose subscribe throws', async () => {
  const source: Source = {
    subscribe: () => {
      throw new Error('the wire is down');
    },
    send: () => {},
  };
  const heard: arms.Arm[] = [];
  const { follow } = arms;
  const spy = vi.spyOn(arms, 'follow').mockImplementation((s, fn) =>
    follow(s, (arm) => {
      heard.push(arm);
      // The panel is gone after the first, and React has no root left to draw it in.
      if (heard.length === 1) fn(arm);
    }),
  );
  const root = createRoot(document.body.appendChild(document.createElement('div')));
  try {
    await expect(
      (async () => act(async () => root.render(createElement(Panel, { docked: true, source }))))(),
    ).rejects.toThrow('the wire is down');
    expect(heard).toHaveLength(1);
    arms.ask(source, 'another panel', true);
    expect(heard).toHaveLength(1);
  } finally {
    spy.mockRestore();
    await act(async () => root.unmount());
  }
});

it('disables the old step control during the commit that changes the source', async () => {
  const old = source(picked(5));
  const next = source(picked(5));
  const send = vi.spyOn(next.source, 'send');
  const host = document.body.appendChild(document.createElement('div'));
  const root = createRoot(host);
  const step = () => host.querySelector<HTMLButtonElement>('button[title^="step one"]');
  function Host({ current }: { current: Source }) {
    useLayoutEffect(() => {
      if (current === next.source) step()?.click();
    }, [current]);
    return createElement(Panel, { source: current, docked: true });
  }
  try {
    await act(async () => root.render(createElement(Host, { current: old.source })));
    await act(async () => {
      old.emit({ kind: 'hold', hold: { state: 'held', now: 20, reach: 0, rate: 1, grid: 40 } });
      await frame();
    });
    expect(step()?.disabled).toBe(false);
    await act(async () => root.render(createElement(Host, { current: next.source })));
    expect(send).not.toHaveBeenCalled();
  } finally {
    await act(async () => root.unmount());
  }
});
