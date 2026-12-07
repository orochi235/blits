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
  const choose = (name: string, text: () => Promise<string>) => {
    Object.defineProperty(input, 'files', { configurable: true, value: [{ name, text }] });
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
  act(() => state.current?.drafts.draft({ ...start, title: 'draft' }));
  const input = document.querySelector('input[type=file]');
  if (!input) throw new Error('missing file input');
  Object.defineProperty(input, 'files', {
    value: [{ name: 'opened.json', text: async () => toFile({ ...start, title: 'opened' }) }],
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
