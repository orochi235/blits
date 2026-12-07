// @vitest-environment happy-dom
import { act, createElement } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, describe, expect, it } from 'vitest';
import { usePref } from './prefs';

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

let root: Root | null = null;
afterEach(() => {
  act(() => root?.unmount());
  root = null;
  document.body.innerHTML = '';
  localStorage.clear();
});

const KEY = 'prefs-test-repeat';
const parse = (kept: string | null) => kept ?? 'boomerang';
const setters: ((v: string) => void)[] = [];

function Shows() {
  const [repeat, set] = usePref(KEY, parse, String);
  setters.push(set);
  return createElement('output', null, repeat);
}

describe("a viewer's explainer settings", () => {
  it('reach every explainer mounted when one changes them, and are kept', () => {
    const host = document.body.appendChild(document.createElement('div'));
    root = createRoot(host);
    act(() =>
      root?.render([createElement(Shows, { key: 'a' }), createElement(Shows, { key: 'b' })]),
    );
    act(() => setters[0]?.('loop'));
    expect([...host.querySelectorAll('output')].map((o) => o.textContent)).toEqual([
      'loop',
      'loop',
    ]);
    expect(localStorage.getItem(KEY)).toBe('loop');
  });
});
