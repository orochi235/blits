// @vitest-environment happy-dom
import { FileButtons } from '@pg/app/FileButtons';
import { useComposition } from '@pg/app/useComposition';
import { toFile } from '@pg/blits/file';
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

function buttons() {
  const onOpen = vi.fn();
  root = createRoot(document.body.appendChild(document.createElement('div')));
  act(() => root?.render(createElement(FileButtons, { comp: comp([]), onOpen })));
  const input = document.querySelector('input[type=file]') as HTMLInputElement;
  const choose = (name: string, read: () => Promise<string | Uint8Array>) => {
    const arrayBuffer = async () => {
      const raw = await read();
      return (typeof raw === 'string' ? new TextEncoder().encode(raw) : raw).slice().buffer;
    };
    Object.defineProperty(input, 'files', { configurable: true, value: [{ name, arrayBuffer }] });
    act(() => input.dispatchEvent(new Event('change', { bubbles: true })));
  };
  return { choose, onOpen };
}

it('ignores an older file read after opening a newer file', async () => {
  const { choose, onOpen } = buttons();
  let complete: (text: string) => void = () => {};
  const slow = new Promise<string>((resolve) => {
    complete = resolve;
  });
  choose('slow.json', () => slow);
  choose('recent.json', async () => toFile({ ...comp([]), title: 'recent' }));
  await act(async () => {});
  await act(async () => complete(toFile({ ...comp([]), title: 'slow' })));
  expect(onOpen).toHaveBeenCalledTimes(1);
  expect(onOpen).toHaveBeenCalledWith(expect.objectContaining({ title: 'recent' }));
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
  const start = comp([]);
  const state: { current?: ReturnType<typeof useComposition> } = {};
  function Workspace() {
    const workspace = useComposition(start);
    state.current = workspace;
    return createElement(FileButtons, { comp: workspace.comp, onOpen: workspace.open });
  }
  root = createRoot(document.body.appendChild(document.createElement('div')));
  act(() => root?.render(createElement(Workspace)));
  act(() => {
    const { drafts, set } = state.current as ReturnType<typeof useComposition>;
    drafts.draft(set)({ ...start, title: 'draft' });
  });
  const input = document.querySelector('input[type=file]');
  if (!input) throw new Error('missing file input');
  Object.defineProperty(input, 'files', {
    value: [
      {
        name: 'opened.json',
        arrayBuffer: async () =>
          new TextEncoder().encode(toFile({ ...start, title: 'opened' })).buffer,
      },
    ],
  });
  await act(async () => {
    input.dispatchEvent(new Event('change', { bubbles: true }));
  });
  expect(state.current?.comp.title).toBe('opened');
  act(() => state.current?.history.undo());
  expect(state.current?.comp.title).toBe('draft');
  act(() => state.current?.history.undo());
  expect(state.current?.comp.title).toBe(start.title);
});
