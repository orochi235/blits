import type { Hold } from '../../../types.js';
import { reachOf, refuseSeek, seekUntold, seekWatched } from '../../history/seek/entry.js';
import { deferHeldCall, hostAhead, muteHeldTape, nextStamp } from '../../history/tape/tape.js';
import { commitGrids, setGrid as writeGrid } from '../../time/grid-set.js';
import { above, jumpFrom } from '../../time/transport/stamps.js';
import { throwLater } from '../../time/transport/ticker.js';
import type { Transport } from '../../time/transport/transport.js';
import type { Mixer } from '../mixer.js';
import { refuseInAnyRead } from '../refuse.js';
import { ctlOf, fit } from './tap.js';

type Any = Mixer<unknown, unknown>;

function runQueued(calls: (() => void)[]): void {
  for (const call of calls)
    try {
      call();
    } catch (error) {
      throwLater(error);
    }
}

export function hold(t: Transport): Required<Hold> {
  refuseInAnyRead(t.members, 'hold');
  const c = ctlOf(t);
  if (c.held !== null) throw new Error('blits: that mix is held already; free it first');
  const queue: (() => void)[] = [];
  const pending = t.takeDozedRamp();
  if (pending !== null) queue.push(() => t.ramp(pending.rate, pending.over));
  let rate = 0;
  // The hold's own seeks and syncs under way. The host's callbacks run inside them, which
  // `t.hosting` marks, and what those call is the host's.
  let quiet = false;
  let running = false;
  let freed = false;

  const hushed = (fn: () => void) => {
    const was = quiet;
    const { hosting } = t;
    quiet = true;
    t.hosting = false;
    t.hushed++;
    try {
      fn();
    } finally {
      quiet = was;
      t.hosting = hosting;
      t.unhush();
    }
  };
  /** The hold's own seek: hushed, but for its `onSeek` listeners, whose host calls wait as any do. */
  const seekHeld = (to: number | { readonly frame: number }) => {
    c.moves();
    let tell = () => {};
    hushed(() => {
      tell = seekUntold(t, to);
    });
    tell();
  };
  let lastWasRebase = false;
  const defer = (fn: () => void, kind?: 'rebase') => {
    if (t.replaying || (quiet && !t.hosting) || freed) return false;
    const rebase = kind === 'rebase';
    if (!rebase || !lastWasRebase) queue.push(fn);
    lastWasRebase = rebase;
    return true;
  };
  /**
   * Syncs the transport at `line`, its own timestamp moved by the host's gaps at `rate`; its rate is
   * left alone, so nothing the hold does lands in its history. `host` is the host's timestamp.
   */
  const at = (line: number, host = t.hostLast) => {
    t.validateSync(line);
    c.moves();
    const was = running;
    const { hosting } = t;
    running = true;
    t.hosting = false;
    try {
      t.syncChecked(line, host);
    } finally {
      running = was;
      t.hosting = hosting;
    }
  };

  deferHeldCall.set(t, defer);
  const tape = t.tape;
  // Behind its last call, leave the tape's future alone.
  if (tape !== undefined)
    muteHeldTape.set(
      t,
      () =>
        (!t.hosting && (quiet || (running && !freed))) ||
        tape.timestampAt(tape.undoDepth()) !== undefined,
    );
  /** Gives the host's calls back to the transport. A handle kept after keeps none of those queued. */
  const letGo = () => {
    queue.length = 0;
    deferHeldCall.delete(t);
    muteHeldTape.delete(t);
    c.held = null;
    fit(t);
  };

  /** Moves the held mixes `ms` of mix time on. */
  const stepBy = (ms: number) => {
    const target = t.now + ms;
    while (!freed && t.now < target) {
      const u = t.drive === null ? hostAhead(t, target) : Number.POSITIVE_INFINITY;
      const next = nextStamp(t);
      const boundary = next === undefined ? Number.POSITIVE_INFINITY : jumpFrom(next);
      // Even a driver call can change the rate, so stop at its stamp before inverting the clock again.
      if (next !== undefined && boundary <= u && t.drive === null) {
        if (next.at > target) {
          seekHeld(target);
          break;
        }
        const depth = tape?.undoDepth();
        at(Math.max(above(t.last), t.hostTimestamp(Math.max(boundary, above(t.u)))));
        if (freed || t.now === target) break;
        if (t.now > target || tape?.undoDepth() === depth) {
          seekHeld(target);
          break;
        }
        continue;
      }
      if (Number.isFinite(u)) {
        at(Math.max(t.last, t.hostTimestamp(u)));
      } else if (tape !== undefined) {
        seekHeld(target);
      } else {
        throw new RangeError("blits: the mix's own clock stops before it gets that far");
      }
      break;
    }
    if (!freed)
      hushed(() => {
        for (const m of t.members) m.stir(false);
      });
  };

  const lineAt = (ts: number) => {
    if (freed) return ts;
    const gap = rate !== 0 && ts > t.hostLast ? (ts - t.hostLast) * rate : 0;
    return Number.isNaN(t.last) ? ts : t.last + gap;
  };
  c.held = {
    get active() {
      return !freed;
    },
    sync(ts) {
      at(lineAt(ts), ts);
    },
    lineAt,
    deadline(at, line, timestamp) {
      if (freed) return at;
      if (at <= line || Number.isNaN(t.last)) return timestamp;
      return rate === 0
        ? Number.POSITIVE_INFINITY
        : Math.max(timestamp, t.hostLast + (at - t.last) / rate);
    },
    free: () => handle.free(),
  };
  fit(t);

  /** Whether `ms` is one a step takes. */
  const steps = (ms: number) => ms >= 0 && ms < Number.POSITIVE_INFINITY;
  /** What keeps the clock from getting `ms` further on, if anything does. */
  const stuck = (ms: number): 'unsynced' | 'still' | undefined => {
    if (ms === 0) return undefined;
    if (Number.isNaN(t.last)) return 'unsynced';
    return t.tape === undefined && !Number.isFinite(hostAhead(t, t.now + ms)) ? 'still' : undefined;
  };
  const live = () => {
    if (freed) throw new Error('blits: that hold was freed');
  };
  const handle: Required<Hold> = {
    get mixes() {
      return [...t.members] as Hold['mixes'];
    },
    get now() {
      return t.now;
    },
    get reach() {
      return reachOf(t, true);
    },
    get rate() {
      return rate;
    },
    set rate(r: number) {
      live();
      refuseInAnyRead(t.members, 'set the hold rate');
      if (!(r >= 0 && r < Number.POSITIVE_INFINITY))
        throw new RangeError(`blits: a hold's rate is a finite number, 0 or more, not ${r}`);
      if (rate === r) return;
      rate = r;
      t.heldStill = r === 0;
      // Changing the deadline is itself a wake, even before another host sync.
      t.woken = false;
      t.woke();
      // Not a stir, which lasts until mix time moves, and under a hold at rate 0 it never does.
      for (const m of [...t.members]) if (!freed && !m.dropped) m.wake();
    },
    seek(to) {
      live();
      seekWatched(t, to, (at) => {
        if (!freed) seekHeld(at);
      });
    },
    get grid() {
      return t.grid;
    },
    set grid(g: number) {
      handle.setGrid(g);
    },
    setGrid(g, mix) {
      live();
      refuseInAnyRead(t.members, 'set the grid');
      const m = mix as Any | undefined;
      if (m !== undefined && !t.members.includes(m))
        throw new Error('blits: that mix is not on the held clock');
      hushed(() =>
        writeGrid(t, g, m !== undefined && t.shared && t.grid === 0 ? m : null, undefined, true),
      );
    },
    canSetGrid(mix) {
      const m = mix as unknown as Any;
      if (freed || !t.members.includes(m)) return false;
      if (!t.shared || t.grid === 0) return true;
      // The transport's is what is set, and one of the mix's own refuses any other there.
      return t.members.length === 1 && (m.grids?.at(t.now).grid ?? 0) === 0;
    },
    step(ms) {
      live();
      refuseSeek(t);
      if (!steps(ms))
        throw new RangeError(`blits: a hold steps a finite number of ms, 0 or more, not ${ms}`);
      if (ms === 0) return;
      const why = stuck(ms);
      if (why === 'unsynced')
        throw new Error('blits: a mix that has never synced has nothing to step');
      if (why === 'still')
        throw new RangeError("blits: the mix's own clock stops before it gets that far");
      c.frame(() => {
        if (!freed) stepBy(ms);
      });
    },
    canStep: (ms) => !freed && steps(ms) && stuck(ms) === undefined,
    free() {
      if (freed) return;
      refuseInAnyRead(t.members, 'free the hold');
      freed = true;
      const still = t.heldStill;
      t.heldStill = false;
      try {
        t.rebase();
        if (t.gridsHeld) commitGrids(t);
        // Still behind the guard on the tape, so a call made behind its last one cuts nothing.
        // One that throws now leaves the rest to run, and `free` to finish, as a ticker does.
        runQueued(queue);
      } finally {
        letGo();
        t.woke();
        if (still) for (const m of [...t.members]) if (!m.dropped) m.wake();
      }
    },
  };
  // Last, once `handle` is made: a host woken here may close the mix, which frees the hold.
  t.heldStill = true;
  if (t.rebasing && !Number.isNaN(t.last)) {
    try {
      c.frame(() => {
        if (!freed) at(t.last);
      });
    } catch (error) {
      if (!freed) {
        freed = true;
        const hostCalls = queue.slice(pending === null ? 0 : 1);
        letGo();
        t.heldStill = false;
        t.restoreDozedRamp(pending);
        runQueued(hostCalls);
      }
      throw error;
    }
  }
  if (freed) return handle;
  t.woke();
  // Each mix's own listeners too, as the hold's rate does; none where a woken host freed it.
  for (const m of [...t.members]) if (!freed && !m.dropped) m.wake();
  return handle;
}
