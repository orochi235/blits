import {
  type Clock,
  clampTime,
  crossingWith,
  elapsedWith,
  ended,
  rampOf,
  rateWith,
  rebaseWith,
  retime,
  reversed,
  timeWith,
} from '../clock.js';
import type { Marked } from './announce.js';

/**
 * The mix time of an announced mark, seen from host time `now`: the time it was fixed at where a
 * store took the clocks before it out of memory, else its host time `at` read through `pace`.
 */
export function markAt(
  pace: Pace | null,
  mark: { readonly at: number; readonly t?: number },
  now: number,
): number {
  if (mark.t !== undefined) return mark.t;
  return pace === null ? mark.at : pace.at(mark.at, now);
}

/** A clock in a pace's log, with the frame that set it, which a history store's cut goes by. */
export interface Paced extends Clock {
  seq: number;
  /** At rest through a hold, which means nothing without the clock that resumes after it. */
  stop?: true;
}

/** How many of `log`'s first `n` clocks to keep: a hold's rest goes with the resume cut after it. */
function whole(log: readonly Paced[], n: number): number {
  return n > 1 && log[n - 1]?.stop === true ? n - 1 : n;
}

/**
 * A mix's own rate, as a clock: mix time as a function of host time, which here means the host's
 * timestamp less what `rebase` took out. Each entry is the clock from the host time it took effect,
 * oldest first, and the last is in force; under `history` the entries a read back may reach are
 * kept, and without it the ones a mark still listed reads. Entries are never changed once logged, so a copy of the log
 * stays as it was.
 */
export class Pace {
  private log: Paced[];

  constructor(
    private readonly keeps: boolean,
    log: Paced[] = [
      { anchorNow: 0, anchorElapsed: 0, rate: 1, ramp: null, seq: Number.NEGATIVE_INFINITY },
    ],
  ) {
    this.log = log;
  }

  private get clock(): Paced {
    return this.log[this.log.length - 1] as Paced;
  }

  /** Set before the first sync, the clock waits to be anchored there, reading host time until then. */
  private get waiting(): boolean {
    return Number.isNaN(this.clock.anchorNow);
  }

  /** Mix time at host time `u`, anchoring a clock set before the first sync there. */
  sync(u: number): number {
    if (this.waiting) this.log = [{ ...this.clock, anchorNow: u, anchorElapsed: u }];
    return this.reading(u);
  }

  /** What the mix clock reads at host time `u`, by the clock in force then. */
  reading(u: number): number {
    if (this.waiting) return u;
    const log = this.log;
    let i = log.length - 1;
    while (i > 0 && (log[i] as Paced).anchorNow > u) i--;
    return clampTime(elapsedWith(log[i] as Clock, u));
  }

  /**
   * The mix time of something pinned to host time `u`, seen from host time `now`: what the clock
   * will read there, or Infinity where `u` lies ahead and the clock stands still before it, since
   * the moment the mix reaches is then not `u`'s alone.
   */
  at(u: number, now: number): number {
    if (!(u > now) || this.waiting) return this.reading(u);
    const c = this.clock;
    const r = c.ramp;
    const still = r === null ? c.rate <= 0 : r.to <= 0 && u > c.anchorNow + r.over;
    return still ? Number.POSITIVE_INFINITY : elapsedWith(c, u);
  }

  /** The earliest host time the mix clock reads `t`; Infinity where it never will. */
  timeOf(t: number): number {
    if (this.waiting) return t;
    const log = this.log;
    let i = 0;
    while (i + 1 < log.length && t > (log[i + 1] as Paced).anchorElapsed) i++;
    const u = timeWith(log[i] as Clock, t);
    // A time a jump passed over is reached where the jump lands.
    const next = log[i + 1];
    return next !== undefined && u > next.anchorNow ? next.anchorNow : u;
  }

  /** The next forward crossing for a time ahead of the bare clock. */
  timeAhead(u: number, time: number): number {
    const c = { ...this.clock };
    rebaseWith(c, u);
    return crossingWith(c, time, 1);
  }

  /** A backward crossing still ahead of a bare clock at host time `u`. */
  timeBack(u: number, time: number): number | undefined {
    const c = { ...this.clock };
    rebaseWith(c, u);
    if (c.rate >= 0 && (c.ramp?.to ?? 0) >= 0) return undefined;
    return timeWith(reversed(c), -time);
  }

  /**
   * Whether mix time never runs back as host time runs on: every clock logged at a rate of 0 or
   * more, ramps included, each starting no earlier than the last. Then `timeOf` never falls.
   */
  forward(): boolean {
    const log = this.log;
    for (let i = 0; i < log.length; i++) {
      const c = log[i] as Paced;
      if (c.rate < 0 || (c.ramp !== null && (c.ramp.from < 0 || c.ramp.to < 0))) return false;
      const p = log[i - 1];
      if (p !== undefined && (c.anchorNow < p.anchorNow || c.anchorElapsed < p.anchorElapsed))
        return false;
    }
    return true;
  }

  /** The rate at host time `u`; before the first sync, the rate the first frame starts at. */
  rateAt(u: number): number {
    const c = this.clock;
    if (this.waiting || Number.isNaN(u)) return c.ramp === null ? c.rate : c.ramp.from;
    return rateWith(c, u);
  }

  /** The ramp under way at host time `u`, as {@link rampOf} reads it; before the first sync, all of it. */
  rampAt(u: number): { to: number; left: number } | null {
    return rampOf(this.clock, this.waiting ? Number.NaN : u);
  }

  /** Whether the mix clock stands still from host time `u` on, short of another change. */
  stopped(u: number): boolean {
    const c = this.clock;
    const r = c.ramp;
    if (r === null) return c.rate === 0;
    return r.to === 0 && !this.waiting && ended(c, u);
  }

  /**
   * Sets the rate from host time `u`, in frame `seq`, at once or over `over` host ms, the way a
   * handle sets a voice's. Lets go of the entries a read no longer reaches: under history those
   * over before mix time `reach`, and without it all but those `marked` names.
   */
  change(u: number, rate: number, over: number, reach: number, seq: number, marked?: Marked): void {
    const was = this.clock;
    const next = { ...was, seq };
    if (Number.isNaN(u) || this.waiting) {
      const from = this.rateAt(Number.NaN);
      next.ramp = over > 0 && rate !== from ? { from, to: rate, over } : null;
      next.rate = rate;
      next.anchorNow = Number.NaN;
      this.log = [next];
      return;
    }
    retime(next, u, rate, over);
    const log = this.log;
    if (was.anchorNow < u || (this.keeps && was.anchorNow === u && was.seq < seq)) log.push(next);
    else log[log.length - 1] = next;
    if (marked === undefined) this.shed(reach);
    else this.thin(marked);
  }

  /**
   * Keeps the clocks from the one in force at `marked.from` on, and of those before, only the ones
   * each mark reads: the clock `timeOf` lands on for a mark's mix time, with the one after it, which
   * it checks for a jump, and the clock `reading` lands on for a host time.
   */
  private thin(marked: Marked): void {
    const log = this.log;
    const first = this.firstKept(marked.from);
    if (first === 0) return;
    const keep = new Uint8Array(first);
    for (const t of marked.times) {
      let i = 0;
      while (i + 1 < log.length && t > (log[i + 1] as Paced).anchorElapsed) i++;
      if (i < first) keep[i] = 1;
      if (i + 1 < first) keep[i + 1] = 1;
    }
    for (const u of marked.hosts) {
      let i = log.length - 1;
      while (i > 0 && (log[i] as Paced).anchorNow > u) i--;
      if (i < first) keep[i] = 1;
    }
    let n = 0;
    for (let i = 0; i < log.length; i++)
      if (i >= first || keep[i] === 1) log[n++] = log[i] as Paced;
    log.length = n;
  }

  /**
   * Holds the clock still from host time `from` to `to`, in frame `seq`, as rate 0 would, and runs
   * it on from there as it ran at `from`: from where it stood, or from mix time `at`, a jump.
   */
  hold(from: number, to: number, seq: number, at?: number): void {
    if (this.keeps && at === undefined && this.stopped(from)) return;
    const was = this.clock;
    const next = { ...was, seq };
    rebaseWith(next, from);
    // Kept, the hold logs a clock at rest from `from`, so a read back inside it reads where it stood.
    if (this.keeps && to > from)
      this.log.push({
        anchorNow: from,
        anchorElapsed: next.anchorElapsed,
        rate: 0,
        ramp: null,
        seq,
        stop: true,
      });
    next.anchorNow = to;
    if (at !== undefined) next.anchorElapsed = at;
    if (this.keeps) this.log.push(next);
    else this.log[this.log.length - 1] = next;
  }

  private firstKept(reach: number): number {
    let drop = 0;
    for (let i = 1; i < this.log.length; i++) {
      const next = this.log[i] as Paced;
      if (!(next.anchorElapsed <= reach)) break;
      drop++;
    }
    return drop;
  }

  /** The clocks `shed` would let go, while memory still holds them. */
  outgoing(reach: number): Paced[] {
    let drop = this.firstKept(reach);
    const kept = this.log[drop]?.seq;
    while (drop > 0 && this.log[drop - 1]?.seq === kept) drop--;
    return this.log.slice(0, drop);
  }

  /** Lets go of the clocks over before mix time `reach`, and answers them. */
  shed(reach: number, drop = this.firstKept(reach)): Paced[] {
    return drop > 0 ? this.log.splice(0, drop) : [];
  }

  /** Puts back clocks a history store kept, ahead of the oldest still held. */
  unshed(back: readonly Paced[]): void {
    const first = this.log[0] as Paced;
    const older = back
      .filter(
        (c) =>
          c.anchorNow < first.anchorNow || (c.anchorNow === first.anchorNow && c.seq < first.seq),
      )
      .sort((a, b) => a.anchorNow - b.anchorNow || a.seq - b.seq);
    if (older.length > 0) this.log = [...older, ...this.log];
  }

  /** Lets go of clocks beyond the host time or frame being restored. */
  cut(u: number, seq = Number.POSITIVE_INFINITY): void {
    const log = this.log;
    let n = 1;
    while (n < log.length && (log[n] as Paced).anchorNow <= u && (log[n] as Paced).seq <= seq) n++;
    log.length = whole(log, n);
  }

  /** A copy holding the clocks that took effect before host time `u`, for a read back to then. */
  until(u: number): Pace {
    const log = this.log;
    let n = 1;
    while (n < log.length && (log[n] as Paced).anchorNow < u) n++;
    return new Pace(this.keeps, log.slice(0, whole(log, n)));
  }
}
