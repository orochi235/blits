import { useCallback, useSyncExternalStore } from 'react';

/** Settings a viewer chooses once for every explainer: kept across visits, shared by every one mounted. */
const kept = new Map<string, string | null>();
const memoryOnly = new Map<string, string | null | undefined>();
const listeners = new Set<() => void>();

let listening = false;

function storedPref(key: string): string | null | undefined {
  try {
    return localStorage.getItem(key);
  } catch {
    return undefined;
  }
}

function invalidate(key: string): void {
  if (memoryOnly.has(key)) {
    const stored = storedPref(key);
    if (stored === undefined || stored === memoryOnly.get(key)) return;
    memoryOnly.delete(key);
  }
  kept.delete(key);
}

/** Keep invalidating the browser cache even when no explainer is mounted. */
function listenForStorage(): void {
  if (listening || typeof window === 'undefined') return;
  window.addEventListener('storage', (e) => {
    try {
      if (e.storageArea !== localStorage) return;
    } catch {
      return;
    }
    if (e.key === null) {
      for (const key of kept.keys()) invalidate(key);
    } else invalidate(e.key);
    for (const fn of listeners) fn();
  });
  listening = true;
}

/** The value kept at `key`, or null where none is. */
export function readPref(key: string): string | null {
  listenForStorage();
  if (!kept.has(key)) {
    kept.set(key, storedPref(key) ?? null);
  }
  return kept.get(key) ?? null;
}

/** Keeps `value` at `key`, and tells every explainer showing it. */
export function writePref(key: string, value: string): void {
  listenForStorage();
  kept.set(key, value);
  try {
    localStorage.setItem(key, value);
    memoryOnly.delete(key);
  } catch {
    memoryOnly.set(key, storedPref(key));
  }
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
