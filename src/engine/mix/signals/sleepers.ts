import { reading } from './reading.js';

/** A mix asleep with a signal on a weight, which a change its inputs report wakes. */
export interface Sleeper {
  nudge(): void;
}

/** The sleepers waiting on one input, and the joins remaining until the next sweep. */
interface Waiting {
  refs: Set<WeakRef<Sleeper>>;
  joinsUntilSweep: number;
}

/** Sleepers by the reporting input whose change wakes them. */
const waiting = new WeakMap<object, Waiting>();
/** What each sleeper waits in, so `stopWaiting` finds it. */
const joined = new WeakMap<WeakRef<Sleeper>, Waiting[]>();
/** The `reading.inputs` count each input's last reported change made. */
const heard = new WeakMap<object, number>();

/** Wakes the mix behind `ref` at the next change one of `inputs` reports, unless `stopWaiting` takes it off. */
export function awaitInputs(ref: WeakRef<Sleeper>, inputs: Iterable<object>): void {
  stopWaiting(ref);
  const sets: Waiting[] = [];
  for (const input of inputs) {
    let w = waiting.get(input);
    if (w === undefined) {
      w = { refs: new Set(), joinsUntilSweep: 64 };
      waiting.set(input, w);
    }
    if (w.refs.has(ref)) continue;
    w.refs.add(ref);
    sets.push(w);
    if (--w.joinsUntilSweep > 0) continue;
    for (const r of w.refs) if (r.deref() === undefined) stopWaiting(r);
    w.joinsUntilSweep = w.refs.size + 64;
  }
  joined.set(ref, sets);
}

export function stopWaiting(ref: WeakRef<Sleeper>): void {
  const sets = joined.get(ref);
  if (sets === undefined) return;
  for (const w of sets) w.refs.delete(ref);
  joined.delete(ref);
}

/** Reports a change to each of `inputs`: counts it in `reading.inputs` and wakes the mixes asleep on it. */
export function report(inputs: Iterable<object>): void {
  const stamp = ++reading.inputs;
  let sleepers: Map<WeakRef<Sleeper>, Waiting[]> | undefined;
  for (const input of inputs) {
    heard.set(input, stamp);
    const w = waiting.get(input);
    if (w === undefined) continue;
    for (const ref of w.refs) {
      const subscription = joined.get(ref);
      if (subscription !== undefined) {
        sleepers ??= new Map();
        sleepers.set(ref, subscription);
      }
    }
  }
  if (sleepers === undefined) return;
  for (const [ref, subscription] of sleepers) {
    // A listener can drop this mix or sync it and put it back to sleep.
    if (joined.get(ref) !== subscription) continue;
    stopWaiting(ref);
    ref.deref()?.nudge();
  }
}

/** Whether `input` reported a change after `reading.inputs` stood at `since`. */
export const changedSince = (input: object, since: number): boolean =>
  (heard.get(input) ?? Number.NEGATIVE_INFINITY) > since;
