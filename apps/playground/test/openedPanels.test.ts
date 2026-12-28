// @vitest-environment happy-dom
import { App } from '@pg/app/App';
import { useComposition } from '@pg/app/useComposition';
import { VoiceColumn, type VoiceColumnProps } from '@pg/app/VoiceColumn';
import { compile } from '@pg/blits/compile';
import { Player } from '@pg/blits/player';
import { act, createElement, type ReactNode } from 'react';
import { createRoot } from 'react-dom/client';
import { expect, it, vi } from 'vitest';
import { comp, subjects, voice } from './helpers';

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

// Keep Lab's real persistence provider and bypass the split panes' browser geometry.
vi.mock('@weasel-js/labkit', async (original) => ({
  ...(await original<typeof import('@weasel-js/labkit')>()),
  Split: ({ children, sidebar }: { children: ReactNode; sidebar: ReactNode }) =>
    createElement('div', null, children, sidebar),
}));

it('drops the selected key on an open, and on undo and redo across one, and keeps it through an edit', () => {
  const made = (scale: number) =>
    comp([
      voice({
        id: 'a',
        patch: {
          kind: 'keys',
          period: 1000,
          stops: [
            { at: 0, delta: { scale: 1 } },
            { at: 1, delta: { scale } },
          ],
        },
      }),
    ]);
  const start = made(2);
  const placed = compile(start, subjects, { listed: false });
  const player = new Player(() => compile(start, subjects, { listed: false }), subjects, {
    levels: [],
    length: start.length,
    listed: false,
  });
  let at!: ReturnType<typeof useComposition>;
  function Workspace() {
    at = useComposition(start);
    return createElement(VoiceColumn, {
      comp: at.comp,
      opened: at.opened,
      onComp: at.set,
      onRequestFile: at.requestFile,
      voice: at.comp.voices[0],
      group: undefined,
      player,
      placed,
      live: true,
      shared: null,
      linkRef: { current: null },
    } as unknown as VoiceColumnProps);
  }
  const host = document.body.appendChild(document.createElement('div'));
  const root = createRoot(host);
  act(() => root.render(createElement(Workspace)));
  const key = () => host.querySelector<HTMLElement>('[aria-label="scale key at 1s"]');
  const select = () => act(() => key()?.click());
  const selected = () => key()?.getAttribute('aria-current');
  try {
    select();
    expect(selected()).toBe('true');
    act(() => at.open(made(3)));
    expect(selected()).toBeNull();

    select();
    act(() => at.set({ ...at.comp, length: 3000 }));
    act(() => at.history.undo());
    expect(selected()).toBe('true');
    act(() => at.history.undo());
    expect(at.comp).toEqual(start);
    expect(selected()).toBeNull();

    select();
    act(() => at.history.redo());
    expect(selected()).toBeNull();
  } finally {
    act(() => root.unmount());
    host.remove();
  }
});

it('forgets the mix values a toggle turned off when another composition opens', () => {
  const start = { ...comp([]), mix: { maxDt: 25 } };
  const placed = compile(start, subjects, { listed: false });
  let at!: ReturnType<typeof useComposition>;
  function Workspace() {
    at = useComposition(start);
    return createElement(VoiceColumn, {
      comp: at.comp,
      opened: at.opened,
      onComp: at.set,
      player: { built: placed },
      placed,
      shared: null,
      linkRef: { current: null },
    } as unknown as VoiceColumnProps);
  }
  (globalThis as { localStorage?: Storage }).localStorage?.clear();
  const host = document.body.appendChild(document.createElement('div'));
  const root = createRoot(host);
  act(() => root.render(createElement(Workspace)));
  const cap = () =>
    act(() => {
      const row = [...host.querySelectorAll('label')].find((x) =>
        x.textContent?.includes('cap dt'),
      );
      document.getElementById(row?.htmlFor ?? '')?.click();
    });
  try {
    cap();
    expect(at.comp.mix?.maxDt).toBeUndefined();
    cap();
    expect(at.comp.mix?.maxDt).toBe(25);
    cap();
    act(() => at.open({ ...comp([]), title: 'another' }));
    cap();
    expect(at.comp.mix?.maxDt).toBe(50);
  } finally {
    act(() => root.unmount());
    host.remove();
  }
});

it('remembers score track visibility across playground remounts', async () => {
  const focused = vi.spyOn(document, 'hasFocus').mockReturnValue(false);
  const host = document.body.appendChild(document.createElement('div'));
  const stored = new Map<string, string>();
  vi.stubGlobal('localStorage', {
    get length() {
      return stored.size;
    },
    key: (i: number) => [...stored.keys()][i] ?? null,
    getItem: (key: string) => stored.get(key) ?? null,
    setItem: (key: string, value: string) => stored.set(key, value),
    removeItem: (key: string) => stored.delete(key),
  });
  let root = createRoot(host);
  const toggle = () =>
    [...host.querySelectorAll('button')].find((button) =>
      /(Hide|Show) tracks/.test(button.textContent?.trim() ?? ''),
    );
  const shows = async (label: string) => {
    await vi.waitFor(async () => {
      await act(async () => {});
      expect(toggle()?.textContent).toContain(label);
    });
  };
  try {
    await act(async () => root.render(createElement(App)));
    await shows('Hide tracks');
    await act(async () => toggle()?.click());
    await shows('Show tracks');
    expect([...stored.keys()].some((key) => key.includes('blits-playground'))).toBe(true);
    act(() => root.unmount());
    root = createRoot(host);
    await act(async () => root.render(createElement(App)));
    await shows('Show tracks');
  } finally {
    act(() => root.unmount());
    host.remove();
    vi.unstubAllGlobals();
    focused.mockRestore();
  }
});
