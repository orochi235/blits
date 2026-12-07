import { useCallback, useSyncExternalStore } from 'react';

/** Settings a viewer chooses once for every explainer: kept across visits, shared by every one mounted. */
const kept = new Map<string, string | null>();
const listeners = new Set<() => void>();

/** The value kept at `key`, or null where none is. */
export function readPref(key: string): string | null {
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
  kept.set(key, value);
  try {
    localStorage.setItem(key, value);
  } catch {}
  for (const fn of listeners) fn();
}

/** Calls `fn` when any kept value changes, here or in another tab. Returns a function that stops. */
export function onPrefs(fn: () => void): () => void {
  const fromTab = (e: StorageEvent) => {
    if (e.key === null) kept.clear();
    else kept.delete(e.key);
    fn();
  };
  listeners.add(fn);
  if (typeof window !== 'undefined') window.addEventListener('storage', fromTab);
  return () => {
    listeners.delete(fn);
    if (typeof window !== 'undefined') window.removeEventListener('storage', fromTab);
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
