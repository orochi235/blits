import type { Sought } from '../../../types/mix.js';
import type { Transport } from '../../time/transport/transport.js';
import { told } from '../tape/onseek.js';
import { seekTo } from './seek.js';

/**
 * Moves every mix on the transport to mix time `to`, as it stood at the end of that frame, or to
 * the end of the frame numbered `to.frame`.
 */
export function seek(transport: Transport, to: number | { readonly frame: number }): void {
  seekUntold(transport, to)();
}

/**
 * Seeks as `seek` does, and answers what tells the `onSeek` listeners, for a caller that has to
 * tell them outside its own work, as a debugger's hold tells them outside its hush.
 */
export function seekUntold(
  transport: Transport,
  to: number | { readonly frame: number },
): () => void {
  transport.unheld();
  transport.hushed++;
  let sought: Sought;
  let n = Number.NaN;
  try {
    sought = seekTo(transport, to);
    n = ++transport.seeks;
  } finally {
    transport.unhush();
  }
  // An onWake listener that sought again ends the telling: its own seek was told instead.
  return () => {
    if (transport.seeks === n) told(transport, sought);
  };
}
