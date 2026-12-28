import { useCallback, useSyncExternalStore } from 'react';

/** Settings a viewer chooses once for every explainer: kept across visits, shared by every one mounted. */
const kept = new Map<string, string | null>();
const listeners = new Set<() => void>();

let listening = false;

/** Keep invalidating the browser cache even when no explainer is mounted. */
function listenForStorage(): void {
  if (listening || typeof window === 'undefined') return;
  window.addEventListener('storage', (e) => {
    try {
      if (e.storageArea !== localStorage) return;
    } catch {
      return;
    }
    if (e.key === null) kept.clear();
    else kept.delete(e.key);
    for (const fn of listeners) fn();
  });
  listening = true;
}

/** The value kept at `key`, or null where none is. */
export function readPref(key: string): string | null {
  listenForStorage();
  if (!kept.has(key)) {
    try {
      kept.set(key, localStorage.getItem(key));
    } catch {
      kept.set(key, null);
    }
  }
  return kept.get(key) ?? null;
}

/** Keeps `value` at `key`, and tells every explainer showing it. */
export function writePref(key: string, value: string): void {
  listenForStorage();
  kept.set(key, value);
  try {
    localStorage.setItem(key, value);
  } catch {}
  for (const fn of listeners) fn();
}

/** Calls `fn` when any kept value changes, here or in another tab. Returns a function that stops. */
export function onPrefs(fn: () => void): () => void {
  listenForStorage();
  const refresh = () => fn();
  listeners.add(refresh);
  return () => {
    listeners.delete(refresh);
  };
}

/** The value at `key` as `parse` reads it, kept in step with every other explainer, and its setter. */
export function usePref<T>(
  key: string,
  parse: (kept: string | null) => T,
  write: (v: T) => string,
): [T, (v: T) => void] {
  const raw = useSyncExternalStore(
    onPrefs,
    () => readPref(key),
    () => null,
  );
  const set = useCallback((v: T) => writePref(key, write(v)), [key, write]);
  return [parse(raw), set];
}
