import type { Sought } from '../../../types/mix.js';
import { ageEach, cutReads, flushEach } from '../../mix/debug/tap.js';
import { refuseInAnyRead } from '../../mix/refuse.js';
import type { Transport } from '../../time/transport/transport.js';
import { told } from '../tape/onseek.js';
import { calling } from '../tape/tape.js';
import { seekable, seekableFrame } from '../unpage.js';
import { checkSeek, seekTo } from './seek.js';

/**
 * Moves every mix on the transport to mix time `to`, as it stood at the end of that frame, or to
 * the end of the frame numbered `to.frame`.
 */
export function seek(transport: Transport, to: number | { readonly frame: number }): void {
  seekNotice(transport, to)();
}

/** Validates and applies a seek, returning its listener notification. */
export function seekNotice(
  transport: Transport,
  to: number | { readonly frame: number },
): () => void {
  validateSeek(transport, to);
  flushEach(transport);
  return seekUntold(transport, to);
}

/** Refuses a seek that cannot begin, before delivering a pending watched frame. */
export function validateSeek(transport: Transport, to: number | { readonly frame: number }): void {
  refuseSeek(transport);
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
  beginsFrame = true,
): () => void {
  transport.hushed++;
  let sought: Sought;
  let n = Number.NaN;
  try {
    transport.unheld();
    sought = seekTo(transport, to);
    transport.replayRebaseGap = 0;
    if (sought.back) cutReads(transport, sought.frame);
    if (beginsFrame) ageEach(transport);
    n = ++transport.seeks;
  } finally {
    transport.unhush();
  }
  // An onWake listener that sought again ends the telling: its own seek was told instead.
  return () => {
    if (transport.seeks === n) told(transport, sought);
  };
}

/** Refuses a clock move before a caller changes state or delivers a watched frame. */
export function refuseSeek(transport: Transport): void {
  refuseInAnyRead(transport.members, 'seek');
  if (calling.has(transport)) throw new Error('blits: cannot seek a transport inside Mix.call');
}
