import type { Sought } from '../../../types/mix.js';
import type { Mixer } from '../../mix/mixer.js';
import { refuseInRead } from '../../mix/refuse.js';
import { dozing } from '../../time/transport/doze.js';
import { throwLater } from '../../time/transport/ticker.js';
import type { Transport } from '../../time/transport/transport.js';
import { calling, deferHeldCall, record } from './tape.js';

/** Adds `fn` to `fns`, answering the function that takes it off again. */
export function listen<F>(fns: F[], fn: F): () => void {
  fns.push(fn);
  let on = true;
  return () => {
    // Called again, it would take off another registration of the same function.
    if (!on) return;
    on = false;
    const i = fns.indexOf(fn);
    if (i >= 0) fns.splice(i, 1);
  };
}

/** As `Mix.onSeek`. */
export function onSeek<I, O>(this: Mixer<I, O>, fn: (s: Sought) => void): () => void {
  this.seekFns ??= [];
  return listen(this.seekFns, fn);
}

/**
 * Tells the transport's listeners where a seek landed, then each mix's on it, until one seeks
 * again, whose own news is the latest.
 */
export function told(transport: Transport, s: Sought): void {
  const n = transport.seeks;
  // Taken first: a mix a transport listener joins took no part in the seek.
  const members = [...transport.members];
  if (!tell(transport.seekFns, s, transport, n)) return;
  for (const m of members) {
    const fns = m.seekFns;
    if (fns !== null && !tell(fns, s, transport, n)) return;
  }
}

/** Calls each of `fns` with `s` until a listener seeks again, and answers whether it did. */
function tell(fns: ((s: Sought) => void)[], s: Sought, transport: Transport, n: number): boolean {
  for (const fn of [...fns]) {
    try {
      fn(s);
    } catch (err) {
      throwLater(err);
    }
    if (transport.seeks !== n) return false;
  }
  return true;
}

/** As `Mix.call`. */
export function call<I, O>(this: Mixer<I, O>, label: string, fn: () => void): void {
  refuseInRead(this, 'call');
  this.attached();
  const transport = this.transport;
  if (deferHeldCall.get(transport)?.(() => (call<I, O>).call(this, label, fn))) return;
  // What `fn` calls on the mix is the call's own, made again with it, so it is not recorded apart.
  const was = calling.has(transport);
  const from = transport.nextId;
  const sleeping = transport.tape === undefined || was ? [] : transport.members.filter(dozing);
  // Hushed, so an onWake listener runs once the call is taped, and what it does is taped apart.
  transport.hushed++;
  try {
    calling.add(transport);
    try {
      fn();
    } finally {
      if (!was) calling.delete(transport);
      // What `fn` made before it threw is kept, so it is made again too.
      recordCall(this, label, fn, from, transport.nextId, sleeping);
    }
  } finally {
    transport.unhush();
  }
}

function recordCall<I, O>(
  mix: Mixer<I, O>,
  label: string,
  fn: () => void,
  from: number,
  to: number,
  sleeping: readonly Mixer<unknown, unknown>[],
): void {
  const transport = mix.transport;
  record(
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
      calling.add(transport);
      try {
        fn();
      } catch (err) {
        // Made again, it throws to no host call: the seek or sync playing it goes on.
        throwLater(err);
      } finally {
        calling.delete(transport);
        transport.nextId = Math.max(top, transport.nextId);
        transport.idsTo = Number.NaN;
        transport.idsTop = Number.NaN;
      }
    },
    false,
    sleeping,
  );
}
