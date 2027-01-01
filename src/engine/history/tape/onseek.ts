import type { Sought } from '../../../types/mix.js';
import type { Mixer } from '../../mix/mixer.js';
import { refuseInRead } from '../../mix/refuse.js';
import { dozing } from '../../time/transport/doze.js';
import { throwLater } from '../../time/transport/ticker.js';
import type { Transport } from '../../time/transport/transport.js';
import { beforeRead } from '../seek/cut.js';
import type { PlaceGroup } from '../seek/places.js';
import { calling, deferHeldCall, forkStaggers, record } from './tape.js';

/**
 * Adds `fn` to `fns`, answering the function that takes it off again. Once off it is not called, even
 * by a dispatch under way, which goes through a copy of the list.
 */
export function listen<A extends never[]>(
  fns: ((...args: A) => void)[],
  fn: (...args: A) => void,
): () => void {
  let active: { fns: typeof fns; fn: typeof fn; registration: typeof fn } | undefined = {
    fns,
    fn,
    registration: (...args: A) => active?.fn(...args),
  };
  fns.push(active.registration);
  return () => {
    if (active === undefined) return;
    const { fns, registration } = active;
    active = undefined;
    const i = fns.indexOf(registration);
    if (i >= 0) fns.splice(i, 1);
  };
}

/** As `Mix.onSeek`. */
export function onSeek<I, O>(this: Mixer<I, O>, fn: (s: Sought) => void): () => void {
  refuseInRead(this, 'listen for a seek');
  this.attached();
  this.seekFns ??= [];
  return listen(this.seekFns, fn);
}

/**
 * Captures the listeners when a seek lands, before any wakes. The transport hears first, then
 * mixes still attached at their turn. A nested seek supersedes this delivery.
 */
export function seekListeners(transport: Transport, s: Sought): () => void {
  const n = transport.seeks;
  const fns: { mix: Mixer<unknown, unknown> | null; fn: (s: Sought) => void }[] =
    transport.seekFns.map((fn) => ({ mix: null, fn }));
  for (const mix of transport.members) for (const fn of mix.seekFns ?? []) fns.push({ mix, fn });
  return () => {
    for (const { mix, fn } of fns) {
      if (transport.seeks !== n) return;
      if (mix?.dropped) continue;
      const was = transport.hosting;
      transport.hosting = true;
      try {
        fn(s);
      } catch (err) {
        throwLater(err);
      } finally {
        transport.hosting = was;
      }
    }
  };
}

/** Checks the result while the call still owns its recorded context. */
function runCall(fn: () => unknown): void {
  const result = fn();
  if (
    result !== null &&
    (typeof result === 'object' || typeof result === 'function') &&
    typeof (result as Partial<PromiseLike<unknown>>).then === 'function'
  ) {
    void Promise.resolve(result).catch(() => {});
    throw new TypeError(
      'blits: Mix.call takes a synchronous function; finish async work before calling it',
    );
  }
}

/** As `Mix.call`. */
export function call<I, O>(this: Mixer<I, O>, label: string, fn: () => unknown): void {
  refuseInRead(this, 'call');
  this.attached();
  const transport = this.transport;
  if (deferHeldCall.get(transport)?.(() => (call<I, O>).call(this, label, fn))) return;
  // What `fn` calls on the mix is the call's own, made again with it, so it is not recorded apart.
  const outer = calling.get(transport);
  const was = outer !== undefined;
  const by: PlaceGroup = outer ?? { made: undefined };
  if (!was) forkStaggers(this);
  const kept = transport.tape !== undefined && !was;
  const phase = new Map<number, boolean>();
  const sleeping = new Set<Mixer<unknown, unknown>>();
  const dropped = transport.dropped.length;
  const from = transport.nextId;
  if (kept)
    for (const m of transport.members) {
      phase.set(m.slot, beforeRead(m));
      if (dozing(m)) sleeping.add(m);
    }
  // Hushed, so an onWake listener runs once the call is taped, and what it does is taped apart.
  transport.hushed++;
  try {
    calling.set(transport, by);
    try {
      runCall(fn);
    } finally {
      if (!was) calling.delete(transport);
      // One can fall asleep in `fn` too, where it reads the mix as inert, and only before it changes it.
      if (kept) {
        for (const m of transport.members) noteMember(m);
        for (let i = dropped; i < transport.dropped.length; i++) {
          const drop = transport.dropped[i];
          if (drop !== undefined) noteMember(drop.mix);
        }
        // What `fn` made before it threw is kept, so it is made again too.
        recordCall(this, label, fn, from, transport.nextId, sleeping, phase, by);
      }
    }
  } finally {
    transport.unhush();
  }

  function noteMember(m: Mixer<unknown, unknown>): void {
    if (!phase.has(m.slot)) phase.set(m.slot, true);
    if (dozing(m)) sleeping.add(m);
  }
}

function recordCall<I, O>(
  mix: Mixer<I, O>,
  label: string,
  fn: () => unknown,
  from: number,
  to: number,
  sleeping: ReadonlySet<Mixer<unknown, unknown>>,
  phase: ReadonlyMap<number, boolean>,
  by: PlaceGroup,
): void {
  const transport = mix.transport;
  const made = record(
    mix,
    label,
    (stage) => {
      // A read ahead holds copies of the mixes, and nothing of what `fn` changes.
      if (stage.mix(mix) !== mix) return;
      // What `fn` cues takes the numbers it took the first time, so it sorts among later cues, which
      // the tape makes again with theirs, as it did then.
      const top = transport.nextId;
      transport.nextId = to > from ? from : top;
      transport.idsTo = to;
      transport.idsTop = top;
      by.sharedGrids = undefined;
      by.placeCursor = 0;
      by.dropCursor = 0;
      calling.set(transport, by);
      try {
        runCall(fn);
      } catch (err) {
        // Made again, it throws to no host call: the seek or sync playing it goes on.
        throwLater(err);
      } finally {
        calling.delete(transport);
        if (by.made !== undefined) by.made.sharedGrids = by.sharedGrids;
        transport.nextId = Math.max(top, transport.nextId);
        transport.idsTo = Number.NaN;
        transport.idsTop = Number.NaN;
      }
    },
    false,
    sleeping,
    phase,
  );
  // One made inside another is the outer call's, which is recorded after it.
  if (made !== undefined) {
    made.sharedGrids = by.sharedGrids;
    by.made = made;
  }
}
