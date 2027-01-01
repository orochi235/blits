import type { WakeRecord } from '../../time/transport/stamps.js';
import type { Transport } from '../../time/transport/transport.js';
import { type Place, placedBefore } from '../../voice/stagger/staggers.js';
import { madeTo, stampEntry } from './tape.js';

interface Wake<T> extends WakeRecord {
  readonly value: T;
}

/** A copy reads wakes on the tape path it plays. It does not record wakes of its own. */
const clocks = new WeakMap<Transport, Transport>();

export function copyWakeClock(from: Transport, to: Transport): void {
  const source = from.tape === undefined ? clocks.get(from) : from;
  if (source !== undefined) clocks.set(to, source);
}

/** Whether the clock has reached a recorded wake. A replay assigns its own frame numbers. */
export function reachedWake(clock: Transport, t: number, u: number, at = clock.now): boolean {
  return at > t || (at === t && clock.u >= u);
}

/** Wakes of one sleep. Each belongs to the stretch between two calls that contained it. */
export class WakeHistory<T> {
  private readonly wakes: WeakRef<Wake<T>>[] = [];

  keep(t: Transport, value: T): void {
    const tape = t.tape;
    if (tape === undefined || t.projecting) return;
    const after = stampEntry(t, tape, tape.undoDepth() - 1) ?? t.stamps.root;
    const place = { k: after.k, t: t.now, u: t.u, seq: t.seq };
    // A deferred filing may run after seek has moved the tape past this fork.
    const starts: (Place | undefined)[] = [];
    for (const branch of tape.branches()) {
      const stamp = t.stamps.entry(
        madeTo(tape),
        branch.timestamp,
        tape.idAt === undefined ? undefined : branch.id,
      )?.s;
      if (stamp === undefined) continue;
      const start = { k: after.k, t: stamp.at, u: stamp.u, seq: stamp.seq };
      if (placedBefore(start, place, false)) starts.push(start);
    }
    const file = () => {
      for (let i = this.wakes.length - 1; i >= 0; i--) {
        const wake = this.wakes[i]?.deref();
        const entry = wake?.after;
        if (entry === undefined || entry.evicted || wake?.expired) this.wakes.splice(i, 1);
        else if (
          wake !== undefined &&
          (entry === after
            ? !keepsWake(wake.place, starts)
            : entry.k > after.k && stampEntry(t, tape, tape.depthAt(entry.k) - 1) === entry)
        ) {
          // Played over by this one, as every path through that call goes through this stretch first.
          entry.wakes?.delete(wake);
          this.wakes.splice(i, 1);
        }
      }
      if (after.evicted) return;
      const wake = { after, place, value };
      after.wakes ??= new Set();
      after.wakes.add(wake);
      this.wakes.push(new WeakRef(wake));
    };
    if (t.seekEffects === null) file();
    else t.seekEffects.defer(file);
  }

  on(clock: Transport): Wake<T> | undefined {
    const t = clocks.get(clock) ?? clock;
    const tape = t.tape;
    if (tape === undefined) return undefined;
    let picked: Wake<T> | undefined;
    for (const ref of this.wakes) {
      const wake = ref.deref();
      if (wake === undefined || wake.expired || wake.after.evicted) continue;
      const parent = wake.after;
      const root = parent === t.stamps.root;
      const depth = root ? 0 : tape.depthAt(parent.k);
      if (!root && stampEntry(t, tape, depth - 1) !== parent) continue;
      const next = stampEntry(t, tape, depth)?.s;
      if (
        next !== undefined &&
        !placedBefore(wake.place, { k: parent.k, t: next.at, u: next.u, seq: next.seq }, true)
      )
        continue;
      // Of two in one stretch, the later kept is the one last played there.
      if (
        picked === undefined ||
        picked.after === parent ||
        placedBefore(picked.place, wake.place, true)
      )
        picked = wake;
    }
    return picked;
  }
}

/** Scanning latest first, each earlier branch needs only its first visible wake. */
function keepsWake(place: Place, starts: (Place | undefined)[]): boolean {
  let kept = false;
  for (let i = 0; i < starts.length; i++) {
    const start = starts[i];
    if (start !== undefined && placedBefore(place, start, true)) {
      starts[i] = undefined;
      kept = true;
    }
  }
  return kept;
}
