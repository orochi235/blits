// @vitest-environment happy-dom
import { act, createElement, useLayoutEffect } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { useDark, useFocused, useReducedMotion } from './hooks';

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

let root: Root | null = null;
afterEach(() => {
  act(() => root?.unmount());
  root = null;
  document.body.innerHTML = '';
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

/** A `matchMedia` whose answers the test sets, telling each list that listens as they change. */
function media() {
  const on = new Map<string, boolean>();
  const heard = new Set<() => void>();
  vi.stubGlobal('matchMedia', (query: string) => ({
    get matches() {
      return on.get(query) ?? false;
    },
    addEventListener: (_: string, fn: () => void) => heard.add(fn),
    removeEventListener: (_: string, fn: () => void) => heard.delete(fn),
  }));
  return (query: string, value: boolean) =>
    act(() => {
      on.set(query, value);
      for (const fn of heard) fn();
    });
}

describe("an explainer's media preferences", () => {
  it('follow the system as it changes, not only as it stood at mount', () => {
    const set = media();
    const host = document.body.appendChild(document.createElement('div'));
    function Shows() {
      return createElement('output', null, `${useReducedMotion()} ${useDark()}`);
    }
    root = createRoot(host);
    act(() => root?.render(createElement(Shows)));
    expect(host.textContent).toBe('false false');
    set('(prefers-reduced-motion: reduce)', true);
    set('(prefers-color-scheme: dark)', true);
    expect(host.textContent).toBe('true true');
  });
});

it('reads the latest focus when it subscribes after the first render', () => {
  const focus = vi.spyOn(document, 'hasFocus').mockReturnValue(false);
  const host = document.body.appendChild(document.createElement('div'));
  function Shows() {
    const focused = useFocused();
    useLayoutEffect(() => {
      focus.mockReturnValue(true);
      window.dispatchEvent(new Event('focus'));
    }, []);
    return createElement('output', null, String(focused));
  }
  root = createRoot(host);
  act(() => root?.render(createElement(Shows)));
  expect(host.textContent).toBe('true');
});
