// @vitest-environment happy-dom
import { act, createElement } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { onPrefs, readPref, usePref, writePref } from './prefs';

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

// Node's own `localStorage` is undefined without a file to keep it in, and hides the DOM's.
const stored = new Map<string, string>();
beforeEach(() =>
  vi.stubGlobal('localStorage', {
    getItem: (k: string) => stored.get(k) ?? null,
    setItem: (k: string, v: string) => stored.set(k, v),
  }),
);

let root: Root | null = null;
afterEach(() => {
  act(() => root?.unmount());
  root = null;
  document.body.innerHTML = '';
  stored.clear();
  vi.unstubAllGlobals();
});

const KEY = 'prefs-test-repeat';
const parse = (kept: string | null) => kept ?? 'boomerang';
const setters: ((v: string) => void)[] = [];

function Shows({ prefKey = KEY }: { prefKey?: string }) {
  const [repeat, set] = usePref(prefKey, parse, String);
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

it('refreshes a preference changed between mounts', () => {
  const key = 'remounted';
  stored.set(key, 'old');
  const host = document.body.appendChild(document.createElement('div'));
  root = createRoot(host);
  act(() => root?.render(createElement(Shows, { prefKey: key })));
  expect(host.textContent).toBe('old');
  act(() => root?.unmount());

  stored.set(key, 'new');
  window.dispatchEvent(new StorageEvent('storage', { key, storageArea: localStorage }));
  root = createRoot(host);
  act(() => root?.render(createElement(Shows, { prefKey: key })));
  expect(host.textContent).toBe('new');
});

it('preserves an in-memory choice when session storage is cleared', () => {
  const key = 'memory-only';
  stored.set(key, 'old');
  vi.spyOn(localStorage, 'setItem').mockImplementationOnce(() => {
    throw new Error('storage full');
  });
  const close = onPrefs(() => {});
  try {
    writePref(key, 'new');
    window.dispatchEvent(new StorageEvent('storage', { storageArea: window.sessionStorage }));
    expect(readPref(key)).toBe('new');
  } finally {
    close();
  }
});

it.each(['repeat', null])('orders a failed write against storage events for %s', (eventKey) => {
  const key = eventKey ?? 'clear';
  stored.set(key, 'other tab first');
  vi.spyOn(localStorage, 'setItem').mockImplementationOnce(() => {
    throw new Error('storage full');
  });
  writePref(key, 'this tab');
  const deliver = () =>
    window.dispatchEvent(new StorageEvent('storage', { key: eventKey, storageArea: localStorage }));
  deliver();
  expect(readPref(key)).toBe('this tab');
  stored.delete(key);
  deliver();
  expect(readPref(key)).toBeNull();
});

it('gives each preference registration its own lifetime', () => {
  const refresh = vi.fn();
  const closeFirst = onPrefs(refresh);
  const closeSecond = onPrefs(refresh);
  try {
    closeFirst();
    writePref('two registrations', 'new');
    expect(refresh).toHaveBeenCalledTimes(1);
  } finally {
    closeSecond();
  }
});
