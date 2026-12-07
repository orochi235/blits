/** Where a tab keeps that its mixes should get history, in the page's `sessionStorage`. */
export const MARK = 'blits-devtools:history';
/** The history a tab's stored mark asks for, ms: a positive finite number, or null for none. */
export function historyOf(mark: string | null): number | null {
  const ms = Number(mark);
  return mark !== null && Number.isFinite(ms) && ms > 0 ? ms : null;
}
/** How much history "Reload with history" asks for, ms. */
export const HISTORY_MS = 10_000;
/** Tags the page's and the relay's `window` messages, so others' messages pass by. */
export const TAG = 'blits-devtools';
/** The port name a DevTools panel connects with, and the one the worker opens to a tab. */
export const panelPort = (tab: number) => `panel:${tab}`;
export const TAB_PORT = 'blits';
/** The `Symbol.for` key the page script leaves the slot that starts and ends its agent under. */
export const PAGE_KEY = '@msb235/blits-devtools/page';
/** How often the panel speaks to the worker, ms: an idle worker is stopped after 30 s. */
export const PING_MS = 20_000;

/** What the worker and the panel page say to each other besides the panel protocol. */
export type Control =
  | { ctl: 'attached'; history: number | null }
  | { ctl: 'waiting' }
  | { ctl: 'unreachable'; why: string }
  /** The port to the attached page closed, as when it navigates; an attach may follow. */
  | { ctl: 'detached' }
  /** The history a `history` request asked for could not be set; the page stays attached. */
  | { ctl: 'refused'; why: string }
  | { ctl: 'history'; ms: number | null }
  | { ctl: 'ping' };
