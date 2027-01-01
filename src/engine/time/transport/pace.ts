import {
  type Clock,
  clampTime,
  elapsedWith,
  ended,
  rampOf,
  rateWith,
  rebaseWith,
  restsBefore,
  retime,
} from '../clock.js';
import {
  crossingFrom,
  firstOn,
  firstReadOn,
  forwardRead,
  leavesAt,
  nextRead,
  type ReadClock,
} from '../map.js';
import type { Marked } from './announce.js';

/**
 * The mix time of an announced mark, seen from host time `now`: the time it was fixed at where a
 * store took the clocks before it out of memory, else its host time `at` read through `pace`.
 */
export function markAt(
  pace: Pace | null,
  mark: { readonly at: number; readonly placeAt?: number; readonly t?: number },
  now: number,
): number {
  if (mark.t !== undefined) return mark.t;
  const at = mark.placeAt ?? mark.at;
  return pace === null ? at : pace.at(at, now);
}

/** The mix clock while no rate has been set: host time itself. */
const HOST: Clock = { anchorNow: 0, anchorElapsed: 0, rate: 1, ramp: null };

/** The clock that ran the mix up to mix time `t`, not one set as it got there. */
export function paceUpTo(pace: Pace | null, t: number): Clock {
  return pace === null ? HOST : pace.upTo(t);
}

/**
 * The rate a mix clock ran at as it read `t`, and whether a ramp was bending it there. A mix only runs
 * forward, so on a ramp that turned before it joined, `t` is read past the turn.
 */
export function pacedAt(clock: Clock, t: number): { rate: number; bent: boolean } {
  // One never anchored, set before the first sync, has yet to start its ramp.
  const u = Number.isNaN(clock.anchorNow) ? Number.NaN : forwardRead(clock, t);
  if (Number.isNaN(u)) return { rate: clock.ramp?.from ?? clock.rate, bent: clock.ramp !== null };
  return { rate: rateWith(clock, u), bent: rampOf(clock, u) !== null };
}

/** A clock in a pace's log, with the frame that set it, which a history store's cut goes by. */
export interface Paced extends ReadClock {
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
  /** Its first clock, in force for every host time before the next: see `holds`. */
  private first: Pick<Paced, 'anchorNow' | 'seq'>;
  private frameLog: Paced[] | null = null;
  private frameLength = 0;
  private frameClock: Paced | undefined;
  private frameFirst: Pace['first'] | undefined;

  beginFrame(): void {
    this.frameLog = this.log;
    this.frameLength = this.log.length;
    this.frameClock = this.clock;
    this.frameFirst = this.first;
  }

  endFrame(committed: boolean): void {
    if (!committed && this.frameLog !== null) {
      this.log = this.frameLog;
      this.log.length = this.frameLength;
      this.log[this.frameLength - 1] = this.frameClock as Paced;
      this.first = this.frameFirst as Pace['first'];
    }
    this.frameLog = null;
    this.frameClock = undefined;
    this.frameFirst = undefined;
  }

  constructor(
    private readonly keeps: boolean,
    log: Paced[] = [
      { anchorNow: 0, anchorElapsed: 0, rate: 1, ramp: null, seq: Number.NEGATIVE_INFINITY },
    ],
    first?: Pick<Paced, 'anchorNow' | 'seq'>,
  ) {
    this.log = log;
    this.first = first ?? (log[0] as Paced);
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
    if (this.waiting) {
      this.log = [{ ...this.clock, anchorNow: u, anchorElapsed: u }];
      this.first = this.clock;
    }
    return this.reading(u);
  }

  /** What the mix clock reads at host time `u`, by the clock in force then. */
  reading(u: number): number {
    if (this.waiting) return u;
    return clampTime(elapsedWith(this.log[this.on(u)] as Clock, u));
  }

  /** Whether the log still has the clock in force at host time `u`, where `reading` guesses by a later one. */
  holds(u: number): boolean {
    const oldest = this.log[0] as Paced;
    const { anchorNow, seq } = this.first;
    return oldest.anchorNow <= u || (oldest.anchorNow === anchorNow && oldest.seq === seq);
  }

  /** Where in the log the clock in force at host time `u` is. */
  private on(u: number): number {
    let i = this.log.length - 1;
    while (i > 0 && (this.log[i] as Paced).anchorNow > u) i--;
    return i;
  }

  /** The clock that ran up to mix time `t`: see `paceUpTo`. A logged clock never changes, so it can be kept. */
  upTo(t: number): Clock {
    let i = this.log.length - 1;
    while (i > 0 && (this.log[i] as Paced).anchorElapsed >= t) i--;
    return this.log[i] as Clock;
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
    const oldest = this.log[0] as Paced;
    return firstReadOn(
      this.log,
      t,
      oldest.anchorNow === this.first.anchorNow && oldest.seq === this.first.seq,
    );
  }

  /** The next forward crossing for a time ahead of the bare clock. */
  timeAhead(u: number, time: number): number {
    return crossingFrom(this.clock, u, time, 1);
  }

  /** A backward crossing still ahead of a bare clock at host time `u`. */
  timeBack(u: number, time: number): number | undefined {
    const { clock } = this;
    return rateWith(clock, u) >= 0 && (clock.ramp?.to ?? 0) >= 0
      ? undefined
      : nextRead(clock, u, time);
  }

  /**
   * The host time from `u` on at which the mix clock, reading between `bottom` and `top` there, next
   * reaches `top` or runs back to `bottom`, through the clocks logged after; Infinity where it won't.
   */
  leaves(u: number, top: number, bottom: number): number {
    if (this.waiting) return top;
    const log = this.log;
    let from = u;
    for (let i = this.on(u); ; i++) {
      const at = leavesAt(log[i] as Paced, from, top, bottom);
      const next = log[i + 1];
      if (next === undefined || at <= next.anchorNow) return at;
      from = next.anchorNow;
      // A jump can take it past either.
      if (next.anchorElapsed >= top || next.anchorElapsed < bottom) return from;
    }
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
  stopped(u: number, past = false): boolean {
    const c = past && !this.waiting ? (this.log[this.on(u)] as Paced) : this.clock;
    const r = c.ramp;
    if (r === null) return c.rate === 0;
    return r.to === 0 && !this.waiting && ended(c, u);
  }

  /** The next logged clock that starts moving after a pause at `u`. */
  resumesAfter(u: number): number {
    for (let i = this.on(u) + 1; i < this.log.length; i++) {
      const next = this.log[i] as Paced;
      if (next.rate !== 0 || next.ramp !== null) return next.anchorNow;
    }
    return Infinity;
  }

  /** Whether the clock, short of another change, stands still from before host time `u`, a time ahead. */
  restsBefore(u: number): boolean {
    return !this.waiting && restsBefore(this.clock, u);
  }

  /**
   * Sets the rate from host time `u`, in frame `seq`, at once or over `over` host ms, the way a
   * handle sets a voice's. Lets go of the entries a read no longer reaches: under history those
   * over before mix time `reach`, and without it all but those `marked` names.
   */
  change(u: number, rate: number, over: number, reach: number, seq: number, marked?: Marked): void {
    if (rate === 0 && !Number.isNaN(u) && !this.waiting && this.stopped(u)) return;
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
   * each mark reads: the clock `firstOn` finds for a mark's mix time, with the one after it, which
   * it checks for a jump, and the clock `reading` lands on for a host time.
   */
  private thin(marked: Marked): void {
    const log = this.log;
    const first = this.on(marked.from);
    if (first === 0) return;
    const keep = new Uint8Array(first);
    for (const t of marked.times) {
      const i = firstOn(log, t);
      if (i < first) keep[i] = 1;
      if (i + 1 < first) keep[i + 1] = 1;
    }
    for (const u of marked.hosts) {
      const i = this.on(u);
      if (i < first) keep[i] = 1;
    }
    let n = 0;
    for (let i = 0; i < log.length; i++) {
      if (i < first && keep[i] !== 1) continue;
      const clock = log[i] as Paced;
      if (i + 1 < first && keep[i + 1] !== 1 && clock.left === undefined) {
        const { anchorNow, anchorElapsed } = log[i + 1] as Paced;
        log[n++] = { ...clock, left: { anchorNow, anchorElapsed } };
      } else log[n++] = clock;
    }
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

  /**
   * How many clocks were over before mix time `reach`. One the next took over from right at `reach` is
   * kept, since it is the one that got there.
   */
  private firstKept(reach: number): number {
    let drop = 0;
    for (let i = 1; i < this.log.length; i++) {
      const next = this.log[i] as Paced;
      if (!(next.anchorElapsed < reach)) break;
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

  /**
   * A copy that also reads by every clock from before its oldest that `live`, the transport's own pace,
   * still has, or that `back`, from a history store, holds.
   */
  reaching(live: Pace | null, back: readonly Paced[]): Pace {
    const c = this.until(Number.POSITIVE_INFINITY);
    if (live !== null && live !== this) c.unshed(live.log);
    c.unshed(back);
    return c;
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
    return new Pace(this.keeps, log.slice(0, whole(log, n)), this.first);
  }
}
