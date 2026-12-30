import type {
  BookedHit,
  Booker,
  BookOptions,
  Hit,
  Marked,
  MarkName,
  Taken,
} from '../../../types.js';
import type { Ref } from '../../voice/ref.js';
import type { Voice } from '../../voice/voice.js';
import { nextForward, ranOnFrom, shortOf } from '../map.js';
import { placedAt } from '../started.js';
import {
  clockBounds,
  keyOf,
  type Listed,
  lowestAhead,
  passStart,
  playedTo,
  runsOn,
} from './book-items.js';
import { throwLater } from './ticker.js';

/** Whether a `seek`, on a cue or a handle, moved a voice's clock or an owner's. A span's fit is none. */
function wasSought<I, O>(voice: Voice<I, O>): boolean {
  for (let v: Voice<I, O> | null = voice; v !== null; v = v.owner)
    if (v.spec.seek !== undefined || v.jumps > 0) return true;
  return false;
}

/** Ms within which a hit counts as reached where its voice starts. */
const REACHED = 1e-9;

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
  /** The voices that left the mix since its bookers last synced. */
  readonly retired: readonly Voice<I, O>[];
  /** Lets go of `retired`, as a seek does, which counts from where it put the clock. */
  unretire(): void;
  /** The host's timestamp at the last sync. */
  readonly timestamp: number;
  readonly edits: number;
  /** The host's timestamp less the transport's own host time, which a rebase moves. */
  readonly offset: number;
  /** The mix clock at the last sync. */
  readonly now: number;
  /** The exact clock before grid rounding, used when seeking. */
  readonly seekTime: number;
  /** The host timestamp the mix clock reads mix time `t` at; Infinity where it never will. */
  hostOf(t: number): number;
  /** The number the next voice or announced mark takes: every one made so far has a lower one. */
  readonly nextId: number;
  /** What the mix clock reads at host timestamp `timestamp`. */
  readingAt(timestamp: number): number;
  reachesThrough(timestamp: number): number;
  /** Mix time a voice is gone at, where something has fixed it. */
  endOf(voice: Voice<I, O>): number | undefined;
  marks(from: number, to: number): Listed[];
  /** The voice in the mix numbered `id`, or that left since its bookers last synced; null for none. */
  voiceOf(id: number): Voice<I, O> | null;
  /** The host timestamp a voice's mark falls at; Infinity where nothing has fixed it or it never comes. */
  markAt(voice: Voice<I, O>, mark: MarkName): number;
  /** The booker canceled: forget it. */
  unhook(booker: Book<I, O>): void;
  refuseCancel(): void;
}

interface Booking<I, O> {
  /** Host time it was booked for, or falls at now where it moved once played. */
  time: number;
  /** The voice it is of; null for an announced mark's. */
  voice: Voice<I, O> | null;
  /** That voice's `jumps` when last looked at. */
  jumps: number;
  /** Outside-clock time it was booked for, before holding it to the clock's now. */
  at: number;
  /** The outside clock time handed to take. */
  when: number;
  /** Whether the prediction was already due when handed over. */
  immediate: boolean;
  taken: Taken | undefined;
  /** What it was taken for, to be taken again by. */
  item: Marked | BookedHit<unknown, I>;
  /** The outside clock passed it, or its take threw. Only playedBy checks playback. */
  played: boolean;
  /**
   * The voice whose item's take threw while the item was ahead, which holds the booking so the item
   * is not taken again wherever it moves; null for any other.
   */
  failed: Ref<unknown> | null;
  /** The mix reached it at `time`, as a sync found: nothing but a seek takes that back. */
  past: boolean;
}

/** A voice with hits, as one booker follows it. */
interface Track<I, O> {
  /**
   * Voice ms scanned up to, so a hit behind it is not taken again. One whose clock runs back or turns
   * raises it only as it runs forward: until then, what it took past here is told by `booked`.
   */
  seenTo: number;
  /** It ran back or turned, and `seenTo` has not been raised since. */
  turned: boolean;
  /** The voice's `jumps` when last looked at. */
  jumps: number;
  /** Bookings by pass and index, until both the mix and the outside clock have passed them. */
  booked: Map<number, Booking<I, O>>;
  /** The sync it was last seen at, so one whose voice left is let go. */
  met: number;
}

interface Due<I, O> {
  time: number;
  item: Marked | BookedHit<unknown, I>;
  into: Map<number | string, Booking<I, O>>;
  key: number | string;
  /** The voice it is of; null for an announced mark. */
  voice: Voice<I, O> | null;
  /** That voice's `jumps` as it was found. */
  jumps: number;
  /** For a hit, its voice's track and the mix time its crossing was looked for from. */
  track?: Track<I, O>;
  since?: number;
  /** Queued until this sync, on time: late only once the outside clock is past where it now falls. */
  again?: true;
}

/** One `book` call: maps host time onto the outside clock and takes each item once. */
export class Book<I, O> implements Booker {
  /** The outside clock at the last sync, smoothed; NaN until the first. */
  private est = Number.NaN;
  private last = Number.NaN;
  /** Host time at the sync before this one, by this one's offset. */
  private was = Number.NaN;
  private offset = 0;
  /** The mix clock at the previous sync, where a voice's clock change counts from. */
  private prev = Number.NaN;
  /** What the outside clock read at this sync, unsmoothed. */
  private reads = Number.NaN;
  /** The mix time as far back as a hit is still taken late, as of this sync. */
  private loAt = Number.NEGATIVE_INFINITY;
  private round = 0;
  private canceled = false;
  /** Counts cancels and seeks, so a batch of takes knows one of its takes made one. */
  private epoch = 0;
  /**
   * The host time the mix last sought at, less the offset then, so a host clock restarted since
   * does not move it: a mark at or before it, of those numbered below `floorId`, was taken before
   * the seek.
   */
  private floor = Number.NEGATIVE_INFINITY;
  /** The number the next voice or announced mark was to take at that seek. */
  private floorId = 0;
  /** The host time of the last scan for marks, less the offset then, and the number the next mark was to take. */
  private scannedTo = Number.NEGATIVE_INFINITY;
  private scannedId = 0;
  /** Bookings of marks, by `keyOf`, kept while listed so one already taken is not taken late. */
  private readonly marked = new Map<number | string, Booking<I, O>>();
  private readonly tracks = new Map<Voice<I, O>, Track<I, O>>();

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
    this.was = this.last;
    if (host.offset !== this.offset) {
      const shift = host.offset - this.offset;
      this.offset = host.offset;
      this.was += shift;
      for (const b of this.marked.values()) b.time += shift;
      for (const t of this.tracks.values()) for (const b of t.booked.values()) b.time += shift;
    }
    this.reads = c;
    // A host clock that went back started again, and says nothing of how long went by.
    if (Number.isNaN(this.est) || now < this.last) this.est = c;
    else {
      const est = this.est + (now - this.last);
      const residual = c - est;
      this.est = Math.abs(residual) > RESYNC_MS ? c : est + residual * SLEW;
    }
    this.last = now;
    const prev = Number.isNaN(this.prev) ? host.now : this.prev;
    this.prev = host.now;
    this.round++;
    const due: Due<I, O>[] = [];
    let edits = host.edits;
    this.marks(due, now, epoch);
    if (this.epoch !== epoch) return;
    this.hits(due, now, prev, epoch);
    if (this.epoch !== epoch) return;

    let head = 0;
    let ordered = false;
    const late = this.opts.late;
    const est = this.est;
    while (head < due.length) {
      // Retractions during the scan and takes during delivery can both edit the timeline.
      if (edits !== host.edits) {
        edits = host.edits;
        let kept = 0;
        for (let i = head; i < due.length; i++) {
          const item = due[i] as Due<I, O>;
          if (this.stillDue(item, now, prev)) due[kept++] = item;
        }
        head = 0;
        due.length = kept;
        ordered = false;
      }
      if (!ordered) {
        due.sort((a, b) => a.time - b.time);
        ordered = true;
      }
      const d = due[head++];
      if (d === undefined || d.into.has(d.key)) continue;
      const lateBy = d.time < now ? now - d.time : 0;
      if (lateBy > late) continue;
      const at = est + (d.time - now);
      const immediate = (lateBy > 0 && d.again !== true) || at < c;
      const when = immediate ? c : at;
      const booking: Booking<I, O> = {
        time: d.time,
        voice: d.voice,
        jumps: d.voice?.jumps ?? 0,
        at,
        when,
        immediate,
        taken: undefined,
        item: d.item,
        played: false,
        failed: null,
        past: d.time <= now,
      };
      d.into.set(d.key, booking);
      try {
        const taken = this.opts.take(d.item, when, immediate ? lateBy : 0);
        if (taken !== undefined) booking.taken = taken;
      } catch (err) {
        booking.played = true;
        if (d.time > now) booking.failed = d.voice?.ref ?? null;
        throwLater(err);
      }
      // A take that canceled the booker or sought the mix ended this batch, and what it booked ahead
      // goes with the rest.
      if (this.epoch !== epoch) {
        if (!playedBy(booking, this.reads)) retract(booking);
        return;
      }
    }
  }

  /**
   * Whether an item found ahead is still to be taken this sync, put at the time it falls at now. One
   * that left the window, or that its voice was sought past, is left for a later sync to find.
   */
  private stillDue(d: Due<I, O>, now: number, prev: number): boolean {
    const { voice, track } = d;
    // Only a rebase moves an announced mark, at the next sync.
    if (voice === null || d.again === true) return true;
    let time: number | undefined;
    let elapsed = 0;
    if (track === undefined) time = this.host.markAt(voice, (d.item as Marked).mark as MarkName);
    else {
      const { hit, pass } = d.item as BookedHit<unknown, I>;
      const hits = voice.spec.hits as readonly Hit[];
      elapsed = passStart(pass, voice.duration) + (hits[hit] as Hit).at;
      const since = d.since ?? (d.time <= now ? prev : undefined);
      time = this.timeOfHit(voice, hits, pass, hit, this.host.endOf(voice), since);
    }
    if (
      time !== undefined &&
      time <= now + this.opts.ahead &&
      (time > now || voice.jumps === d.jumps)
    ) {
      if (d.time <= now && voice.jumps === d.jumps && time <= now) return true;
      if (time !== d.time) {
        d.time = time;
        d.item = { ...d.item, timestamp: time };
      }
      d.jumps = voice.jumps;
      return true;
    }
    if (track !== undefined) track.seenTo = Math.min(track.seenTo, shortOf(elapsed));
    return false;
  }

  /** Whether the ticker still needs to reach a bookable item outside the filled window. */
  pending(): boolean {
    const host = this.host;
    const now = host.timestamp;
    if (host.marks(now, Infinity).some((m) => this.wants(m) && !this.marked.has(keyOf(m))))
      return true;
    for (const voice of host.voices) {
      const hits = voice.spec.hits;
      if (hits === undefined || !this.fits(voice.spec.score, voice.spec.tags ?? none)) continue;
      const track = this.tracks.get(voice);
      let seen = track?.jumps === voice.jumps ? track.seenTo : Number.NEGATIVE_INFINITY;
      const turning = !runsOn(voice);
      if (turning) seen = Math.max(seen, shortOf(lowestAhead(voice, host.now)));
      const end = host.endOf(voice);
      const d = voice.duration;
      for (let i = 0; i < hits.length; i++) {
        const hit = hits[i] as Hit;
        const passed = d > 0 && Number.isFinite(d);
        let pass = passed ? Math.max(0, Math.floor((seen - hit.at) / d) + 1) : 0;
        if (passed) while (track?.booked.has(pass * hits.length + i)) pass++;
        else if (track?.booked.has(i)) continue;
        if (!(passStart(pass, d) + hit.at > seen)) continue;
        const time = this.timeOfHit(voice, hits, pass, i, end, turning ? host.now : undefined);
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
    this.readOutside();
    this.retractAhead();
    this.marked.clear();
    this.tracks.clear();
    this.host.unhook(this);
  }

  /**
   * The mix was sought to `host.now`, back or ahead: what has yet to play is canceled, and
   * everything after that moment is booked as the mix reaches it.
   */
  sought(): void {
    if (this.canceled) return;
    const epoch = ++this.epoch;
    this.readOutside();
    if (this.epoch !== epoch) return;
    this.retractAhead();
    if (this.epoch !== epoch) return;
    this.marked.clear();
    this.tracks.clear();
    const host = this.host;
    this.floor = host.timestamp - host.offset;
    this.floorId = host.nextId;
    this.scannedTo = this.floor;
    this.scannedId = this.floorId;
    host.unretire();
    this.prev = host.seekTime;
    for (const voice of host.voices) {
      if (voice.state === 'done') continue;
      const t = this.track(voice);
      if (t !== undefined) this.countFrom(t, voice, host.seekTime);
    }
  }

  /** Counts a voice's hits from where a seek put its clock at mix time `at`. */
  private countFrom(t: Track<I, O>, voice: Voice<I, O>, at: number): void {
    t.seenTo = playedTo(voice, at);
    t.turned = !runsOn(voice);
  }

  /** Reads the outside clock between syncs; one that fails leaves its last reading to go by. */
  private readOutside(): void {
    try {
      const read = this.opts.clock();
      if (Number.isFinite(read)) this.reads = read;
    } catch {
      // Teardown goes on without it.
    }
  }

  /** Retracts every booking the outside clock has yet to play. */
  private retractAhead(): void {
    const { reads } = this;
    for (const b of this.marked.values()) if (!playedBy(b, reads)) retract(b);
    for (const t of this.tracks.values())
      for (const b of t.booked.values()) if (!playedBy(b, reads)) retract(b);
  }

  /**
   * Whether it has looked at an announced mark once it was past: by number too, since one can be
   * announced at a time already scanned.
   */
  get scannedThroughTime(): number {
    return this.scannedTo;
  }

  get scannedBeforeOrder(): number {
    return this.scannedId;
  }

  /** How late, host ms, an item first seen past may be and still be taken. */
  get late(): number {
    return this.opts.late;
  }

  at(timestamp: number): number {
    return this.est + (timestamp - this.last);
  }

  /** Whether a standing booking now falls at host time `time` within `RETIME_MS`. */
  private stands(b: Booking<I, O>, time: number | undefined): boolean {
    if (time === undefined || !Number.isFinite(time)) return false;
    return Math.abs(this.est + (time - this.last) - b.at) <= RETIME_MS;
  }

  /**
   * Takes again a booking the mix has passed and the outside clock has yet to play, where that clock
   * has jumped since, as a suspended one has. One moved by jitter alone is due and stays queued, and so
   * does one too late to be taken. Returns whether it does.
   */
  private retake(
    due: Due<I, O>[],
    into: Due<I, O>['into'],
    key: number | string,
    b: Booking<I, O>,
  ): boolean {
    if (b.immediate) return false;
    const moved = Math.abs(this.at(b.time) - b.at);
    if (moved <= RESYNC_MS || this.last - b.time > this.opts.late) return false;
    into.delete(key);
    retract(b);
    const { time, voice, jumps } = b;
    due.push({ time, item: { ...b.item, timestamp: time }, into, key, voice, jumps, again: true });
    return true;
  }

  /** Whether a played booking still falls where it did, as where a voice cued with a `seek` starts. */
  private unmoved(b: Booking<I, O>, time: number | undefined): boolean {
    return time !== undefined && Math.abs(time - b.time) <= RETIME_MS;
  }

  /** Records the latest voice jump and reports a seek that could move a queued crossing. */
  private afterSeek(b: Booking<I, O>): boolean {
    const { voice } = b;
    if (voice === null || b.jumps === voice.jumps) return false;
    b.jumps = voice.jumps;
    return voice.state !== 'pending';
  }

  /**
   * Whether a seek of its voice has it reach a played mark again, now at host time `at`: a mark the seek
   * did not move, or put behind the last sync, is not reached again, nor is one of a voice yet to start,
   * whose clock jumps as its start moves.
   */
  private comesAgain(b: Booking<I, O>, at: number): boolean {
    const { voice } = b;
    if (voice === null || b.failed !== null || b.jumps === voice.jumps) return false;
    b.jumps = voice.jumps;
    return voice.state !== 'pending' && at > this.was && !(Math.abs(at - b.time) <= RETIME_MS);
  }

  private fits(score: string | undefined, tags: readonly string[]): boolean {
    const { tag, score: wants } = this.opts;
    return (wants === undefined || score === wants) && (tag === undefined || tags.includes(tag));
  }

  /** Whether a mark is one it books, and not one from before the last seek of the mix. */
  private wants(m: Listed): boolean {
    if (m.order < this.floorId && m.timestamp - this.host.offset <= this.floor) return false;
    return this.fits(m.score, m.tags);
  }

  private marks(due: Due<I, O>[], now: number, epoch: number): void {
    const host = this.host;
    const listed = host.marks(now - this.opts.late, now + this.opts.ahead);
    this.scannedTo = now - host.offset;
    this.scannedId = host.nextId;
    const marked = this.marked;
    const seen = new Set<number | string>();
    for (const m of listed) {
      if (!this.wants(m)) continue;
      const key = keyOf(m);
      seen.add(key);
      const b = marked.get(key);
      if (b !== undefined) {
        const played = playedBy(b, this.reads);
        const moved = !played && b.past && this.afterSeek(b);
        if (moved && m.timestamp <= this.was) continue;
        if (!moved && (!played || !this.comesAgain(b, m.timestamp))) {
          if (played || this.stands(b, m.timestamp)) {
            b.time = m.timestamp;
            b.past = b.time <= now;
            if (b.voice !== null) b.jumps = b.voice.jumps;
            continue;
          }
          if (m.timestamp <= now && Math.abs(m.timestamp - b.time) <= RETIME_MS) {
            b.time = m.timestamp;
            b.past = true;
            this.retake(due, marked, key, b);
            if (this.epoch !== epoch) return;
            continue;
          }
        }
        marked.delete(key);
        if (!played) retract(b);
        if (this.epoch !== epoch) return;
      }
      const { order: _, ...item } = m;
      const voice = m.voice === undefined ? null : host.voiceOf(m.voice);
      const jumps = voice === null ? 0 : voice.jumps;
      due.push({ time: m.timestamp, item, into: marked, key, voice, jumps });
    }
    for (const [key, b] of marked) {
      if (seen.has(key)) continue;
      // Only a voice's mark moves, and it may come back into the window while the voice is here.
      if (b.failed !== null) {
        if (b.failed.voice === null) marked.delete(key);
        continue;
      }
      const played = playedBy(b, this.reads);
      if (b.past) {
        if (played) marked.delete(key);
        else if (
          b.voice !== null &&
          this.afterSeek(b) &&
          host.markAt(b.voice, (b.item as Marked).mark as MarkName) > this.was
        ) {
          marked.delete(key);
          retract(b);
        } else this.retake(due, marked, key, b);
      } else {
        const { voice } = b;
        const at =
          voice === null ? b.time : host.markAt(voice, (b.item as Marked).mark as MarkName);
        if (played) {
          // Played before the mix reached it and moved since, it is kept while the mix may yet reach it,
          // so as not to be taken again.
          if (at <= now || voice?.state === 'done' || this.comesAgain(b, at)) marked.delete(key);
          else b.time = at;
        } else if (b.time <= now && Math.abs(at - b.time) <= RETIME_MS) {
          b.time = at;
          b.past = true;
          this.retake(due, marked, key, b);
        } else {
          marked.delete(key);
          retract(b);
        }
      }
      if (this.epoch !== epoch) return;
    }
  }

  private hits(due: Due<I, O>[], now: number, prev: number, epoch: number): void {
    const host = this.host;
    const round = this.round;
    const { ahead, late } = this.opts;
    const hiAt = host.reachesThrough(now + ahead);
    const loAt = Number.isFinite(late) ? host.readingAt(now - late) : Number.NEGATIVE_INFINITY;
    this.loAt = loAt;
    for (const voice of host.voices) {
      if (voice.state === 'done') continue;
      const t = this.track(voice);
      if (t === undefined) continue;
      this.scan(due, voice, t, now, prev, hiAt, loAt, epoch);
      if (this.epoch !== epoch) return;
      t.met = round;
    }
    // A voice that left since the last sync is scanned once more, up to where it left, so a stalled
    // frame takes the hits it played before it went late. Its track goes once the outside clock has played them.
    for (const voice of host.retired) {
      const t = this.track(voice);
      if (t === undefined) continue;
      this.scan(due, voice, t, now, prev, hiAt, loAt, epoch);
      if (this.epoch !== epoch) return;
      t.met = round;
    }
    for (const [voice, t] of this.tracks) {
      if (t.met === round) continue;
      let again = false;
      for (const [key, b] of t.booked) {
        if (playedBy(b, this.reads)) t.booked.delete(key);
        else if (b.past) again = this.retake(due, t.booked, key, b) || again;
        else {
          t.booked.delete(key);
          retract(b);
        }
        if (this.epoch !== epoch) return;
      }
      if (t.booked.size === 0 && !again) this.tracks.delete(voice);
    }
  }

  /** The track of a voice with hits this booker books, made where it has none; undefined for none. */
  private track(voice: Voice<I, O>): Track<I, O> | undefined {
    const hits = voice.spec.hits;
    if (hits === undefined || hits.length === 0) return undefined;
    if (!this.fits(voice.spec.score, voice.spec.tags ?? none)) return undefined;
    let t = this.tracks.get(voice);
    if (t === undefined) {
      t = {
        seenTo: Number.NEGATIVE_INFINITY,
        turned: false,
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
    due: Due<I, O>[],
    voice: Voice<I, O>,
    t: Track<I, O>,
    now: number,
    prev: number,
    hiAt: number,
    loAt: number,
    epoch: number,
  ): void {
    const hits = voice.spec.hits as readonly Hit[];
    // A seek counts from where it put the clock: what it jumped over is not late.
    const jumped = t.jumps !== voice.jumps;
    if (jumped) {
      t.jumps = voice.jumps;
      this.countFrom(t, voice, prev);
    }
    const end = this.host.endOf(voice);
    const n = hits.length;
    for (const [key, b] of t.booked) {
      const pass = Math.floor(key / n);
      const i = key % n;
      const at = passStart(pass, voice.duration) + (hits[i] as Hit).at;
      const played = playedBy(b, this.reads);
      if (b.failed !== null) {
        // Behind the voice, the next pass over it is another to take.
        if (at <= voice.elapsedAt(this.host.now)) b.failed = null;
      } else if (
        (played || b.past) &&
        this.afterSeek(b) &&
        (played || at > voice.elapsedAt(prev)) &&
        !(played && this.unmoved(b, this.timeOfHit(voice, hits, pass, i, end, prev)))
      ) {
        // The voice can come to it again from where the seek put it. One yet to start jumps only as its
        // start moves.
        t.booked.delete(key);
        if (!played) retract(b);
      } else if (played) {
        // Kept until no rescan goes back to it.
        if (at <= t.seenTo && at <= voice.elapsedAt(prev)) t.booked.delete(key);
      } else {
        const time = b.past
          ? b.time
          : this.timeOfHit(voice, hits, pass, i, end, b.time <= now ? prev : undefined);
        if (time !== undefined && this.stands(b, time)) {
          b.time = time;
          b.past = time <= now;
        } else if (time !== undefined && time <= now && Math.abs(time - b.time) <= RETIME_MS) {
          b.time = time;
          b.past = true;
          this.retake(due, t.booked, key, b);
        } else {
          t.booked.delete(key);
          retract(b);
          // It is looked for again, and nothing before it, which may have played.
          t.seenTo = Math.min(t.seenTo, shortOf(at));
        }
      }
      if (this.epoch !== epoch) return;
    }
    const from = t.met === Number.NEGATIVE_INFINITY ? loAt : Math.max(loAt, prev);
    const steadyFrom = ranOnFrom(voice, from);
    const turns = !runsOn(voice) || (steadyFrom !== -Infinity && steadyFrom >= from);
    if (turns) t.turned = true;
    const { turned } = t;
    const bounds = turns ? clockBounds(voice, from, hiAt) : null;
    const hi = bounds?.hi ?? voice.elapsedAt(hiAt);
    if (!(hi > t.seenTo)) return;
    let lo = bounds?.lo ?? voice.elapsedAt(turned ? from : loAt);
    const least = lo;
    lo = Math.max(t.seenTo, lo);
    if (!(lo <= hi)) {
      t.seenTo = hi;
      return;
    }
    const until = now + this.opts.ahead;
    let left = false;
    const d = voice.duration;
    const passed = d > 0 && Number.isFinite(d);
    const last = passed ? Math.min(voice.passes - 1, Math.floor(hi / d)) : 0;
    for (let pass = passed ? Math.max(0, Math.floor(lo / d)) : 0; pass <= last; pass++) {
      for (let i = 0; i < n; i++) {
        const e = passStart(pass, d) + (hits[i] as Hit).at;
        if (!(e > t.seenTo && e <= hi) || (turned && e < least)) continue;
        const key = pass * n + i;
        if (t.booked.has(key)) continue;
        const seen = turned ? from : undefined;
        const time = this.timeOfHit(voice, hits, pass, i, end, seen);
        if (turned && !(time !== undefined && time <= until)) {
          left = true;
          continue;
        }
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
        const { jumps } = voice;
        due.push({ time, item, into: t.booked, key, voice, jumps, track: t, since: seen });
      }
    }
    // Left where it is as the clock runs back, or short of a hit it has yet to run forward over.
    if (turned && (left || !(least < hi && voice.elapsedAt(hiAt) === hi))) return;
    t.seenTo = hi;
    t.turned = false;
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
    // A clock that turns can read it twice, and a hit plays only as its voice runs forward.
    const t =
      runsOn(voice) && (since === undefined || (voice.stints === null && voice.owner === null))
        ? voice.timeAt(elapsed)
        : nextForward(voice, elapsed, shortOf(since ?? this.loAt));
    const stop = voice.state === 'done' ? Math.min(end ?? voice.doneAt, voice.doneAt) : end;
    if (!Number.isFinite(t) || (stop !== undefined && t >= stop)) return undefined;
    // What a seek put behind it before it started, its own or an owner's, it never plays.
    if (wasSought(voice)) {
      const opened = placedAt(voice);
      if (t <= opened + REACHED && elapsed < voice.elapsedAt(opened) - REACHED) return undefined;
    }
    return this.host.hostOf(t);
  }
}

/**
 * Whether the outside clock, reading `reads`, has played a booking: it plays them, so host time never
 * says. At its very time it is only about to. Once played it stays so, as that clock can go back.
 */
function playedBy(b: { when: number; played: boolean }, reads: number): boolean {
  if (b.when < reads) b.played = true;
  return b.played;
}

/** Cancels a booking's take, its throw put off so the scan or teardown under way goes on. */
function retract(b: { taken: Taken | undefined }): void {
  const taken = b.taken;
  b.taken = undefined;
  try {
    taken?.cancel();
  } catch (err) {
    throwLater(err);
  }
}
