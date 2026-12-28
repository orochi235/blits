// @vitest-environment happy-dom
import { FileButtons } from '@pg/app/FileButtons';
import { useComposition } from '@pg/app/useComposition';
import { toFile } from '@pg/blits/file';
import { toHash } from '@pg/blits/load';
import { act, createElement, useState } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, describe, expect, it } from 'vitest';
import { comp } from './helpers';

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
let root: Root | undefined;
afterEach(() => {
  act(() => root?.unmount());
  root = undefined;
  document.body.innerHTML = '';
  globalThis.localStorage?.clear();
  location.hash = '';
});

/** Chooses a file called `name` in the picker, whose contents `read` gives. */
function choose(name: string, read: () => Promise<string | Uint8Array>) {
  const input = document.querySelector('input[type=file]') as HTMLInputElement;
  const arrayBuffer = async () => {
    const raw = await read();
    return (typeof raw === 'string' ? new TextEncoder().encode(raw) : raw).slice().buffer;
  };
  Object.defineProperty(input, 'files', { configurable: true, value: [{ name, arrayBuffer }] });
  act(() => input.dispatchEvent(new Event('change', { bubbles: true })));
}

const start = comp([]);
const titled = (title: string) => ({ ...start, title });

let leaveTab: () => void = () => {};

/** The buttons over a composition being edited, as the app holds them: on a tab that can be left. */
function workspace() {
  const state: { current?: ReturnType<typeof useComposition> } = {};
  function Workspace() {
    const w = useComposition(start);
    const [shown, setShown] = useState(true);
    leaveTab = () => act(() => setShown(false));
    state.current = w;
    return shown && createElement(FileButtons, { comp: w.comp, onRequest: w.requestFile });
  }
  root = createRoot(document.body.appendChild(document.createElement('div')));
  act(() => root?.render(createElement(Workspace)));
  return () => state.current as ReturnType<typeof useComposition>;
}

/** Chooses a file that is still being read, and returns what ends the read. */
function chooseSlow() {
  let done: (text: string) => void = () => {};
  let fail: (e: Error) => void = () => {};
  const slow = new Promise<string>((resolve, reject) => {
    done = resolve;
    fail = reject;
  });
  choose('slow.json', () => slow);
  return {
    read: () => act(async () => done(toFile(titled('slow')))),
    fail: () => act(async () => fail(new Error('offline'))),
  };
}

const follow = (hash: string) =>
  act(async () => {
    const changed = new Promise((done) =>
      window.addEventListener('hashchange', done, { once: true }),
    );
    location.hash = hash;
    await changed;
  });

const later: [string, (w: () => ReturnType<typeof useComposition>) => void | Promise<void>][] = [
  ['a preset', (w) => act(() => w().open(titled('recent')))],
  ['a link', () => follow(toHash(titled('recent')))],
  ['another file', () => choose('recent.json', async () => toFile(titled('recent')))],
];

it.each(later)('keeps %s opened while an older file is still being read', async (_, open) => {
  const now = workspace();
  const slow = chooseSlow();
  await open(now);
  await act(async () => {});
  await slow.read();
  expect(now().comp.title).toBe('recent');
});

it.each(later)('says nothing of a file that fails to read after %s is opened', async (_, open) => {
  const now = workspace();
  const slow = chooseSlow();
  await open(now);
  await slow.fail();
  expect(now().refused).toBeNull();
  expect(now().comp.title).toBe('recent');
});

const refusals: [string, () => void | Promise<void>, RegExp][] = [
  ['file', () => choose('bad.json', async () => '{}'), /^bad\.json holds no composition/],
  ['link', () => follow('c=bad'), /^The shared link holds no composition/],
];
const superseded = refusals.flatMap(([of, refuse, why]) =>
  later.map(([what, open]) => [of, what, refuse, why, open] as const),
);

it.each(superseded)('drops a refused %s once %s is opened, and not at an edit', async (...row) => {
  const [, , refuse, why, open] = row;
  const now = workspace();
  await refuse();
  await act(async () => {});
  expect(now().refused).toMatch(why);
  act(() => now().set(titled('edited')));
  expect(now().refused).toMatch(why);
  await open(now);
  await act(async () => {});
  expect(now().comp.title).toBe('recent');
  expect(now().refused).toBeNull();
});

describe('a link the address holds before the page hears of it', () => {
  /** Changes the address and runs `then` before `hashchange`, whose handler runs after. */
  const ahead = (hash: string, then: () => Promise<void> | void) => {
    let told = false;
    window.addEventListener('hashchange', () => (told = true), { once: true });
    return act(async () => {
      const changed = new Promise((done) =>
        window.addEventListener('hashchange', done, { once: true }),
      );
      location.hash = hash;
      await then();
      expect(told).toBe(false);
      await changed;
    });
  };

  it('opens in place of a file whose read ends then, leaving it out of undo', async () => {
    const now = workspace();
    act(() => now().set(titled('edited')));
    const request = now().requestFile();
    await ahead(toHash(titled('recent')), () => request.open(titled('slow')));
    expect(now().comp.title).toBe('recent');
    act(() => now().history.undo());
    expect(now().comp.title).toBe('edited');
  });

  it.each(['open', 'refuse'] as const)(
    'is refused in place of a file asked for before it that %ss then',
    async (how) => {
      const now = workspace();
      const request = now().requestFile();
      await ahead('c=bad', () =>
        how === 'open' ? request.open(titled('slow')) : request.refuse('unread'),
      );
      expect(now().comp.title).toBe(start.title);
      expect(now().refused).toMatch(/^The shared link/);
    },
  );

  it.each<[string, (w: ReturnType<typeof useComposition>) => void]>([
    ['preset', (w) => w.open(titled('later'))],
    ['file', (w) => w.requestFile().open(titled('later'))],
  ])('gives way to a %s asked for after it', async (_, open) => {
    const now = workspace();
    await ahead(toHash(titled('recent')), () => open(now()));
    expect(now().comp.title).toBe('later');
    act(() => now().history.undo());
    expect(now().comp.title).toBe('recent');
  });
});

it('opens a file while a refused link is still in the address', async () => {
  const now = workspace();
  await follow('c=bad');
  const slow = chooseSlow();
  await slow.read();
  expect(now().comp.title).toBe('slow');
  expect(now().refused).toBeNull();
});

it('keeps a refused link on screen when an older file read ends after it', async () => {
  const now = workspace();
  const slow = chooseSlow();
  await follow('c=bad');
  await slow.read();
  expect(now().comp.title).toBe(start.title);
  expect(now().refused).toMatch(/^The shared link/);
});

it('drops a refused link once the address holds none, but not a refused file', async () => {
  const now = workspace();
  await follow('c=bad');
  await follow('');
  expect(now().refused).toBeNull();
  choose('bad.json', async () => '{}');
  await act(async () => {});
  await follow('x=1');
  expect(now().refused).toMatch(/^bad\.json/);
});

it('reports a file that fails to read after its tab was left', async () => {
  const now = workspace();
  const slow = chooseSlow();
  leaveTab();
  await slow.fail();
  expect(now().refused).toBe('could not read slow.json');
});

it('opens a file over an edit made while it was being read, which undo brings back', async () => {
  const now = workspace();
  const slow = chooseSlow();
  act(() => now().set(titled('edited')));
  await slow.read();
  expect(now().comp.title).toBe('slow');
  act(() => now().history.undo());
  expect(now().comp.title).toBe('edited');
});

it('reports invalid UTF-8 instead of opening text with replacement characters', async () => {
  const now = workspace();
  const text = toFile(titled('Café'));
  choose('legacy.json', async () => Uint8Array.from(text, (char) => char.charCodeAt(0)));
  await act(async () => {});
  expect(now().refused).toBe('could not read legacy.json');
  expect(now().comp.title).toBe(start.title);

  choose('utf8.json', async () => text);
  await act(async () => {});
  expect(now().comp.title).toBe('Café');
});

it('undoes a file open back to the visible draft', async () => {
  const now = workspace();
  act(() => now().drafts.draft(now().set)(titled('draft')));
  choose('opened.json', async () => toFile(titled('opened')));
  await act(async () => {});
  expect(now().comp.title).toBe('opened');
  act(() => now().history.undo());
  expect(now().comp.title).toBe('draft');
  act(() => now().history.undo());
  expect(now().comp.title).toBe(start.title);
});
