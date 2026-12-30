import { refuseInAnyRead } from '../../mix/refuse.js';
import type { Transport } from '../../time/transport/transport.js';
import { seekListeners } from '../tape/onseek.js';
import { calling, deferHeldCall } from '../tape/tape.js';
import { seekable, seekableFrame } from '../unpage.js';
import { checkSeek, seekTo } from './seek.js';

/**
 * Moves every mix on the transport to mix time `to`, as it stood at the end of that frame, or to
 * the end of the frame numbered `to.frame`. While a debugger holds it, that waits for the hold's end.
 */
export function seek(transport: Transport, to: number | { readonly frame: number }): void {
  const defer = deferHeldCall.get(transport);
  if (defer !== undefined) {
    const where = pin(transport, to);
    if (defer(() => seek(transport, where()))) return;
  }
  seekWatched(transport, to, (at) => seekUntold(transport, at)());
  // With no mix on it to stir, the transport itself was changed.
  if (transport.members.length === 0) transport.woke();
}

/**
 * Makes a seek as `made` does, handing each watcher the frame its mix read first. A frame the
 * transport already stands at begins no other, so the one being read goes on.
 */
export function seekWatched(
  transport: Transport,
  to: number | { readonly frame: number },
  made: (to: number | { readonly frame: number }) => void,
): void {
  const { debug } = transport;
  if (debug === null || (typeof to !== 'number' && to.frame === transport.seq)) {
    validateSeek(transport, to);
    made(to);
    return;
  }
  const where = pin(transport, to);
  debug.frame(() => made(where()));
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

/** The earliest mix time history reaches back to; a seek needs a tape besides. */
export function reachOf(t: Transport, seeking: boolean): number {
  const h = t.history;
  if (h === undefined || (seeking && t.tape === undefined)) return t.now;
  const kept = t.pager !== null ? Number.NEGATIVE_INFINITY : t.now - h.ms;
  const memory = Math.max(t.born, t.floor, kept);
  const prepared = seeking ? t.pager?.loaded?.t : undefined;
  if (prepared !== undefined && prepared < memory) {
    try {
      seekable(t, prepared);
      return prepared;
    } catch {}
  }
  return memory;
}

/** `to`, or the earliest mix time a seek still reaches where history has let go of it. */
function timeKept(t: Transport, to: number): number {
  const reach = reachOf(t, true);
  if (to >= reach) return to;
  // A prepared page can still cover the requested time before the in-memory reach.
  try {
    seekable(t, to);
    return to;
  } catch {
    return reach;
  }
}

/**
 * Validates a seek made now that lands once host code has run, a watcher's or whatever comes before
 * a hold's free, and answers where it goes then: a frame another seek let go meanwhile is gone, or
 * its number names another, so it is sought by its time instead. A time outside the history still
 * kept by then lands at the earliest reachable time.
 */
export function pin(
  t: Transport,
  to: number | { readonly frame: number },
): () => number | { readonly frame: number } {
  validateSeek(t, to);
  if (typeof to === 'number') return checkSeek(t, to) ? () => to : () => timeKept(t, to);
  // Its number read now: the host may reuse the object it gave.
  const frame = { frame: to.frame };
  const at = seekableFrame(t, frame.frame);
  const f = t.frames.numbered(frame.frame);
  if (f === undefined)
    return () => {
      try {
        if (seekableFrame(t, frame.frame) === at) return frame;
      } catch {}
      return timeKept(t, at);
    };
  return () => {
    if (t.frames.numbered(f.seq) === f) {
      try {
        seekableFrame(t, f.seq);
        return frame;
      } catch {}
    }
    return timeKept(t, f.at);
  };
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
  try {
    transport.unheld();
    const frameCall = transport.stamps.frameCall;
    transport.stamps.finishFrame(transport.seq, transport.members);
    const sameFrame = typeof to !== 'number' && to.frame === transport.seq;
    const { sought, bookers, remade, failure } = seekTo(transport, to);
    if (transport.stamps.frameCall === frameCall && frameCall?.seq !== sought.frame)
      transport.stamps.frameCall = undefined;
    if (!sameFrame) {
      transport.replayRebaseGap = 0;
      transport.replayRebaseSeq = Number.NaN;
    }
    const generation = ++transport.seeks;
    const tell = seekListeners(transport, sought);
    if (bookers !== undefined)
      for (const mix of bookers) {
        if (mix.dropped ? remade?.includes(mix) : transport.seeks === generation)
          transport.unbook(mix);
      }
    if (failure === undefined) return tell;
    return () => {
      tell();
      throw failure.error;
    };
  } finally {
    transport.unhush();
  }
}

/** Refuses a clock move before a caller changes state or delivers a watched frame. */
export function refuseSeek(transport: Transport): void {
  refuseInAnyRead(transport.members, 'seek');
  if (calling.has(transport)) throw new Error('blits: cannot seek a transport inside Mix.call');
}
