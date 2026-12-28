import { decode, encode, type Wire } from '@msb235/blits-panel';
import { type Control, HISTORY_MS } from './names.js';

/** Where the panel page stands with its tab, as the worker last said. */
export type Status =
  | { state: 'waiting' }
  | {
      state: 'attached';
      attachment: number;
      history: number | null;
      /** Whether a history change was asked for and has not attached or been refused yet. */
      changing: boolean;
      refused: string | null;
    }
  | { state: 'unreachable'; why: string }
  | { state: 'detached' };

export interface StatusStore {
  subscribe(fn: () => void): () => void;
  get(): Status;
  /** Asks to turn history on or off, once: until the page answers, another ask does nothing. */
  toggle(): void;
}

/**
 * Keeps the worker's latest word on the tab from the moment it is made, so a status that arrives
 * before anyone reads it is kept. `attached` runs on each attach.
 */
export function createStatus(wire: Wire, attached: () => void): StatusStore {
  let attachment = 0;
  let status: Status = { state: 'waiting' };
  const fns = new Set<() => void>();
  const set = (next: Status) => {
    status = next;
    for (const fn of [...fns]) fn();
  };
  wire.listen((text) => {
    const m = decode<Partial<Control>>(text);
    if (m.ctl === 'attached') {
      set({
        state: 'attached',
        attachment: ++attachment,
        history: m.history ?? null,
        changing: false,
        refused: null,
      });
      attached();
    } else if (m.ctl === 'waiting') set({ state: 'waiting' });
    else if (m.ctl === 'unreachable')
      set({ state: 'unreachable', why: m.why ?? 'the page could not be reached' });
    else if (m.ctl === 'detached') set({ state: 'detached' });
    else if (m.ctl === 'refused' && status.state === 'attached')
      set({ ...status, changing: false, refused: m.why ?? 'the page refused it' });
  });
  return {
    subscribe(fn) {
      fns.add(fn);
      return () => fns.delete(fn);
    },
    get: () => status,
    toggle() {
      if (status.state !== 'attached' || status.changing) return;
      const ms = status.history === null ? HISTORY_MS : null;
      set({ ...status, changing: true, refused: null });
      wire.send(encode({ ctl: 'history', ms }));
    },
  };
}
