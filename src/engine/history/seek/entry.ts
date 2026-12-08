import type { Sought } from '../../../types/mix.js';
import { cutReads, flushEach } from '../../mix/debug/tap.js';
import type { Transport } from '../../time/transport/transport.js';
import { told } from '../tape/onseek.js';
import { seekable, seekableFrame } from '../unpage.js';
import { checkSeek, seekTo } from './seek.js';

/**
 * Moves every mix on the transport to mix time `to`, as it stood at the end of that frame, or to
 * the end of the frame numbered `to.frame`.
 */
export function seek(transport: Transport, to: number | { readonly frame: number }): void {
  validateSeek(transport, to);
  flushEach(transport);
  seekUntold(transport, to)();
}

/** Refuses a seek that cannot begin, before delivering a pending watched frame. */
export function validateSeek(transport: Transport, to: number | { readonly frame: number }): void {
  if (checkSeek(transport, to)) {
    if (!Number.isFinite(to)) throw new RangeError('blits: a mix seeks to a finite time');
    if (Number.isNaN(transport.now))
      throw new Error('blits: a mix that has never synced has nothing to seek');
  } else if (typeof to === 'number') seekable(transport, to);
  else seekableFrame(transport, to.frame);
}

/**
 * Seeks as `seek` does, and answers what tells the `onSeek` listeners, for a caller that has to
 * tell them outside its own work, as a debugger's hold tells them outside its hush.
 */
export function seekUntold(
  transport: Transport,
  to: number | { readonly frame: number },
): () => void {
  transport.hushed++;
  let sought: Sought;
  let n = Number.NaN;
  try {
    transport.unheld();
    sought = seekTo(transport, to);
    if (sought.back) cutReads(transport, sought.frame);
    n = ++transport.seeks;
  } finally {
    transport.unhush();
  }
  // An onWake listener that sought again ends the telling: its own seek was told instead.
  return () => {
    if (transport.seeks === n) told(transport, sought);
  };
}
