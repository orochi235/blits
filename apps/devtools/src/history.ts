/** Reads the fallback applied when this document loaded, including after a restore from cache. */
export function appliedHistory(key: string): number | null {
  const value = (globalThis as unknown as Record<symbol, unknown>)[Symbol.for(key)];
  return typeof value === 'number' && Number.isFinite(value) && value > 0 ? value : null;
}

/** A reload asked for with a new mark, which the page keeps under `RELOAD_KEY`. */
interface Reload {
  /** Why the reload did not go ahead; never settles for one that does, since the page goes with it. */
  canceled: Promise<string>;
  /** Puts the old mark back and settles `canceled`; does nothing once the reload is over. */
  cancel(why: string): void;
}

/** Why a reload the browser dropped did not happen. */
export const CANCELED = 'the reload was canceled';

/**
 * Writes the mark and reloads. The page puts the old mark back if that reload does not go ahead,
 * and `reloadCanceled` then says why. Answers why it could not start, having changed nothing.
 * Runs in the page from its source alone, so it reads nothing from this module.
 */
export function reloadHistory([key, value, slot, canceled]: [
  string,
  number | null,
  string,
  string,
]): true | string {
  const reloads = globalThis as unknown as Record<symbol, Reload | undefined>;
  const at = Symbol.for(slot);
  try {
    // One still waiting puts its mark back before this one reads it.
    reloads[at]?.cancel(canceled);
    const storage = sessionStorage;
    const put = (mark: string | null) =>
      mark === null ? storage.removeItem(key) : storage.setItem(key, mark);
    const was = storage.getItem(key);
    put(value === null ? null : String(value));
    const heard = new AbortController();
    const on = { signal: heard.signal };
    let answer: (why: string) => void = () => {};
    const reload: Reload = {
      canceled: new Promise((resolve) => {
        answer = resolve;
      }),
      cancel(why) {
        if (heard.signal.aborted) return;
        heard.abort();
        try {
          put(was);
        } catch (error) {
          why = `${why}, and the old setting could not be put back: ${error}`;
        }
        answer(why);
      },
    };
    let mine = true;
    // A change of address within the page, as `pushState` makes, aborts the signal but not the reload.
    let moved = false;
    navigation.addEventListener(
      'navigate',
      (ev) => {
        if (!mine) {
          if (ev.destination.sameDocument) moved = true;
          return;
        }
        mine = false;
        // The navigation that aborted it is told of after the abort, so wait to see which kind it is.
        ev.signal.addEventListener('abort', () =>
          setTimeout(() => {
            if (!moved) reload.cancel(canceled);
          }, 0),
        );
      },
      on,
    );
    navigation.addEventListener(
      'navigatesuccess',
      () => {
        if (!moved) reload.cancel('the page handled the reload itself');
      },
      on,
    );
    // Another navigation can replace the page with no abort first. None is named for one that left the origin.
    addEventListener(
      'pageswap',
      (ev) => {
        if (ev.activation?.navigationType !== 'reload') reload.cancel(canceled);
      },
      on,
    );
    reloads[at] = reload;
    try {
      location.reload();
    } catch (error) {
      reload.cancel(canceled);
      throw error;
    }
    return true;
  } catch (error) {
    return error instanceof Error ? error.message : String(error);
  }
}

/** Waits in the page for its reload to be canceled, and says why. The reload going ahead ends the wait. */
export function reloadCanceled(slot: string): Promise<string> | undefined {
  return (globalThis as unknown as Record<symbol, Reload | undefined>)[Symbol.for(slot)]?.canceled;
}

/** Tells the page its reload ended and left it in place. */
export function cancelReload([slot, why]: [string, string]): void {
  (globalThis as unknown as Record<symbol, Reload | undefined>)[Symbol.for(slot)]?.cancel(why);
}
