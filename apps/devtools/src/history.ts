/** Reads the fallback applied when this document loaded, including after a restore from cache. */
export function appliedHistory(key: string): number | null {
  const value = (globalThis as unknown as Record<symbol, unknown>)[Symbol.for(key)];
  return typeof value === 'number' && Number.isFinite(value) && value > 0 ? value : null;
}

/** Changes the mark only if the document actually leaves after the reload request. */
export function reloadHistory([key, value, wait]: [string, number | null, number]): true | string {
  let cleanup: (() => void) | undefined;
  try {
    const storage = sessionStorage;
    storage.getItem(key);
    const remove = globalThis.removeEventListener.bind(globalThis);
    const save = () => {
      cleanup?.();
      try {
        if (value === null) storage.removeItem(key);
        else storage.setItem(key, String(value));
      } catch {}
    };
    const expires = setTimeout(() => cleanup?.(), wait);
    cleanup = () => {
      clearTimeout(expires);
      remove('pagehide', save);
    };
    addEventListener('pagehide', save, { once: true });
    location.reload();
    return true;
  } catch (error) {
    cleanup?.();
    return error instanceof Error ? error.message : String(error);
  }
}
