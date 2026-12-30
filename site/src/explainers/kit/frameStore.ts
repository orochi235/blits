import { useSyncExternalStore } from 'react';

/**
 * The frame an explainer shows, kept outside React so a playing explainer renders only what reads
 * it: the canvas paints from it directly, and the ledger, timeline and clock subscribe.
 */
export interface FrameStore<T> {
  get(): T | null;
  set(next: T | null): void;
  /** Sets the next value from the current one. */
  update(fn: (current: T | null) => T | null): void;
  subscribe(fn: () => void): () => void;
}

export function createFrameStore<T>(): FrameStore<T> {
  let value: T | null = null;
  const fns = new Set<() => void>();
  const set = (next: T | null) => {
    if (next === value) return;
    value = next;
    for (const fn of fns) fn();
  };
  return {
    get: () => value,
    set,
    update: (fn) => set(fn(value)),
    subscribe(fn) {
      const refresh = () => fn();
      fns.add(refresh);
      return () => fns.delete(refresh);
    },
  };
}

/** The store's value, re-rendering the caller each time it changes. */
export function useFrame<T>(store: FrameStore<T>): T | null {
  return useSyncExternalStore(store.subscribe, store.get, store.get);
}
