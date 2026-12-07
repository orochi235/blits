import { Frames } from '../../history/frames.js';
import { Pager, pageTransport, prepare } from '../../history/paging.js';
import { seek } from '../../history/seek/seek.js';
import { listen } from '../../history/tape/onseek.js';
import { projectAll } from '../../history/tape/project.js';
import { madeTo, record, replay, tapeOf } from '../../history/tape/tape.js';
import { hostOf, listedAll, readingAt } from '../../marks/marks.js';
import { type ScoreHolders, scoredDrop, scoredJoin } from '../../marks/scored.js';
import { gave, historyFor } from '../../mix/debug/watch.js';
import type { Mixer } from '../../mix/mixer.js';
import { move, nextFrame, waits } from '../../mix/move.js';
import { letGo } from '../../voice/stagger/strays.js';
import {
  type Clock,
  clampTime,
  elapsedWith,
  ended,
  rampOf,
  rampTime,
  rateWith,
  rebaseWith,
  retime,
  timeWith,
} from '../clock.js';
import { pin } from '../place.js';
import { dozing } from './doze.js';
import { Pace } from './pace.js';
import { above, HELD, Stamps } from './stamps.js';
import { throwLater } from './ticker.js';

/** How far the tape's reach moves before it is pruned again, ms of mix time. */
const TAPE_STEP_MS = 1000;

import type {
  Marked,
  Mix,
  MixOptions,
  Sought,
  Tape,
  Transport as TransportApi,
  TransportOptions,
  TransportProjection,
} from '../../../types.js';

/**
 * A mark the host announced on a score: `at` in host time, so the rate never moves one, and NaN
 * until the next sync for one announced as now before any sync.
 */
export interface Announced {
  name: string;
  score: string | undefined;
  tags: readonly string[];
  at: number;
  order: number;
  /** The frame it was announced in, for a read back to know what was known. */
  seq: number;
  /** The slot of the mix that announced it, -1 for the transport; only it sees an unnamed score. */
  slot: number;
  /** That mix's name, for `Marked.mix`. */
  mix: string | undefined;
  /**
   * Its mix time, fixed when a store takes the clocks before it out of memory, which reading `at`
   * through the clocks left would misplace: see `markAt`.
   */
  t?: number;
}

type Member = Mixer<unknown, unknown>;

/**
 * One frame on the transport: its number, the mix time it stood at and the host time it was made
 * at. Rate 0 holds mix time still across frames, so only the number tells two of them apart.
 */
export interface Frame {
  seq: number;
  at: number;
  u: number;
  /** The stamp of the last call the tape had made when the frame began; NaN where not known. */
  k: number;
}

/**
 * The clock its mixes play on: host time less what `rebase` took out, at the rate its `pace`
 * sets, moved by `sync` and `seek`, and the tape of calls a seek plays again. A mix made alone
 * gets one holding only itself.
 */
export class Transport implements TransportApi {
  /** The mixes on it, in the order they joined. */
  members: Member[] = [];
  /** Under history, mixes dropped while a seek back may still reach them, by when. */
  dropped: { mix: Member; at: number; seq: number }[] = [];
  /** Numbers the mixes as they join, for their order and for whose unnamed score a mark is on. */
  slots = 0;
  holders: ScoreHolders = new Map();
  private wakeFns: (() => void)[] = [];
  /** Whether it has woken since the last sync, so it wakes once. */
  private woken = false;
  /** The mix clock at the last sync or seek. */
  now = Number.NaN;
  /**
   * The number of the frame being played: each sync and seek begins one, and so does each host
   * time the tape plays calls again at.
   */
  seq = 0;
  /** Under history, the frames a seek or read back may reach, oldest first. */
  frames = new Frames();
  /** Host time at the last sync: the host's timestamp less every gap `rebase` took out. */
  u = Number.NaN;
  offset = 0;
  /** Where the last seek back left from, so a seek ahead to the same mix time lands on the same host time. */
  left: { t: number; u: number } | null = null;
  /** The mix time of the first sync. */
  born = Number.NaN;
  /** The earliest mix time what history keeps in memory restores exactly. */
  floor = Number.NEGATIVE_INFINITY;
  last = Number.NaN;
  rebasing = false;
  /** The reach the tape was last pruned to. */
  taped = Number.NEGATIVE_INFINITY;
  /** The rate; null while it has never been set, when mix time is host time. */
  pace: Pace | null = null;
  /** A debugger holds the clock at rate 0, so mix time stands still however host time runs. */
  heldStill = false;
  /** The latest mix time a voice any mix on it let go of from `gone` had left at. */
  forgotTo = Number.NEGATIVE_INFINITY;
  /**
   * The latest mix time a host changed a mix on it, or a voice or a subject left one: without
   * history, the earliest time a read back still finds the mixes as they stand now.
   */
  settled = Number.NEGATIVE_INFINITY;

  /** Records a change or a leaving at the mix time now; before the first sync, nothing. */
  settle(): void {
    if (this.now > this.settled) this.settled = this.now;
  }
  /** The frame the rate was first set in, which a seek or read back to before it finds unset. */
  pacedSeq = Number.POSITIVE_INFINITY;
  /**
   * On a read ahead's own transport, the retargets and pushes its tape's calls made, which
   * `reading.ahead` hands the motion patches while it reads.
   */
  ahead = new Map<object, Map<unknown, unknown[]>>();
  /**
   * While the host runs the mix by a rate below 0, or back toward the live edge from one: mix time
   * as a function of `wall`, the host ms counted since, less what `rebase` took out. Each sync
   * seeks there, so the mixes show what they showed when they played through it. Null otherwise.
   */
  drive: { clock: Clock; wall: number } | null = null;
  /** True while a sync seeks by `drive`, so the seek leaves the drive's clock where it is. */
  driving = false;
  /** True while the tape makes a recorded call again, so it is not recorded twice. */
  replaying = false;
  announced: Announced[] = [];
  /** Numbers voices and announced marks across every member, in the order they were made. */
  nextId = 1;
  /**
   * While a recorded call is made again: where the numbers it took the first time end, and the
   * next one past every number taken since, which it goes on from should it take more this time.
   */
  idsTo = Number.NaN;
  idsTop = Number.NaN;
  readonly tape: Tape | undefined;
  /** With a history store, what left memory for it; null without one. */
  readonly pager: Pager | null;

  /**
   * `shared` for one the host made, whose mixes may not move it themselves; a mix made alone makes
   * one that is not.
   */
  /** Whether a seek ahead jumps there, the transport's `seek: 'jump'`, rather than plays there. */
  jumps = false;

  constructor(
    readonly history: MixOptions['history'],
    readonly shared: boolean,
  ) {
    this.tape = tapeOf(this);
    this.pager = history?.store === undefined ? null : new Pager(history.store);
  }

  /** Whether this is a projection's own transport, which records and seeks nothing. */
  get projecting(): boolean {
    return this.members.some((m) => m.projecting);
  }

  /** Takes a mix on, after every mix that joined before it; `slot` keeps one a seek puts back in place. */
  join(mix: Member, slot = this.slots++): void {
    mix.slot = slot;
    const i = this.members.findIndex((m) => m.slot > slot);
    if (i < 0) this.members.push(mix);
    else this.members.splice(i, 0, mix);
    scoredJoin(mix);
  }

  drop<I, O, H>(mix: Mix<I, O, H>): void {
    const m = mix as unknown as Member;
    const i = this.members.indexOf(m);
    if (i < 0) throw new Error(`blits: ${m.name ?? 'that mix'} is not on this transport`);
    this.members.splice(i, 1);
    scoredDrop(m);
    m.dropped = true;
    m.droppedAt = this.now;
    if (this.history !== undefined) {
      this.dropped.push({ mix: m, at: this.now, seq: this.seq });
      record(this, 'drop', (stage) => {
        const to = stage.mix(m);
        if (to !== undefined) stage.transport(this).drop(to as unknown as Mix<I, O, H>);
      });
    }
  }

  /** A seek back to frame `seq`: every mix dropped after it is back on, as it stood then. */
  undrop(seq: number): void {
    const back = this.dropped.filter((d) => d.seq > seq);
    if (back.length === 0) return;
    this.dropped = this.dropped.filter((d) => d.seq <= seq);
    for (const d of back) {
      d.mix.dropped = false;
      this.join(d.mix, d.mix.slot);
    }
  }

  seek(to: number | { readonly frame: number }): void {
    seek(this, to);
    // With no mix on it to stir, the transport itself was changed.
    if (this.members.length === 0) this.woke();
  }

  prepare(time: number): Promise<void> {
    return prepare(this, time);
  }

  announce(name: string, opts: { at?: number; score: string; tags?: readonly string[] }): void {
    if (opts?.score === undefined)
      throw new Error('blits: a transport announces on a named score, which every mix on it sees');
    announce(this, name, opts, -1, undefined);
  }

  marks(from: number, to: number): Marked[] {
    return listedAll(this, from, to).map(({ order: _, ...m }) => m);
  }

  project(at: number | { readonly frame: number }): TransportProjection {
    return projectAll(this, at);
  }

  get live(): boolean {
    return this.members.some((m) => m.live);
  }

  get inert(): boolean {
    // With no mix, the clock itself: stopped, with nothing changed since the last sync.
    if (this.members.length === 0) return !this.woken && this.rate === 0 && this.ramping === null;
    return this.members.every((m) => m.inert);
  }

  get ramping(): { to: number; left: number } | null {
    const d = this.dozedRamp;
    if (d !== null) return d.over > 0 ? { to: d.rate, left: d.over } : null;
    const drive = this.drive;
    if (drive !== null) return rampOf(drive.clock, drive.wall);
    return this.pace === null ? null : this.pace.rampAt(this.u);
  }

  onWake(fn: () => void): () => void {
    return listen(this.wakeFns, fn);
  }

  /** Who `onSeek` tells. */
  seekFns: ((s: Sought) => void)[] = [];
  /** How many seeks it has made, so telling one stops where a listener makes another. */
  seeks = 0;
  onSeek(fn: (s: Sought) => void): () => void {
    return listen(this.seekFns, fn);
  }

  /** A mix on it was changed outside a sync: wakes whoever sleeps on the transport, once. */
  woke(): void {
    if (this.woken) return;
    this.woken = true;
    for (const fn of [...this.wakeFns])
      try {
        fn();
      } catch (err) {
        throwLater(err);
      }
  }

  /**
   * How many host calls under way hold back `onWake`, so a listener hears of a call once it is
   * whole: recorded, and after a seek every mix put back.
   */
  hushed = 0;

  /** Ends a call `hushed` counted, telling the listeners of each mix it stirred. */
  unhush(): void {
    if (--this.hushed > 0) return;
    for (const m of this.members)
      if (m.unwoken) {
        m.unwoken = false;
        if (!m.syncing) m.wake();
      }
  }

  sync(timestamp: number): void {
    const members = this.members;
    for (const m of members) m.syncing = true;
    try {
      this.syncAt(timestamp);
    } finally {
      for (const m of members) m.syncing = false;
    }
    this.unheld();
  }

  /**
   * A rate or ramp the host asked for while a mix on it slept, made at the next sync instead, as a
   * call made between that sync and the frame's first read: the gap slept through counts at the
   * rate before it. Null with none waiting.
   */
  private dozedRamp: { rate: number; over: number } | null = null;

  /** Makes a rate or ramp asked for in a sleep, now: at a sync, or before a seek. */
  unheld(): void {
    const d = this.dozedRamp;
    if (d === null) return;
    this.dozedRamp = null;
    this.ramp(d.rate, d.over);
  }

  private syncAt(timestamp: number): void {
    if (!Number.isFinite(timestamp))
      throw new RangeError(
        `blits: sync was given ${timestamp}; it takes the host clock as a finite number`,
      );
    // A host clock that went back counts no time, as a rebase does, and reads on from there.
    if (timestamp < this.last) this.rebasing = true;
    if (this.drive !== null) {
      this.driven(timestamp);
      return;
    }
    const before = this.now;
    // A rebase carries `u` over the gap as it stands: worked out through the offset, it can land an
    // ulp behind, under where the mix was born. With a tape it steps `u` on by `HELD` while the
    // mix clock holds, as rate 0 would, so the tape tells calls in this frame from the last one's.
    const rebased = this.rebasing && !Number.isNaN(this.last);
    let u = this.hostAt(timestamp);
    if (rebased) {
      u = this.u;
      if (this.tape !== undefined && !this.projecting) {
        u = this.u + HELD;
        this.paced().hold(this.u, u, this.seq + 1);
      }
      this.offset = timestamp - u;
    }
    this.rebasing = false;
    this.last = timestamp;
    let pace = this.pace;
    let now = pace === null ? u : pace.sync(u);
    const later = u !== this.u;
    // With no host time gone by, the clock stands where it stood: a seek to a time finer than host
    // time holds would read back as its neighbor.
    if (!later && !Number.isNaN(this.now)) now = this.now;
    const still = later && now === this.now;
    this.u = u;
    if (Number.isNaN(this.born)) this.born = now;
    // Calls the host made before, played again where a seek went back past them; one may set the
    // rate, which moves where this sync lands.
    // A call played again at this sync's own host time began its frame, moved there before it.
    let begun = false;
    // Host time moving while the mix clock stands still lands what waits on host time or the host,
    // and so does the sync a rebase resumes on, which leaves both where they were.
    const lands = (later && pace !== null) || rebased;
    if (this.tape !== undefined && later) {
      const last = replay(
        this,
        (s) => (s.jump ? s.u - HELD : s.u) <= u + this.lag,
        this,
        undefined,
        lands,
      );
      if (this.lag !== 0) {
        u += this.lag;
        this.offset -= this.lag;
        this.lag = 0;
        this.u = u;
      }
      begun = last === u;
      pace = this.pace;
      now = pace === null ? u : pace.reading(u);
    }
    if (!begun) {
      this.tick(now);
      const moved = now !== this.now;
      for (const m of this.members) if (moved || (lands && waits(m))) move(m, now);
      // With no mix on it yet, its clock still moves, so one joining later starts from there.
      this.now = now;
    }
    if (!Number.isNaN(before) && this.now > before)
      for (const m of this.members) {
        const cap = m.opts.maxDt;
        m.played += cap !== undefined && this.now - before > cap ? cap : this.now - before;
      }
    const history = this.history;
    this.kept();
    const reach = this.keepsFrom();
    // In steps: the tape shifts every entry it keeps to let go of the oldest, and one a second
    // behind reach is never played again: those made before the frame a seek to reach lands in.
    // A store's reach has no end, and it keeps the tape whole.
    if (
      this.tape !== undefined &&
      history !== undefined &&
      Number.isFinite(reach) &&
      !(reach - this.taped < TAPE_STEP_MS)
    ) {
      const k = this.frames.at(reach)?.k;
      // The calls made by then are behind every seek; one ahead that shares the stamp stays.
      const next = this.tape.timestampAt(this.tape.undoDepth());
      const from = k === undefined || (next !== undefined && next <= k) ? k : above(k);
      if (from !== undefined) {
        this.tape.prune(from);
        this.stamps.prune(from);
      }
      this.taped = reach;
    }
    if (history !== undefined && this.dropped.length > 0)
      this.dropped = this.dropped.filter((d) => d.at >= reach);
    this.frames.shed(reach);
    pageTransport(this);
    this.woken = false;
    // It is a frame too, which asks every weight signal again, so one reading input follows it.
    if (still)
      for (const m of this.members) {
        m.frame = nextFrame();
        m.lanes?.refill();
      }
    for (const m of this.members) {
      const bookers = m.bookers;
      if (bookers !== null) for (const b of bookers) b.sync();
    }
  }

  /**
   * A sync under `drive`: seeks to where its clock reads, held at the earliest moment history
   * reaches. Once the clock runs forward at a steady rate with no recorded call left ahead, the
   * drive ends there and that rate becomes the mix's own, so syncs play on live.
   */
  private driven(timestamp: number): void {
    const drive = this.drive as { clock: Clock; wall: number };
    if (!this.rebasing && !Number.isNaN(this.last)) drive.wall += timestamp - this.last;
    this.rebasing = false;
    this.last = timestamp;
    this.woken = false;
    const clock = drive.clock;
    let t = clampTime(elapsedWith(clock, drive.wall));
    const floor = this.driveFloor;
    if (t < floor) {
      t = floor;
      drive.clock = { anchorNow: drive.wall, anchorElapsed: floor, rate: 0, ramp: null };
    }
    if (t !== this.now) {
      this.driving = true;
      try {
        seek(this, t);
      } finally {
        this.driving = false;
      }
    } else {
      // Held where it stands, a call the host made since the last frame begins a new one, numbered
      // so a seek back finds the frame before it as it showed. Ticking every sync would grow the
      // frame records without end while it stays held.
      if (this.members.some((m) => m.stirred)) {
        this.tick(t);
        for (const m of this.members) if (waits(m)) move(m, t);
      }
      for (const m of this.members) {
        m.frame = nextFrame();
        m.lanes?.refill();
      }
    }
    const c = drive.clock;
    const steady = ended(c, drive.wall);
    const rate = rateWith(c, drive.wall);
    if (steady && rate >= 0 && !this.callsAhead) {
      this.drive = null;
      // Its syncs moved the clock by seeks, if at all, so the host reads on from where it stands now.
      this.offset = this.last - this.u;
      // A ramp the mix's own clock has under way would carry on from here, so it is replaced too.
      if (rate !== this.pacedRate || (this.pace?.rampAt(this.u) ?? null) !== null)
        this.ramp(rate, 0);
    }
    for (const m of this.members) {
      const bookers = m.bookers;
      if (bookers !== null) for (const b of bookers) b.sync();
    }
  }

  /**
   * Moves the mix clock to `t` at once, a held step of host time on, its rate and any ramp running on
   * from there as they stood; answers the host time it lands at. A seek ahead the rate never carries
   * the mix to jumps this way.
   */
  jump(t: number): number {
    // With no tape there are no calls to tell apart, and a held step would swallow a host time finer.
    const u = this.tape === undefined ? this.u : this.u + HELD;
    this.paced().hold(this.u, u, this.seq + 1, t);
    return u;
  }

  /**
   * Makes the mix clock read exactly `t` at the host time it stands at, in the frame being played,
   * where a seek landed on a host time too coarse to say `t` or between two clocks a jump parted.
   */
  pin(t: number): void {
    const pace = this.pace;
    if (pace === null ? this.u === t : pace.reading(this.u) === t) return;
    this.paced().hold(this.u, this.u, this.seq, t);
  }

  /** Its pace, made where mix time has been host time until now. */
  private paced(): Pace {
    if (this.pace !== null) return this.pace;
    // A read ahead keeps every clock too: it moves once across calls a mix met frame by frame.
    const pace = new Pace(this.history !== undefined || this.projecting);
    this.pace = pace;
    this.pacedSeq = this.seq;
    // Until now mix time was host time, so a pending voice's start is the host time it was given.
    for (const m of this.members)
      for (const v of m.cued)
        if (v.state === 'pending' && !v.placing && v.owner === null && v.spec.start !== undefined)
          pin(m, v, v.start);
    return pace;
  }

  /** The rate the mix's own clock plays at, apart from any drive. */
  private get pacedRate(): number {
    return this.pace === null ? 1 : this.pace.rateAt(this.u);
  }

  /** Whether it is a clock alone, with no history and no mix: a rate below 0 runs that clock back. */
  private get bare(): boolean {
    return this.history === undefined && this.members.length === 0;
  }

  /** Whether the tape holds calls ahead of where the transport stands, after a seek back. */
  private get callsAhead(): boolean {
    const tape = this.tape;
    return (
      tape !== undefined && !this.projecting && tape.timestampAt(tape.undoDepth()) !== undefined
    );
  }

  /** Runs the mix by `drive` from now, at `rate`, reached over `over` host ms. */
  private steer(rate: number, over: number): void {
    if (this.history === undefined || this.tape === undefined)
      throw new RangeError(
        `blits: a mix's rate goes below 0 only under history with a tape, since running back replays what it showed; ${rate} was given`,
      );
    if (Number.isNaN(this.now))
      throw new Error('blits: a mix that has never synced has nothing to run back through');
    let drive = this.drive;
    if (drive === null) {
      const clock = { anchorNow: 0, anchorElapsed: this.now, rate: this.pacedRate, ramp: null };
      drive = { clock, wall: 0 };
      this.drive = drive;
    }
    retime(drive.clock, drive.wall, rate, over);
    for (const m of this.members) m.stir();
    this.woke();
  }

  /** A seek the host made while a drive runs: the drive runs on from where it landed. */
  sought(t: number): void {
    const drive = this.drive;
    if (drive === null || this.driving) return;
    // Re-anchored where it landed, with what is left of a ramp under way running on from there.
    const clock = { ...drive.clock };
    rebaseWith(clock, drive.wall);
    clock.anchorElapsed = t;
    drive.clock = clock;
  }

  /** Begins a frame at mix time `at` and the host time the transport stands at. */
  tick(at: number): void {
    const seq = ++this.seq;
    const history = this.history;
    if (history !== undefined)
      this.frames.push({ seq, at, u: this.u, k: madeTo(this.tape) }, history.ms);
    this.ticked = this.u;
    for (const m of this.members) {
      m.looked = false;
      if (m.unshown !== null) letGo(m, at);
    }
  }

  /**
   * The host ms the jumps a replay made again moved host time on by, as each did when the host
   * made it; the sync that played them reads its host clock that much later.
   */
  lag = 0;
  /** The host time the last frame began at; NaN before any. */
  ticked = Number.NaN;
  /** The stamps on its tape, and where each call was made. */
  readonly stamps = new Stamps();

  /**
   * Makes the mix clock read `t` at the host time it stands at, from the frame about to begin: a
   * call played again where a jump parted host time from mix time is made where it was made. Given
   * `from`, the clock holds from then to now first, as the jump being played again did.
   */
  fix(t: number, from = this.u): void {
    this.paced().hold(from, this.u, this.seq + 1, t);
  }

  /**
   * Under a drive from now on, read from mix time `t` at the rate and any ramp the host gave it,
   * `rate` and `ramp`: a seek that left the recorded run, with calls still ahead on the tape, plays
   * on by mix time until it has made them. A drive under way runs on.
   */
  driveFrom(t: number, rate: number, ramp: { to: number; left: number } | null): void {
    if (this.drive !== null) return;
    const clock: Clock = { anchorNow: 0, anchorElapsed: t, rate, ramp: null };
    if (ramp !== null) retime(clock, 0, ramp.to, ramp.left);
    this.drive = { clock, wall: 0 };
  }

  /** The number for the next voice or announced mark. */
  takeId(): number {
    const id = this.nextId;
    this.nextId = id + 1 === this.idsTo ? this.idsTop : id + 1;
    return id;
  }

  rebase(): void {
    this.rebasing = true;
    this.settle();
  }

  /**
   * Moves `floor` past what the mix clock standing at `now` has let go of. With a store nothing is
   * let go: what leaves memory is paged, which moves it.
   */
  kept(): void {
    const history = this.history;
    if (history !== undefined && this.pager === null && this.now - history.ms > this.floor)
      this.floor = this.now - history.ms;
  }

  /** Whether history reaches back to mix time `t`, from memory. */
  reaches(t: number): boolean {
    if (this.pager !== null) return t >= this.floor;
    return t >= this.floor && t >= this.now - (this.history?.ms ?? 0);
  }

  /**
   * The earliest mix time it keeps what no store pages, the tape, dropped mixes, rate changes and
   * announced marks among them: with a store, all of it, since the host bounds the tape.
   */
  keepsFrom(): number {
    return this.pager === null ? this.memoryFrom() : Number.NEGATIVE_INFINITY;
  }

  /** The earliest mix time memory holds, `ms` before now, whether or not a store pages the rest. */
  memoryFrom(): number {
    const history = this.history;
    return history === undefined ? Number.POSITIVE_INFINITY : this.now - history.ms;
  }

  get horizon(): number {
    if (this.history === undefined)
      return this.members.length === 0 && !Number.isNaN(this.now)
        ? Number.NEGATIVE_INFINITY
        : Number.NaN;
    const first = this.frames.first?.at ?? Number.NaN;
    const memory = this.pager === null ? this.memoryFrom() : Number.NEGATIVE_INFINITY;
    return Math.max(this.born, this.floor, memory, first);
  }

  get timestamp(): number {
    return this.last;
  }

  time(timestamp: number): number {
    const drive = this.drive;
    if (drive === null) {
      const u = this.hostAt(timestamp);
      return u === this.u ? this.now : readingAt(this, u);
    }
    // The host time since the last sync first: added to `wall` alone, it could vanish below an ulp.
    const t = clampTime(elapsedWith(drive.clock, drive.wall + (timestamp - this.last)));
    const floor = this.driveFloor;
    return t < floor ? floor : t;
  }

  /**
   * Host time at the host's `timestamp`: its timestamp less the offset, never behind where host time
   * stands, and exactly there at the last sync's own timestamp. The offset is a difference, and
   * taking it back can land an ulp either side.
   */
  private hostAt(timestamp: number): number {
    if (timestamp === this.last) return this.u;
    const u = timestamp - this.offset;
    return u < this.u ? this.u : u;
  }

  /** The earliest mix time a drive runs back to: where history reaches, held there. */
  private get driveFloor(): number {
    const first = this.pager === null ? (this.frames.first?.at ?? this.born) : this.born;
    return Math.max(this.born, this.floor, first);
  }

  when(time: number): number {
    const drive = this.drive;
    if (drive === null) return hostOf(this, time);
    const c = { ...drive.clock };
    rebaseWith(c, drive.wall);
    // Behind, the clock is read as its mirror, which runs forward wherever it runs back.
    const at = time < c.anchorElapsed ? timeWith(mirror(c), -time) : timeWith(c, time);
    return at + this.last - drive.wall;
  }

  get rate(): number {
    const d = this.dozedRamp;
    if (d !== null && d.over === 0) return d.rate;
    const drive = this.drive;
    return drive === null ? this.pacedRate : rateWith(drive.clock, drive.wall);
  }

  set rate(r: number) {
    this.ramp(r, 0);
  }

  ramp(rate: number, over: number): void {
    if (!Number.isFinite(rate))
      throw new RangeError(`blits: a mix's rate is a finite number, not ${rate}`);
    rampTime(over);
    if (!this.replaying && !this.projecting && this.members.some(dozing)) {
      this.dozedRamp = { rate, over };
      for (const m of this.members) m.stir();
      return;
    }
    // A call the tape plays again sets the rate it recorded; a drive is the host's, never taped. A
    // rate set while recorded calls lie ahead drives too, so it plays them on rather than cutting them.
    if (!this.replaying && !this.bare && (rate < 0 || this.drive !== null || this.callsAhead)) {
      this.steer(rate, over);
      return;
    }
    const reach = this.history === undefined ? Number.NEGATIVE_INFINITY : this.keepsFrom();
    this.paced().change(this.u, rate, over, reach, this.seq);
    this.hushed++;
    try {
      for (const m of this.members) m.stir();
      record(this, 'rate', (stage) => stage.transport(this).ramp(rate, over));
    } finally {
      this.unhush();
    }
    if (this.members.length === 0) this.woke();
  }
}

/** A clock reading the negative of `c` at every moment. */
function mirror(c: Clock): Clock {
  const r = c.ramp;
  return {
    anchorNow: c.anchorNow,
    anchorElapsed: -c.anchorElapsed,
    rate: -c.rate,
    ramp: r === null ? null : { from: -r.from, to: -r.to, over: r.over },
  };
}

/** Puts a mark on a score: one the transport announced, or a mix on it, `slot`. */
export function announce(
  transport: Transport,
  name: string,
  opts: { at?: number; score?: string; tags?: readonly string[] },
  slot: number,
  mix: string | undefined,
): void {
  const at = opts.at !== undefined ? opts.at - transport.offset : transport.u;
  const mark: Announced = {
    name,
    score: opts.score,
    tags: opts.tags ?? [],
    at,
    order: transport.takeId(),
    seq: transport.seq,
    slot,
    mix,
  };
  transport.announced.push(mark);
  transport.settle();
  record(transport, 'announce', (stage) => {
    const to = stage.transport(transport);
    to.announced.push({ ...mark, seq: to.seq });
  });
}

/**
 * Makes a transport several mixes can share, each made with `transport` in its options.
 *
 * @category mix
 */
export function transport(opts: TransportOptions = {}): TransportApi {
  const { history, added } = historyFor(opts);
  const t = new Transport(history, true);
  t.jumps = opts.seek === 'jump';
  if (added) gave(t);
  return t;
}
