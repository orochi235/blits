import type { BookedHit, Booker, BookOptions, Hit, Marked, Taken } from '../../../types.js';
import type { Ref } from '../../voice/ref.js';
import type { Voice } from '../../voice/voice.js';
import { crossing } from '../map.js';
import { elapsedAt } from '../origin.js';
import { turnedBack } from '../owner.js';
import { furthest, keyOf, type Listed, latePeak, passStart } from './book-items.js';
import { throwLater } from './ticker.js';

/** A clock read further than this from the offset's prediction is a jump, not jitter. */
const RESYNC_MS = 50;
/** The share of each frame's residual folded into the offset. */
const SLEW = 0.05;
/** A booking whose time moves by more than this is canceled and taken again. */
const RETIME_MS = 1;

const none: readonly string[] = [];

/** What a booker reads of the mix that made it. */
export interface BookHost<I, O> {
  /** The voices in the mix, pending, live, frozen or fading. */
  readonly voices: readonly Voice<I, O>[];
  /** The voices with hits that left the mix since its bookers last synced. */
  readonly retired: readonly Voice<I, O>[];
  /** Lets go of `retired`, as a seek does, which counts from where it put the clock. */
  unretire(): void;
  /** The host's timestamp at the last sync. */
  readonly timestamp: number;
  /** The host's timestamp less the transport's own host time, which a rebase moves. */
  readonly offset: number;
  /** The mix clock at the last sync. */
  readonly now: number;
  /** The exact clock before grid rounding, used when seeking. */
  readonly seekTime: number;
  /** The host timestamp the mix clock reads mix time `t` at; Infinity where it never will. */
  hostOf(t: number): number;
  /** What the mix clock reads at host timestamp `timestamp`. */
  readingAt(timestamp: number): number;
  /** Mix time a voice is gone at, where something has fixed it. */
  endOf(voice: Voice<I, O>): number | undefined;
  marks(from: number, to: number): Listed[];
  /** The booker canceled: forget it. */
  unhook(booker: Book<I, O>): void;
  refuseCancel(): void;
}

interface Booking {
  /** Host time it was booked for. */
  time: number;
  /** Outside-clock time it was booked for, before holding it to the clock's now. */
  at: number;
  taken: Taken | undefined;
  /**
   * Handed over at the outside clock's now, late or as a prediction it had already passed, or its
   * take threw: nothing of it is left to play.
   */
  played: boolean;
  /**
   * The voice whose item's take threw while the item was ahead, which holds the booking so the item
   * is not taken again wherever it moves; null for any other.
   */
  failed: Ref<unknown> | null;
}

/** A voice with hits, as one booker follows it. */
interface Track {
  /** Voice ms scanned up to, so a hit behind it is not taken again. */
  seenTo: number;
  /** The voice's `jumps` when last looked at. */
  jumps: number;
  /** Bookings by pass and index, until a sync after both clocks have passed them. */
  booked: Map<number, Booking>;
  /** The sync it was last seen at, so one whose voice left is let go. */
  met: number;
}

interface Due<I> {
  time: number;
  item: Marked | BookedHit<unknown, I>;
  into: Map<number | string, Booking>;
  key: number | string;
}

/** One `book` call: maps host time onto the outside clock and takes each item once. */
export class Book<I, O> implements Booker {
  /** The outside clock at the last sync, smoothed; NaN until the first. */
  private est = Number.NaN;
  private last = Number.NaN;
  private offset = 0;
  /** The mix clock at the previous sync, where a voice's clock change counts from. */
  private prev = Number.NaN;
  /** What the outside clock read at this sync, unsmoothed. */
  private reads = Number.NaN;
  private round = 0;
  private canceled = false;
  /** Counts cancels and seeks, so a batch of takes knows one of its takes made one. */
  private epoch = 0;
  /**
   * The host time the mix last sought at, less the offset then, so a host clock restarted since
   * does not move it: a mark at or before it was taken before the seek.
   */
  private floor = Number.NEGATIVE_INFINITY;
  /** Bookings of marks, by `keyOf`, kept while listed so one already taken is not taken late. */
  private readonly marked = new Map<number | string, Booking>();
  private readonly tracks = new Map<Voice<I, O>, Track>();
  /**
   * Bookings of items the mix has played past and let go of while the outside clock is still short
   * of them, for a cancel or a seek back to find.
   */
  private owed: Booking[] = [];

  constructor(
    private readonly host: BookHost<I, O>,
    private readonly opts: BookOptions<unknown, I>,
  ) {}

  /** Books what comes within `ahead` of this sync, and retracts what moved. */
  sync(): void {
    if (this.canceled) return;
    const host = this.host;
    const now = host.timestamp;
    const epoch = this.epoch;
    const c = this.opts.clock();
    if (this.epoch !== epoch) return;
    // What both clocks passed goes before the scan, so a voice sought back since can book it again.
    for (const t of this.tracks.values())
      for (const [k, b] of t.booked)
        if (b.failed === null && b.time <= this.last && !awaited(b, c)) t.booked.delete(k);
    if (this.owed.length > 0) this.owed = this.owed.filter((b) => awaited(b, c));
    if (host.offset !== this.offset) {
      const shift = host.offset - this.offset;
      this.offset = host.offset;
      rebaseBookings(this.marked, shift, c);
      for (const t of this.tracks.values()) rebaseBookings(t.booked, shift, c);
    }
    this.reads = c;
    if (Number.isNaN(this.est)) this.est = c;
    else {
      const est = this.est + (now - this.last);
      const residual = c - est;
      this.est = Math.abs(residual) > RESYNC_MS ? c : est + residual * SLEW;
    }
    this.last = now;
    const prev = Number.isNaN(this.prev) ? host.now : this.prev;
    this.prev = host.now;
    this.round++;
    const due: Due<I>[] = [];
    this.marks(due, now, epoch);
    if (this.epoch !== epoch) return;
    this.hits(due, now, prev, epoch);
    if (this.epoch !== epoch) return;

    due.sort((a, b) => a.time - b.time);
    const late = this.opts.late;
    const est = this.est;
    for (const d of due) {
      if (d.into.has(d.key)) continue;
      const lateBy = d.time < now ? now - d.time : 0;
      if (lateBy > late) continue;
      const at = est + (d.time - now);
      const played = lateBy > 0 || at <= c;
      const booking: Booking = { time: d.time, at, taken: undefined, played, failed: null };
      d.into.set(d.key, booking);
      try {
        const taken = this.opts.take(d.item, played ? c : at, lateBy);
        if (taken !== undefined) booking.taken = taken;
      } catch (err) {
        booking.played = true;
        if (d.time > now)
          booking.failed = host.voices.find((v) => v.id === d.item.voice)?.ref ?? null;
        throwLater(err);
      }
      // A take that canceled the booker or sought the mix ended this batch, and what it booked ahead
      // goes with the rest.
      if (this.epoch !== epoch) {
        if (awaited(booking, c)) retract(booking);
        return;
      }
    }
  }

  /** Whether the ticker still needs to reach a bookable item outside the filled window. */
  pending(): boolean {
    const host = this.host;
    const now = host.timestamp;
    if (
      host
        .marks(now, Infinity)
        .some(
          (m) =>
            m.timestamp - host.offset > this.floor &&
            this.fits(m.score, m.tags) &&
            !this.marked.has(keyOf(m)),
        )
    )
      return true;
    for (const voice of host.voices) {
      const hits = voice.spec.hits;
      if (hits === undefined || !this.fits(voice.spec.score, voice.spec.tags ?? none)) continue;
      const track = this.tracks.get(voice);
      const seen = track?.jumps === voice.jumps ? track.seenTo : Number.NEGATIVE_INFINITY;
      const end = host.endOf(voice);
      const d = voice.duration;
      for (let i = 0; i < hits.length; i++) {
        const hit = hits[i] as Hit;
        const pass =
          d > 0 && Number.isFinite(d) ? Math.max(0, Math.floor((seen - hit.at) / d) + 1) : 0;
        if (!(passStart(pass, d) + hit.at > seen)) continue;
        const time = this.timeOfHit(voice, hits, pass, i, end);
        if (time !== undefined && Number.isFinite(time) && time >= now) return true;
      }
    }
    return false;
  }

  cancel(): void {
    this.host.refuseCancel();
    if (this.canceled) return;
    this.canceled = true;
    this.epoch++;
    let outside = this.reads;
    try {
      const read = this.opts.clock();
      if (Number.isFinite(read)) outside = read;
    } catch {
      // A failed outside clock still permits teardown against its last reading.
    }
    this.retractAhead(outside);
    this.forget();
    this.host.unhook(this);
  }

  /**
   * The mix was sought to `host.now`, back or ahead: what is booked ahead is canceled, and
   * everything after that moment is booked as the mix reaches it.
   */
  sought(): void {
    if (this.canceled) return;
    const epoch = ++this.epoch;
    this.retractAhead(this.reads);
    if (this.epoch !== epoch) return;
    this.forget();
    const host = this.host;
    this.floor = host.timestamp - host.offset;
    host.unretire();
    this.prev = host.seekTime;
    for (const voice of host.voices) {
      if (voice.state === 'done') continue;
      const t = this.track(voice);
      if (t !== undefined) t.seenTo = voice.elapsedAt(host.seekTime);
    }
  }

  /** Retracts every booking the outside clock, reading `outside`, has yet to play. */
  private retractAhead(outside: number): void {
    for (const b of this.marked.values()) if (awaited(b, outside)) retract(b);
    for (const t of this.tracks.values())
      for (const b of t.booked.values()) if (awaited(b, outside)) retract(b);
    for (const b of this.owed) if (awaited(b, outside)) retract(b);
  }

  private forget(): void {
    this.marked.clear();
    this.tracks.clear();
    this.owed = [];
  }

  /**
   * Lets go of a booking whose item is listed no longer or whose voice left. One the mix has played
   * past stands, since clock jitter would otherwise cut off a sound that is due.
   */
  private release(b: Booking, now: number): void {
    if (!awaited(b, this.reads)) return;
    if (b.time > now) retract(b);
    else this.owed.push(b);
  }

  /** How late, host ms, an item first seen past may be and still be taken. */
  get late(): number {
    return this.opts.late;
  }

  at(timestamp: number): number {
    return this.est + (timestamp - this.last);
  }

  /** Whether a standing booking now falls at host time `time` within `RETIME_MS`. */
  private stands(b: Booking, time: number | undefined): boolean {
    if (time === undefined || !Number.isFinite(time)) return false;
    return Math.abs(this.est + (time - this.last) - b.at) <= RETIME_MS;
  }

  /**
   * Whether a booking come due at its old host time has yet to play: the outside clock has not passed
   * it, and a clock change since puts it at host time `time`, after now. A rebase moves host time
   * alone, so what the outside clock already played is not played again.
   */
  private unplayed(b: Booking, time: number | undefined): boolean {
    return !(b.at < this.reads) && time !== undefined && time > this.last;
  }

  private fits(score: string | undefined, tags: readonly string[]): boolean {
    const { tag, score: wants } = this.opts;
    return (wants === undefined || score === wants) && (tag === undefined || tags.includes(tag));
  }

  private marks(due: Due<I>[], now: number, epoch: number): void {
    const host = this.host;
    const listed = host.marks(now - this.opts.late, now + this.opts.ahead);
    const marked = this.marked;
    const seen = new Set<number | string>();
    for (const m of listed) {
      if (!this.fits(m.score, m.tags) || m.timestamp - host.offset <= this.floor) continue;
      const key = keyOf(m);
      seen.add(key);
      const b = marked.get(key);
      if (b !== undefined) {
        if (b.played || this.stands(b, m.timestamp)) continue;
        if (b.time <= now && !this.unplayed(b, m.timestamp)) continue;
        marked.delete(key);
        retract(b);
        if (this.epoch !== epoch) return;
      }
      const { order: _, ...item } = m;
      due.push({ time: m.timestamp, item, into: marked, key });
    }
    for (const [key, b] of marked)
      if (!seen.has(key)) {
        // Only a voice's mark moves, and it may come back into the window while the voice is here.
        if (b.failed !== null && b.failed.voice !== null) continue;
        marked.delete(key);
        this.release(b, now);
        if (this.epoch !== epoch) return;
      }
  }

  private hits(due: Due<I>[], now: number, prev: number, epoch: number): void {
    const host = this.host;
    const round = this.round;
    const { ahead, late } = this.opts;
    const hiAt = host.readingAt(now + ahead);
    const loAt = Number.isFinite(late) ? host.readingAt(now - late) : Number.NEGATIVE_INFINITY;
    for (const voice of host.voices) {
      if (voice.state === 'done') continue;
      const t = this.track(voice);
      if (t === undefined) continue;
      t.met = round;
      this.scan(due, voice, t, now, prev, hiAt, loAt, epoch);
      if (this.epoch !== epoch) return;
    }
    // A voice that left since the last sync is scanned once more, up to where it left, so a stalled
    // frame takes the hits it played before it went late; its track goes below.
    for (const voice of host.retired) {
      const t = this.track(voice);
      if (t !== undefined) this.scan(due, voice, t, now, prev, hiAt, loAt, epoch);
      if (this.epoch !== epoch) return;
    }
    for (const [voice, t] of this.tracks) {
      if (t.met === round) continue;
      for (const b of t.booked.values()) {
        this.release(b, now);
        if (this.epoch !== epoch) return;
      }
      this.tracks.delete(voice);
    }
  }

  /** The track of a voice with hits this booker books, made where it has none; undefined for none. */
  private track(voice: Voice<I, O>): Track | undefined {
    const hits = voice.spec.hits;
    if (hits === undefined || hits.length === 0) return undefined;
    if (!this.fits(voice.spec.score, voice.spec.tags ?? none)) return undefined;
    let t = this.tracks.get(voice);
    if (t === undefined) {
      t = {
        seenTo: Number.NEGATIVE_INFINITY,
        jumps: voice.jumps,
        booked: new Map(),
        met: Number.NEGATIVE_INFINITY,
      };
      this.tracks.set(voice, t);
    }
    return t;
  }

  /** Retracts what moved of a voice's bookings, and queues its hits from where it was seen to. */
  private scan(
    due: Due<I>[],
    voice: Voice<I, O>,
    t: Track,
    now: number,
    prev: number,
    hiAt: number,
    loAt: number,
    epoch: number,
  ): void {
    const hits = voice.spec.hits as readonly Hit[];
    // A seek counts from where it put the clock: what it jumped over is not late.
    if (t.jumps !== voice.jumps) {
      t.jumps = voice.jumps;
      t.seenTo = voice.elapsedAt(prev);
    }
    const end = this.host.endOf(voice);
    const n = hits.length;
    let moved = false;
    for (const [key, b] of t.booked) {
      if (b.played) {
        // Behind the voice, the next pass over it is another to take.
        if (
          b.failed !== null &&
          passStart(Math.floor(key / n), voice.duration) + (hits[key % n] as Hit).at <=
            voice.elapsedAt(this.host.now)
        ) {
          b.failed = null;
          b.time = now;
        }
        continue;
      }
      const time = this.timeOfHit(voice, hits, Math.floor(key / n), key % n, end);
      if (this.stands(b, time)) continue;
      if (b.time <= now && !this.unplayed(b, time)) continue;
      t.booked.delete(key);
      retract(b);
      if (this.epoch !== epoch) return;
      moved = true;
    }
    // What moved is looked for again from the last sync on, so one now past is taken late.
    if (moved) t.seenTo = Math.min(t.seenTo, voice.elapsedAt(prev));
    const since = Math.max(loAt, prev);
    const peaked = latePeak(voice, since, this.host.now);
    const hi = Math.max(furthest(voice, this.host.now, hiAt), peaked);
    if (!(hi > t.seenTo)) return;
    const floor = voice.elapsedAt(loAt);
    const lo = Math.max(
      t.seenTo,
      peaked > t.seenTo ? Math.min(floor, elapsedAt(voice, since)) : floor,
    );
    // Its clock runs back: hits come only as it runs forward.
    if (!(lo <= hi)) {
      t.seenTo = hi;
      return;
    }
    const d = voice.duration;
    const passed = d > 0 && Number.isFinite(d);
    const last = passed ? Math.min(voice.passes - 1, Math.floor(hi / d)) : 0;
    for (let pass = passed ? Math.max(0, Math.floor(lo / d)) : 0; pass <= last; pass++) {
      for (let i = 0; i < n; i++) {
        const e = passStart(pass, d) + (hits[i] as Hit).at;
        if (!(e > t.seenTo && e <= hi)) continue;
        const key = pass * n + i;
        if (t.booked.has(key)) continue;
        const time = this.timeOfHit(voice, hits, pass, i, end, e <= peaked ? since : undefined);
        if (time === undefined || !Number.isFinite(time)) continue;
        const item: BookedHit<unknown, I> = {
          timestamp: time,
          voice: voice.id,
          hit: i,
          pass,
          event: (hits[i] as Hit).event,
          score: voice.spec.score,
          name: voice.spec.name,
          tags: voice.spec.tags ?? none,
          track: voice.spec.track,
          subjects: voice.named?.list,
        };
        due.push({ time, item, into: t.booked, key });
      }
    }
    t.seenTo = hi;
  }

  /** Host time of a hit's pass, or undefined where the voice no longer plays it. */
  private timeOfHit(
    voice: Voice<I, O>,
    hits: readonly Hit[],
    pass: number,
    i: number,
    end: number | undefined,
    since?: number,
  ): number | undefined {
    if (pass >= voice.passes) return undefined;
    const elapsed = passStart(pass, voice.duration) + (hits[i] as Hit).at;
    let t = voice.backs && turnedBack(voice) ? voice.reaches(elapsed) : voice.timeAt(elapsed);
    if (since !== undefined && (voice.stints !== null || voice.owner !== null)) {
      const crossed = crossing(voice, elapsed, since, this.host.now, 1, true);
      if (crossed > since) t = crossed;
    }
    const stop = voice.state === 'done' ? Math.min(end ?? voice.doneAt, voice.doneAt) : end;
    if (!Number.isFinite(t) || (stop !== undefined && t >= stop)) return undefined;
    return this.host.hostOf(t);
  }
}

/** Carries host coordinates over a rebase without replaying what the outside clock passed. */
function rebaseBookings<K>(bookings: Map<K, Booking>, shift: number, reads: number): void {
  for (const b of bookings.values()) {
    b.time += shift;
    if (b.at <= reads) b.played = true;
  }
}

/**
 * Whether the outside clock, reading `outside`, has yet to play a booking. It is what plays one, so
 * host time does not say: a suspended audio context leaves it behind.
 */
function awaited(b: Booking, outside: number): boolean {
  return !b.played && b.at > outside;
}

/** Cancels a booking's take, its throw put off so the scan or teardown under way goes on. */
function retract(b: Booking): void {
  const taken = b.taken;
  b.taken = undefined;
  try {
    taken?.cancel();
  } catch (err) {
    throwLater(err);
  }
}
