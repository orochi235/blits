import type { Mixer } from '../../mix/mixer.js';
import type { Transport } from '../../time/transport/transport.js';

/** What a drop asks of a projection. */
export interface Settling {
  /** Has it answer for a subject of a mix now, and keep to that answer. */
  settle(mix: Mixer<unknown, unknown>, subject: unknown): void;
}

/** The projections of a transport made since its last sync or cue, which ends what was made before. */
export interface Outstanding {
  readonly seq: number;
  readonly nextId: number;
  /** Held weakly, each kept by the projection it is for. */
  readonly made: WeakRef<Settling>[];
  sweep: number;
}

/** Keeps a projection just made on `transport` where a drop can find it. */
export function outstand(transport: Transport, settling: Settling): void {
  const { seq, nextId } = transport;
  let now = transport.outstanding;
  if (now === null || now.seq !== seq || now.nextId !== nextId) {
    now = { seq, nextId, made: [], sweep: 0 };
    transport.outstanding = now;
  }
  const { made } = now;
  // Check a bounded number of entries per insertion, even when many projections are still held.
  for (let checked = 0; checked < 4 && made.length > 0; checked++) {
    if (now.sweep >= made.length) now.sweep = 0;
    const ref = made[now.sweep] as WeakRef<Settling>;
    if (ref.deref() === undefined) {
      const last = made.pop() as WeakRef<Settling>;
      if (now.sweep < made.length) made[now.sweep] = last;
    } else now.sweep++;
  }
  made.push(new WeakRef(settling));
}

/**
 * Has every projection still valid answer for `subject` before `mix` lets go of it. A projection reads
 * a subject from the live mix when first asked about it, so one asked only after a drop would meet it
 * afresh.
 */
export function settleOutstanding<I, O>(mix: Mixer<I, O>, subject: I): void {
  const { transport } = mix;
  const { outstanding } = transport;
  if (outstanding === null) return;
  if (outstanding.seq !== transport.seq || outstanding.nextId !== transport.nextId) {
    transport.outstanding = null;
    return;
  }
  for (const ref of outstanding.made.slice())
    ref.deref()?.settle(mix as unknown as Mixer<unknown, unknown>, subject);
}
