// Runs in every page as it starts, in the page's own world. Costs a sessionStorage read unless
// the tab asked for history, and then supplies a fallback for mixes without explicit history.
import { watched } from '@msb235/blits';
import { createHistory } from '@weasel-js/history';
import { historyOf, MARK } from './names.js';

let applied: number | null = null;
try {
  const ms = historyOf(sessionStorage.getItem(MARK));
  if (ms !== null && watched().history === undefined) {
    watched().history = { ms, tape: createHistory };
    applied = ms;
  }
} catch {}
(globalThis as unknown as Record<symbol, number | null>)[Symbol.for(MARK)] = applied;
