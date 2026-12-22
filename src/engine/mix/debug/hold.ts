import type { Hold } from '../../../types.js';
import { refuseSeek, seekUntold, validateSeek } from '../../history/seek/entry.js';
import { checkSeek } from '../../history/seek/seek.js';
import { deferHeldCall, hostAhead, muteHeldTape, nextStamp } from '../../history/tape/tape.js';
import { seekable, seekableFrame } from '../../history/unpage.js';
import { checkHostTime } from '../../time/clock.js';
import { checkGrid } from '../../time/grid.js';
import { commitGrids, setGrid as writeGrid } from '../../time/grid-set.js';
import { above, jumpFrom } from '../../time/transport/stamps.js';
import { throwLater } from '../../time/transport/ticker.js';
import type { Transport } from '../../time/transport/transport.js';
import type { Mixer } from '../mixer.js';
import { refuseInAnyRead } from '../refuse.js';
import { ageEach, ctlOf, fit, flushEach, proto, swap } from './tap.js';

type Any = Mixer<unknown, unknown>;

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

export function hold(t: Transport): Hold {
  refuseInAnyRead(t.members, 'hold');
  const c = ctlOf(t);
  if (c.held !== null) throw new Error('blits: that mix is held already; free it first');
  const p = proto(t);
  const ramp = p.ramp as Transport['ramp'];
  const rebase = p.rebase as Transport['rebase'];
  const sync = p.sync as Transport['sync'];
  const seekT = p.seek as Transport['seek'];
  const setGrid = p.setGrid as Transport['setGrid'];
  const queue: (() => void)[] = [];
  const pending = t.takeDozedRamp();
  if (pending !== null) queue.push(() => ramp.call(t, pending.rate, pending.over));
  let rate = 0;
  let quiet = false;
  let running = false;
  let freed = false;
  // The host time the hold syncs the transport at, moved by the host's gaps at `rate`; the
  // transport's own rate is left alone, so nothing the hold does lands in its history.
  let line = t.last;
  let host = t.last;

  const hushed = (fn: () => void) => {
    const was = quiet;
    quiet = true;
    t.hushed++;
    try {
      fn();
    } finally {
      quiet = was;
      t.unhush();
    }
  };
  /** The hold's own seek: hushed, but for its `onSeek` listeners, whose host calls wait as any do. */
  const seekHeld = (to: number | { readonly frame: number }, beginsFrame = true) => {
    let tell = () => {};
    hushed(() => {
      tell = seekUntold(t, to, beginsFrame);
    });
    tell();
  };
  const defer = (fn: () => void) => {
    if (t.replaying || quiet || freed) return false;
    queue.push(fn);
    return true;
  };
  const later = (fn: () => void) => {
    if (!defer(fn)) fn();
  };
  const at = (checked = false) => {
    const was = running;
    running = true;
    try {
      if (checked) t.syncChecked(line);
      else sync.call(t, line);
    } finally {
      running = was;
    }
  };

  const timeKept = (to: number): number => {
    const reach = reachOf(t, true);
    if (to >= reach) return to;
    // A prepared page can still cover the requested time before the in-memory reach.
    try {
      seekable(t, to);
      return to;
    } catch {
      return reach;
    }
  };

  /**
   * Where a host's seek made now goes once it is made: a frame the hold's own seek let go
   * meanwhile is gone, or numbers another, so it is sought by its time instead. A time outside
   * the history still kept when the hold is freed lands at the earliest reachable time.
   */
  const pin = (to: number | { readonly frame: number }) => {
    // Refused now, as an unheld seek is, rather than from `free`, where it would stop the rest.
    validateSeek(t, to);
    if (typeof to === 'number') return checkSeek(t, to) ? () => to : () => timeKept(to);
    // Its number read now: the host may reuse the object it gave before the hold is freed.
    const frame = { frame: to.frame };
    const at = seekableFrame(t, frame.frame);
    const f = t.frames.numbered(frame.frame);
    if (f === undefined)
      return () => {
        try {
          if (seekableFrame(t, frame.frame) === at) return frame;
        } catch {}
        return timeKept(at);
      };
    return () => {
      if (t.frames.numbered(f.seq) === f) {
        try {
          seekableFrame(t, f.seq);
          return frame;
        } catch {}
      }
      return timeKept(f.at);
    };
  };

  deferHeldCall.set(t, defer);
  const puts: (() => void)[] = [() => deferHeldCall.delete(t)];
  const tape = t.tape;
  if (tape !== undefined) {
    // Behind its last call, leave the tape's future alone.
    muteHeldTape.set(
      t,
      () => quiet || (running && !freed) || tape.timestampAt(tape.undoDepth()) !== undefined,
    );
    puts.push(() => muteHeldTape.delete(t));
  }
  puts.push(
    swap(t, 'ramp', (r: number, over: number) => {
      refuseInAnyRead(t.members, 'ramp');
      t.checkRamp(r, over);
      later(() => ramp.call(t, r, over));
    }),
    swap(t, 'rebase', () => {
      refuseInAnyRead(t.members, 'rebase');
      later(() => rebase.call(t));
    }),
    swap(t, 'setGrid', (g: number, m: Any | null, origin?: number) => {
      refuseInAnyRead(t.members, 'set the grid');
      checkGrid(g);
      later(() => setGrid.call(t, g, m, origin));
    }),
    swap(t, 'seek', (to: number | { readonly frame: number }) => {
      const where = pin(to);
      later(() => seekT.call(t, where()));
    }),
  );
  for (const m of t.members) {
    const mixSeek = proto(m).seek as Any['seek'];
    puts.push(
      swap(m, 'seek', (to: number | { readonly frame: number }) => {
        if (t.shared) mixSeek.call(m, to);
        else {
          const where = pin(to);
          later(() => mixSeek.call(m, where()));
        }
      }),
    );
  }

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
          seekHeld(target, false);
          break;
        }
        const depth = tape?.undoDepth();
        line = Math.max(above(line), Math.max(boundary, above(t.u)) + t.offset);
        at();
        if (freed || t.now === target) break;
        if (t.now > target || tape?.undoDepth() === depth) {
          seekHeld(target, false);
          break;
        }
        continue;
      }
      if (Number.isFinite(u)) {
        line = Math.max(line, u + t.offset);
        at();
      } else if (tape !== undefined) {
        seekHeld(target, false);
      } else {
        throw new RangeError("blits: the mix's own rate is 0, so it never moves");
      }
      break;
    }
    if (!freed) for (const m of t.members) m.stir();
  };

  c.held = {
    get active() {
      return !freed;
    },
    sync(ts) {
      const next = Number.isNaN(line)
        ? ts
        : rate !== 0 && !Number.isNaN(host) && ts > host
          ? line + (ts - host) * rate
          : line;
      checkHostTime(next);
      line = next;
      host = ts;
      at(true);
    },
    free: () => handle.free(),
  };

  const live = () => {
    if (freed) throw new Error('blits: that hold was freed');
  };
  const handle: Hold = {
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
      rate = r;
      if (t.heldStill !== (r === 0)) {
        t.heldStill = r === 0;
        // Not a stir, which lasts until mix time moves, and under a hold at rate 0 it never does.
        for (const m of [...t.members]) if (!freed && !m.dropped) m.wake();
      }
    },
    seek(to) {
      live();
      validateSeek(t, to);
      flushEach(t);
      if (freed) return;
      seekHeld(to);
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
    step(ms) {
      live();
      refuseSeek(t);
      if (!(ms >= 0 && ms < Number.POSITIVE_INFINITY))
        throw new RangeError(`blits: a hold steps a finite number of ms, 0 or more, not ${ms}`);
      if (ms === 0) return;
      if (Number.isNaN(line))
        throw new Error('blits: a mix that has never synced has nothing to step');
      if (t.tape === undefined && !Number.isFinite(hostAhead(t, t.now + ms)))
        throw new RangeError("blits: the mix's own rate is 0, so it never moves");
      flushEach(t);
      if (freed) return;
      try {
        stepBy(ms);
      } finally {
        ageEach(t);
      }
    },
    free() {
      if (freed) return;
      refuseInAnyRead(t.members, 'free the hold');
      freed = true;
      const still = t.heldStill;
      t.heldStill = false;
      try {
        rebase.call(t);
        if (t.gridsHeld) commitGrids(t);
        // Still behind the guard on the tape, so a call made behind its last one cuts nothing.
        // One that throws now leaves the rest to run, and `free` to finish, as a ticker does.
        for (const fn of queue)
          try {
            fn();
          } catch (err) {
            throwLater(err);
          }
      } finally {
        // A handle kept after its free keeps none of the calls it made.
        queue.length = 0;
        for (const put of puts.reverse()) put();
        puts.length = 0;
        c.held = null;
        fit(t);
        t.woke();
        if (still) for (const m of [...t.members]) if (!m.dropped) m.wake();
      }
    },
  };
  // Last, once `handle` is made: a host woken here may close the mix, which frees the hold.
  t.heldStill = true;
  if (t.rebasing && !Number.isNaN(t.last)) {
    flushEach(t);
    if (freed) return handle;
    try {
      at();
    } catch (error) {
      if (!freed) {
        freed = true;
        queue.length = 0;
        for (const put of puts.reverse()) put();
        puts.length = 0;
        c.held = null;
        t.heldStill = false;
        t.restoreDozedRamp(pending);
        fit(t);
      }
      throw error;
    }
  }
  if (freed) return handle;
  fit(t);
  t.woke();
  // Each mix's own listeners too, as the hold's rate does; none where a woken host freed it.
  for (const m of [...t.members]) if (!freed && !m.dropped) m.wake();
  return handle;
}
