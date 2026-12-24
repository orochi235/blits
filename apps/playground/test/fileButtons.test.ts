// @vitest-environment happy-dom
import { FileButtons } from '@pg/app/FileButtons';
import { useComposition } from '@pg/app/useComposition';
import { toFile } from '@pg/blits/file';
import { toHash } from '@pg/blits/load';
import { act, createElement } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, expect, it, vi } from 'vitest';
import { comp } from './helpers';

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
let root: Root | undefined;
afterEach(() => {
  act(() => root?.unmount());
  root = undefined;
  document.body.innerHTML = '';
  globalThis.localStorage?.clear();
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

function buttons() {
  const onOpen = vi.fn();
  root = createRoot(document.body.appendChild(document.createElement('div')));
  const props = { comp: comp([]), onOpen, onRequest: () => () => true };
  act(() => root?.render(createElement(FileButtons, props)));
  return { choose, onOpen };
}

const start = comp([]);
const titled = (title: string) => ({ ...start, title });

/** The buttons over a composition being edited, as the app holds them. */
function workspace() {
  const state: { current?: ReturnType<typeof useComposition> } = {};
  function Workspace() {
    const w = useComposition(start);
    state.current = w;
    return createElement(FileButtons, { comp: w.comp, onOpen: w.open, onRequest: w.requestOpen });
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

const later: [string, (w: () => ReturnType<typeof useComposition>) => void][] = [
  ['a preset', (w) => act(() => w().open(titled('recent')))],
  [
    'a link',
    () => {
      location.hash = toHash(titled('recent'));
      act(() => window.dispatchEvent(new Event('hashchange')));
    },
  ],
  ['another file', () => choose('recent.json', async () => toFile(titled('recent')))],
];

it.each(later)('keeps %s opened while an older file is still being read', async (_, open) => {
  const now = workspace();
  const slow = chooseSlow();
  open(now);
  await act(async () => {});
  await slow.read();
  expect(now().comp.title).toBe('recent');
});

it.each(later)('says nothing of a file that fails to read after %s is opened', async (_, open) => {
  const now = workspace();
  const slow = chooseSlow();
  open(now);
  await slow.fail();
  expect(document.querySelector('[role=status]')).toBeNull();
  expect(now().comp.title).toBe('recent');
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

it('reports a file that could not be read', async () => {
  const { choose, onOpen } = buttons();
  await act(async () => {
    choose('unavailable.json', async () => {
      throw new Error('offline');
    });
  });
  expect(document.querySelector('[role=status]')?.textContent).toBe(
    'could not read unavailable.json',
  );
  expect(onOpen).not.toHaveBeenCalled();
});

it('reports invalid UTF-8 instead of opening text with replacement characters', async () => {
  const { choose, onOpen } = buttons();
  const text = toFile({ ...comp([]), title: 'Café' });
  choose('legacy.json', async () => Uint8Array.from(text, (char) => char.charCodeAt(0)));
  await act(async () => {});
  expect(document.querySelector('[role=status]')?.textContent).toBe('could not read legacy.json');
  expect(onOpen).not.toHaveBeenCalled();

  choose('utf8.json', async () => text);
  await act(async () => {});
  expect(onOpen).toHaveBeenCalledWith(expect.objectContaining({ title: 'Café' }));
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
