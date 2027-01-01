import { refuse } from '../../../refuse.js';
import { checkedCatchUp } from '../../fold/catch-up.js';
import { Frames } from '../../history/frames.js';
import { hasLeavings } from '../../history/leave-expiry.js';
import { Pager, pageTransport, prepare } from '../../history/paging.js';
import { clockOf } from '../../history/seek/cut.js';
import type { SeekEffects } from '../../history/seek/effects.js';
import { seek } from '../../history/seek/entry.js';
import type { PlaceGroup } from '../../history/seek/places.js';
import type { Store } from '../../history/seek/store.js';
import { listen } from '../../history/tape/onseek.js';
import type { Outstanding } from '../../history/tape/outstanding.js';
import { projectAll } from '../../history/tape/project.js';
import { type BranchAhead, forkEnded } from '../../history/tape/stagger-branches.js';
import {
  calling,
  deferHeldCall,
  forkStaggers,
  madeTo,
  nextStamp,
  pruneTape,
  type ReadStop,
  record,
  replay,
  replayingTape,
  replayPosition,
  tapeOf,
} from '../../history/tape/tape.js';
import type { AheadRuns } from '../../history/then.js';
import { listedAll } from '../../marks/listed.js';
import { hostOf, readingAt } from '../../marks/marks.js';
import { type ScoreHolders, scoredJoin } from '../../marks/scored.js';
import { gave, historyFor } from '../../mix/debug/watch.js';
import { advances, landsWaiting, moveEach } from '../../mix/each.js';
import type { Mixer } from '../../mix/mixer.js';
import { forget, forgetHeld, latestFrame, sweepFiled } from '../../mix/move.js';
import { refuseInAnyRead } from '../../mix/refuse.js';
import { standStill } from '../../mix/touch.js';
import { timeRounding } from '../../trace/trace-time.js';
import { expireReleased } from '../../voice/gone/lives.js';
import { Parked } from '../../voice/phase.js';
import { sweepCutMeetings } from '../../voice/records/held.js';
import { pruneStaggers } from '../../voice/stagger/ledger.js';
import { letGo } from '../../voice/stagger/strays.js';
import {
  type Clock,
  checkHostTime,
  clampTime,
  elapsedWith,
  rampOf,
  rampTime,
  rateWith,
  rebaseWith,
  restsBefore,
  retime,
} from '../clock.js';
import { checkGrid, GridLine } from '../grid.js';
import { commitGrids, nextFrameOn, setGrid, tickerNext } from '../grid-set.js';
import { leavesAt } from '../map.js';
import { pinVoice } from '../place.js';
import { type Announced, announce, keptMarks, landAnnounced } from './announce.js';
import { dozing } from './doze.js';
import {
  type Drive,
  driveFloor,
  driven,
  drivenWhen,
  driveOn,
  floorCrossing,
  heldCallAt,
  logRun,
  steer,
  steerable,
} from './drive.js';
import { joinedHere, latestOf, noteJoin, playingFrom, takeOff } from './joined.js';
import { Pace } from './pace.js';
import { above, held, jumpFrom, Stamps } from './stamps.js';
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

const groupDrives = new WeakMap<NonNullable<Transport['drive']>, object>();

type Member = Mixer<unknown, unknown>;
const joinedIn = new WeakMap<Member, number>();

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
  /** The stamp at its end, present once a following frame began. */
  end?: number;
  /** Set where the sync that began it went on to a later one, so no host read could see it. */
  passed?: boolean;
}

/** What a debugger watching or holding a transport does with its syncs, and hears of its frames. */
export interface Debugging {
  readonly stoppingVisit: number;
  readonly held: {
    lineAt(timestamp: number): number;
    deadline(at: number, line: number, timestamp: number): number;
  } | null;
  /** Takes a sync the transport has accepted, and calls `syncChecked` for it. */
  sync(timestamp: number): void;
  /** Hands watchers the frame before `move`, a seek or step, and counts all `move` does as one frame. */
  frame(move: () => void): void;
  /**
   * The mixes have moved into a new frame, before any host callback made in it. `back` is the frame a
   * seek went back to, whose future is let go.
   */
  begins(back?: number): void;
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
  /** Separates the calls on either side of a drop in the same frame. */
  dropOrder = 0;
  dropped: {
    mix: Member;
    at: number;
    joined: number;
    seq: number;
    before: number;
    order: number;
    grids: ReadonlyMap<number, Member['grids']>;
    stamp: number | undefined;
    group: PlaceGroup | undefined;
  }[] = [];
  /** The last interior frame cut the drop list was checked against. */
  private dropCuts = -1;
  /** On a dropped mix's stopped copy, the slots of the mixes on the transport at the drop; else null. */
  heard: ReadonlySet<number> | null = null;
  /**
   * On a dropped mix's stopped copy, the `order` of each announced mark only the store had at the
   * drop; else null. With its own `announced`, these are all the marks it heard.
   */
  stored: ReadonlySet<number> | null = null;
  /** The voices its seeks have parked, until the tape cues them again or no longer will. */
  readonly parked = new Parked();
  /** Numbers the mixes as they join, for their order and for whose unnamed score a mark is on. */
  slots = 0;
  holders: ScoreHolders = new Map();
  /** Who `onWake` tells. */
  wakeFns: (() => void)[] = [];
  /** Transport listeners captured by an in-progress mix wake. */
  waking: readonly (() => void)[] | null = null;
  /** Whether it has woken since the last sync, so it wakes once. */
  woken = false;
  /** The mix clock at the last sync or seek. */
  now = Number.NaN;
  /** Earliest sampling time while a shared frame is being placed and visited. */
  askingAt: number | undefined;
  /**
   * The number of the frame being played: each sync and seek begins one, and so does each host
   * time the tape plays calls again at.
   */
  seq = 0;
  /** Under history, the frames a seek or read back may reach, oldest first. */
  frames = new Frames();
  private meetingCuts = 0;
  /** Host time at the last sync: the host's timestamp less every gap `rebase` took out. */
  u = Number.NaN;
  offset = 0;
  /** Where the last seek back left from, so a seek ahead to the same mix time lands on the same host time. */
  left: { t: number; u: number } | null = null;
  /** The mix time of the first sync. */
  born = Number.NaN;
  /** The earliest mix time what history keeps in memory restores exactly. */
  floor = Number.NEGATIVE_INFINITY;
  /** The timestamp of the last sync, the held clock's own while a debugger holds it. */
  last = Number.NaN;
  /** The host's own timestamp at its last sync, which a debugger's hold leaves out of `last`. */
  hostLast = Number.NaN;
  rebasing = false;
  groupedRebase = false;
  replayRebaseGap = 0;
  /** The recorded resume frame whose gap has been charged on this run. */
  replayRebaseSeq = Number.NaN;
  /** The reach the tape was last pruned to. */
  taped = Number.NEGATIVE_INFINITY;
  private tapedFrame = Number.NEGATIVE_INFINITY;
  /** Its grid settings, which every mix on it samples by; null until it has one. */
  grids: GridLine | null = null;
  /** Whether a grid the host set after a seek back stands over the tape's: see `GridLine.hold`. */
  gridsHeld = false;
  /** The rate; null while it has never been set, when mix time is host time. */
  pace: Pace | null = null;
  /** Takes the host's syncs while a debugger watches a mix on it or holds it; null otherwise. */
  debug: Debugging | null = null;
  /** The frame visit, including visits begun with no debugger attached. */
  visit = 0;
  /** A debugger holds the clock at rate 0, so mix time stands still however host time runs. */
  heldStill = false;
  /** The latest mix time a voice any mix on it let go of from `gone` had left at. */
  forgotTo = Number.NEGATIVE_INFINITY;
  /**
   * The latest mix time a host changed a mix on it, or a voice or a subject left one: without
   * history, the earliest time a read back still finds the mixes as they stand now.
   */
  settled = Number.NEGATIVE_INFINITY;

  /** Changes that can invalidate times already queued by a booker. */
  edits = 0;

  /** Records a change or a leaving at the mix time now; before the first sync, nothing. */
  settle(): void {
    this.edits++;
    if (this.now > this.settled) this.settled = this.now;
  }
  /** The frame the rate was first set in, which a seek or read back to before it finds unset. */
  pacedSeq = Number.POSITIVE_INFINITY;
  /**
   * On a read ahead's own transport, the retargets and pushes its tape's calls made, which
   * `reading.ahead` hands the motion patches while it reads.
   */
  ahead = new Map<object, Map<unknown, unknown[]>>();
  aheadRuns: AheadRuns | null = null;
  projectedCall = Number.NEGATIVE_INFINITY;
  /**
   * While the host runs the mix by a rate below 0, or back toward the live edge from one: mix time
   * as a function of `wall`, the host ms counted since, less what `rebase` took out. Each sync
   * seeks there, so the mixes show what they showed when they played through it. Null otherwise.
   */
  drive: Drive | null = null;
  /** The projections a drop has to have answer first; null where none may be outstanding. */
  outstanding: Outstanding | null = null;
  /** Stagger answers reserved by a history-free trace, scoped to the current frame. */
  traceStaggers: WeakMap<object, Store<unknown, number>> | null = null;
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
  /** How a voice on it catches a subject up where neither the voice nor its mix says. */
  catchUp: TransportOptions['catchUp'];

  /**
   * What it was made with, which its tape and pager are built from and every mix on it reads. Its
   * `ms` answers `lengthMs`, which `historyMs` sets.
   */
  readonly history: TransportApi['history'];
  private lengthMs = Number.NaN;
  /** On a read's own transport, the live one's frames, which a voice that catches up by them steps through. */
  past: Frames | null = null;

  constructor(
    history: MixOptions['history'],
    readonly shared: boolean,
  ) {
    if (history !== undefined) this.lengthMs = checkedLength(history.ms);
    this.history = asMade(history, () => this.lengthMs);
    this.tape = tapeOf(this);
    const store = this.history?.store;
    this.pager = store === undefined ? null : new Pager(store);
  }

  /** Whether this is a projection's own transport, which records and seeks nothing. */
  get projecting(): boolean {
    return this.members.some((m) => m.projecting);
  }

  /** Whether the mix in `slot` is on it, or was when a stopped copy stopped. */
  holds(slot: number): boolean {
    if (this.heard !== null) return this.heard.has(slot);
    // Asked of marks each frame, so with no closure made for it.
    for (const m of this.members) if (m.slot === slot) return true;
    return false;
  }

  /**
   * Whether the announced mark numbered `order`, which only the store or the transport's memory has,
   * is one this clock heard and does not hold. A stopped copy holds every other mark it heard, and
   * was never told of one announced after the drop.
   */
  lacks(order: number): boolean {
    return this.heard === null || this.stored?.has(order) === true;
  }

  /** On a stopped copy, whether the mark numbered `order` was announced before the drop. */
  knew(order: number): boolean {
    return this.lacks(order) || this.announced.some((a) => a.order === order);
  }

  /**
   * Whether an announced mark is still on it: a mix's leave with the mix, and one the transport
   * announced stays. A read back to before a mix's drop has the mix, and its marks, on again.
   */
  keeps(a: { readonly slot: number }): boolean {
    return a.slot < 0 || this.holds(a.slot);
  }

  /** Takes a mix on, after every mix that joined before it; `slot` keeps one a seek puts back in place. */
  join(mix: Member, slot?: number): void {
    if (this.bare) {
      const reverse = Math.min(this.rate, this.ramping?.to ?? 0);
      if (reverse < 0) steerable(this, reverse);
    }
    if (slot === undefined && this.history !== undefined) joinedIn.set(mix, this.seq);
    if (slot === undefined && this.syncing && this.replaying) {
      this.replayJoins ??= new Set();
      this.replayJoins.add(mix);
    }
    mix.slot = slot ?? noteJoin(this, mix) ?? this.slots++;
    const i = this.members.findIndex((m) => m.slot > mix.slot);
    if (i < 0) this.members.push(mix);
    else this.members.splice(i, 0, mix);
    scoredJoin(mix);
  }

  drop<I, O, H>(mix: Mix<I, O, H>): void {
    refuseInAnyRead(this.members, 'drop a mix');
    const m = mix as unknown as Member;
    const i = this.members.indexOf(m);
    if (i < 0) {
      // Dropped already, so a teardown that drops it again has nothing left to do.
      if (m.transport === this) return;
      throw new Error(`blits: ${m.name ?? 'that mix'} is not on this transport`);
    }
    // While the mix is still here, so the branch the drop leaves keeps the answers its voices gave.
    forkStaggers(this);
    try {
      this.dropAt(m, this.replaying ? this.u + this.offset - this.lag : this.last);
    } finally {
      forkEnded(this);
    }
    // Cancellation can call the transport, so the dropped state and its tape entry come first.
    this.unbook(m);
    if (this.members.length === 0 && (this.rate !== 0 || this.ramping !== null)) this.woke();
  }

  /** Takes `m` off, and records its drop where history can put it back. */
  private dropAt(m: Member, timestamp: number): void {
    const grids =
      this.history === undefined
        ? undefined
        : new Map(this.members.map((mix) => [mix.slot, mix.grids?.copy() ?? null]));
    takeOff(this, m, timestamp);
    if (this.history !== undefined) {
      const replayed = replayPosition(this);
      const before = replayed?.before ?? madeTo(this.tape);
      const dropped = {
        mix: m,
        at: this.now,
        joined: joinedIn.get(m) ?? this.seq,
        seq: this.seq,
        before,
        order: this.dropOrder++,
        grids: grids as NonNullable<typeof grids>,
        stamp: replayed?.stamp,
        group: calling.get(this),
      };
      this.dropped.push(dropped);
      // A host call under a debugger hold behind the tape's end is not taped, so it may have
      // dropped the mix already.
      const made = record(this, 'drop', (stage) => {
        // One made in a `Mix.call` made again since stands for the one dropped then.
        const now = latestOf(m);
        const to = now === undefined ? undefined : stage.mix(now);
        const on = stage.transport(this);
        if (to !== undefined && on.members.includes(to as Member))
          on.drop(to as unknown as Mix<unknown, unknown, unknown>);
      });
      dropped.stamp ??= made?.k;
    } else {
      this.settle();
      // Nothing puts it back, and it keeps its own copy.
      this.announced = this.announced.filter((a) => a.slot !== m.slot);
    }
  }

  /**
   * A copy of this clock as it stands, for `mix` to read by once it is off this transport, the host
   * time it stopped at being `timestamp`. Nothing syncs it, and nothing set here later reaches it.
   */
  stopped(mix: Member, timestamp: number): Transport {
    const c = new Transport(undefined, true);
    c.members = [mix];
    c.heard = new Set([mix.slot, ...this.members.map((m) => m.slot)]);
    if (this.pager !== null) {
      const stored = new Set<number>();
      for (const bySlot of Object.values(this.pager.markGaps))
        for (const gone of bySlot.values()) for (const { order } of gone) stored.add(order);
      c.stored = stored;
    }
    c.now = this.now;
    c.u = this.u;
    c.last = timestamp;
    c.hostLast = this.hostLast;
    c.seq = this.seq;
    c.visit = this.replaying ? (this.debug?.stoppingVisit ?? this.visit) : this.visit;
    c.offset = this.offset;
    c.pace = this.pace?.until(Number.POSITIVE_INFINITY) ?? null;
    c.pacedSeq = this.pacedSeq;
    c.grids = this.grids?.copy() ?? null;
    c.past = this.past ?? this.frames;
    c.announced = this.announced.map((a) => ({ ...a }));
    c.nextId = this.nextId;
    const { drive } = this;
    if (drive !== null)
      c.drive = {
        ...drive,
        clock: { ...drive.clock },
        ran: drive.ran.slice(),
        floor: driveFloor(this),
      };
    c.dozedRamp = this.dozedRamp;
    return c;
  }

  /**
   * Restores the transport clock at the point just before a mix drop, with the earlier clocks a
   * history store has loaded back since, which the dropped mix's own never had.
   */
  restoreDropClock(stopped: Transport): void {
    this.pace = stopped.pace?.reaching(this.pace, []) ?? null;
    this.pacedSeq = stopped.pacedSeq;
    this.dozedRamp = stopped.dozedRamp;
    this.grids = stopped.grids?.copy() ?? null;
  }

  /** A backward seek puts back the mixes dropped at or after the moment sought. */
  undrop(seq: number, exact: boolean): void {
    const first = exact ? seq : seq + 1;
    const back = this.dropped.filter((d) => d.seq >= first);
    if (back.length === 0) return;
    this.dropped = this.dropped.filter((d) => d.seq < first);
    this.reattach(back);
  }

  /** Puts back only the drops a failed seek introduced, including drops in the starting frame. */
  restoreDrops(before: Transport['dropped']): void {
    const kept = new Set(before);
    const back = this.dropped.filter((drop) => !kept.has(drop));
    this.dropped = before;
    this.reattach(back);
  }

  private reattach(back: Transport['dropped']): void {
    for (const d of back) {
      d.mix.attach();
      this.join(d.mix, d.mix.slot);
    }
  }

  seek(to: number | { readonly frame: number }): void {
    seek(this, to);
  }

  prepare(time: number | { readonly frame: number }): Promise<void> {
    refuseInAnyRead(this.members, 'prepare');
    return prepare(this, time);
  }

  announce(name: string, opts: { at?: number; score: string; tags?: readonly string[] }): void {
    refuseInAnyRead(this.members, 'announce');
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

  has<I, O, H>(mix: Mix<I, O, H>): boolean {
    const m = mix as unknown as Member;
    return this.members.includes(m) && joinedHere(this, m);
  }

  get live(): boolean {
    return this.members.some((m) => m.live);
  }

  get inert(): boolean {
    // With no mix, the clock itself: stopped, with nothing changed since the last sync.
    if (this.members.length === 0)
      return !this.woken && this.rate === 0 && this.ramping === null && this.replaysAt === Infinity;
    // Each mix's own `inert` puts it to sleep, which only a transport answering true may.
    if (!this.members.every((m) => !m.stirred && m.restful())) return false;
    return this.members.every((m) => m.inert);
  }

  /** Whether a drive is moving the clock, or will as its ramp runs, so every mix on it needs frames. */
  get driveMoves(): boolean {
    const drive = this.drive;
    return (
      drive !== null &&
      (rateWith(drive.clock, drive.wall) !== 0 || rampOf(drive.clock, drive.wall) !== null)
    );
  }

  get ramping(): { to: number; left: number } | null {
    const d = this.dozedRamp;
    if (d !== null) return d.over > 0 ? { to: d.rate, left: d.over } : null;
    const drive = this.drive;
    if (drive !== null) return rampOf(drive.clock, drive.wall);
    return this.pace === null ? null : this.pace.rampAt(this.u);
  }

  onWake(fn: () => void): () => void {
    refuseInAnyRead(this.members, 'listen for a wake');
    return listen(this.wakeFns, fn);
  }

  /** Who `onSeek` tells. */
  seekFns: ((s: Sought) => void)[] = [];
  /** How many seeks it has made, so telling one stops where a listener makes another. */
  seeks = 0;
  onSeek(fn: (s: Sought) => void): () => void {
    refuseInAnyRead(this.members, 'listen for a seek');
    return listen(this.seekFns, fn);
  }

  /**
   * A mix on it was changed outside a sync: wakes whoever sleeps on the transport, once. `fns` are
   * those who listened as the change was told, where the mix told its own first.
   */
  woke(fns?: readonly (() => void)[]): void {
    if (this.woken || this.syncing) return;
    if (this.hushed > 0) {
      this.wakePending = true;
      return;
    }
    this.woken = true;
    for (const fn of this.waking ?? fns ?? [...this.wakeFns])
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
  private wakePending = false;

  /** Ends a call `hushed` counted, telling the listeners of each mix it stirred. */
  unhush(): void {
    if (--this.hushed > 0) return;
    forkEnded(this);
    for (const m of [...this.members])
      if (m.unwoken && !m.dropped) {
        m.unwoken = false;
        if (!m.syncing) m.wake();
      }
    if (this.wakePending) {
      this.wakePending = false;
      this.woke();
    }
  }

  validateSync(timestamp: number): void {
    refuseInAnyRead(this.members, 'sync');
    if (calling.has(this)) throw new Error('blits: cannot sync a transport inside Mix.call');
    if (this.booking) throw new Error('blits: cannot sync a transport during booking');
    checkHostTime(timestamp);
  }

  sync(timestamp: number): void {
    this.validateSync(timestamp);
    if (this.debug === null) this.syncChecked(timestamp);
    else this.debug.sync(timestamp);
  }

  begins(back?: number): void {
    if (this.debug === null) this.visit++;
    else this.debug.begins(back);
  }

  /**
   * Advances after the sync entry has accepted the host time and caller. A debugger's hold gives its
   * own `timestamp`, and the host's as `host`.
   */
  syncChecked(timestamp: number, host = timestamp): void {
    const members = [...this.members];
    const { syncing, replayJoins, syncedFrom, countedPlayback, skippedPlayback } = this;
    this.skippedPlayback = null;
    this.countedPlayback = false;
    const memberSyncing = syncing ? new Map(members.map((m) => [m, m.syncing])) : null;
    this.replayJoins = null;
    for (const m of members) m.syncing = true;
    this.syncing = true;
    const before = this.now;
    const {
      seq,
      seeks,
      u,
      last,
      hostLast,
      rebasing,
      groupedRebase,
      offset,
      replayRebaseGap,
      replayRebaseSeq,
      lag,
      born,
      drive,
      pace,
      pacedSeq,
      pausedReplay,
      woken,
    } = this;
    pace?.beginFrame();
    const wall = drive?.wall;
    const clock = drive?.clock;
    const ran = drive?.ran.length ?? 0;
    this.hostLast = host;
    this.parked.look(this);
    try {
      let paced: boolean;
      this.syncedFrom = seq;
      try {
        paced = this.syncAt(timestamp, members);
        this.parked.note(this.tape);
      } catch (error) {
        const committed = this.seq !== seq || this.seeks !== seeks || !Object.is(this.now, before);
        pace?.endFrame(committed);
        if (committed) this.cutShort(before, { u, last, hostLast, rebasing }, members);
        else {
          if (drive !== null) {
            Object.assign(drive, { wall, clock });
            drive.ran.length = ran;
          }
          Object.assign(this, {
            u,
            last,
            hostLast,
            rebasing,
            groupedRebase,
            offset,
            replayRebaseGap,
            replayRebaseSeq,
            lag,
            born,
            drive,
            pace,
            pacedSeq,
            pausedReplay,
            woken,
          });
          for (const m of this.members) m.stirred = true;
        }
        throw error;
      } finally {
        this.syncedFrom = syncedFrom;
      }
      pace?.endFrame(true);
      if (paced && !Number.isNaN(before) && this.now > before) this.played(before, members);
      this.begins();
      // Inside the sync, so it wakes no one and no sleep puts it off again; before the bookers, so a
      // rate one of their callbacks sets is the last word.
      this.unheld();
      if (this.gridsHeld) commitGrids(this);
      this.book();
    } finally {
      this.syncing = syncing;
      this.replayJoins = replayJoins;
      this.countedPlayback = countedPlayback;
      this.skippedPlayback = skippedPlayback;
      // A replay may have dropped some of them, or put others back.
      for (const m of members) m.syncing = memberSyncing?.get(m) ?? false;
      for (const m of this.members) m.syncing = memberSyncing?.get(m) ?? false;
    }
  }

  /**
   * Leaves a sync a host callback threw out of for the next one to finish, at the same timestamp or
   * a later one: a mix it had yet to move is moved then, as one changed since is.
   */
  private cutShort(
    before: number,
    host: Pick<Transport, 'u' | 'last' | 'hostLast' | 'rebasing'>,
    members: readonly Member[],
  ): void {
    if (this.now > before) this.played(before, members);
    // Calls the tape made again had committed a frame. If the sync's own move did
    // not begin, host time goes back to the last committed frame.
    const stood = this.frames.numbered(this.seq);
    if (stood !== undefined && stood.at === this.now && stood.u < this.u) {
      // A hold's clock runs at its own rate, so the host's timestamp goes back by its share.
      const share =
        !host.rebasing && this.last > host.last
          ? (this.hostLast - host.hostLast) / (this.last - host.last)
          : 1;
      const back = stood.u + this.offset;
      this.hostLast -= (this.last - back) * share;
      this.u = stood.u;
      this.last = back;
    }
    this.begins();
    for (const m of this.members) m.stirred = true;
  }

  /** Counts what the sync played into each mix, up to its drop and capped by its maxDt. */
  played(before: number, members: readonly Member[]): void {
    if (this.countedPlayback) return;
    this.countedPlayback = true;
    for (const m of this.members) this.creditPlayback(m, before, this.now);
    for (const m of members) if (m.dropped) this.creditPlayback(m, before, m.now);
    if (this.replayJoins !== null)
      for (const m of this.replayJoins) if (m.dropped) this.creditPlayback(m, before, m.now);
  }

  private creditPlayback(mix: Member, before: number, to: number): void {
    const from = playingFrom(this, mix, before);
    let dt = to - from;
    if (!(dt > 0)) return;
    if (this.skippedPlayback !== null)
      for (const skip of this.skippedPlayback)
        dt -= Math.max(0, Math.min(to, skip.to) - Math.max(from, skip.from));
    if (dt > 0) countPlayed(mix, dt);
  }

  /** Records a discontinuity made by a call during a sync's replay. */
  skipPlayback(from: number, to: number): void {
    if (!(to > from)) return;
    this.skippedPlayback ??= [];
    this.skippedPlayback.push({ from, to });
  }

  private skippedPlayback: { from: number; to: number }[] | null = null;

  /** Whether this sync has already credited its committed playback. */
  private countedPlayback = false;

  /** Mixes made by calls replayed during this sync, kept here in case one drops before its end. */
  private replayJoins: Set<Member> | null = null;

  /** True while a sync runs, whose changes are its frame's and wake no one. */
  syncing = false;

  /**
   * True while a host callback the transport called runs, a booker's or an `onSeek` listener's. A
   * debugger's hold takes its calls as the host's, though its own sync or seek made them.
   */
  hosting = false;

  private booking = false;

  /** Hands each booker the sync. */
  private book(): void {
    const was = this.hosting;
    this.hosting = true;
    this.booking = true;
    try {
      // A take may drop a mix, splicing the list.
      for (const m of [...this.members]) {
        const bookers = m.bookers;
        if (bookers !== null)
          for (const b of [...bookers]) {
            if (m.dropped) break;
            b.sync();
          }
        if (m.unbooked.length > 0) m.unbooked = [];
      }
    } finally {
      this.booking = false;
      this.hosting = was;
    }
  }

  /** Has the bookers of `mix` cancel what a seek or its drop left ahead, until one drops it or puts it back. */
  unbook(mix: Member): void {
    const { bookers, dropped } = mix;
    if (bookers === null) return;
    const generation = this.seeks;
    const was = this.hosting;
    this.hosting = true;
    try {
      // Never changed in place, so one a cancel makes or takes off leaves this list as it was.
      for (const b of bookers) {
        if (mix.dropped !== dropped || (!dropped && this.seeks !== generation)) break;
        b.sought();
      }
    } finally {
      this.hosting = was;
    }
  }

  /**
   * A rate or ramp the host asked for while a mix on it slept, made at the next sync instead, as a
   * call made between that sync and the frame's first read: the gap slept through counts at the
   * rate before it. Null with none waiting.
   */
  private dozedRamp: { rate: number; over: number } | null = null;

  /** Takes a pending host rate out of the mix clock. */
  restoreDozedRamp(ramp: { rate: number; over: number } | null): void {
    this.dozedRamp ??= ramp;
  }

  takeDozedRamp(): { rate: number; over: number } | null {
    const ramp = this.dozedRamp;
    this.dozedRamp = null;
    return ramp;
  }

  /** Makes a rate or ramp asked for in a sleep, now: at a sync, or before a seek. */
  unheld(): void {
    const d = this.takeDozedRamp();
    if (d !== null) this.setRamp(d.rate, d.over, false);
  }

  /** Finishes a failed sync's work before the next sync moves. A retry that throws stays pending. */
  finishBeforeSync(finish: () => void): void {
    const sync = this.syncAt;
    this.syncAt = (timestamp, members) => {
      finish();
      this.syncAt = sync;
      return sync.call(this, timestamp, members);
    };
  }

  private syncAt(timestamp: number, members: readonly Member[]): boolean {
    // A host clock that went back counts no time, as a rebase does, and reads on from there.
    if (timestamp < this.last) this.rebasing = true;
    if (this.drive !== null) {
      driven(this, timestamp, members);
      return false;
    }
    // A rebase carries `u` over the gap as it stands: worked out through the offset, it can land an
    // ulp behind, under where the mix was born. With a tape it steps `u` on by `held` while the
    // mix clock holds, as rate 0 would, so the tape tells calls in this frame from the last one's.
    const rebased = this.rebasing && !Number.isNaN(this.last);
    const host = this.hostAt(timestamp, 0);
    let u = rebased ? this.u : host;
    if (!rebased && this.replayRebaseGap > 0) {
      u = this.hostAt(timestamp);
      const gap = host - u;
      this.replayRebaseGap -= gap;
      this.offset += gap;
    }
    const grouped = rebased && this.groupedRebase;
    this.groupedRebase = false;
    const heldSeq = this.seq + 1;
    let step = 0;
    let groupedGap: number | undefined;
    if (rebased) {
      if (this.tape !== undefined && !this.projecting) {
        step = held(this.u);
        u = this.u + step;
        this.paced().hold(this.u, u, heldSeq);
        groupedGap = grouped ? Math.max(0, host - u) : undefined;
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
    // Host time moving while the mix clock stands still lands what waits on host time or the host.
    // So do the sync a rebase resumes on, which leaves both where they were, and one at the host
    // time it stood at, which lands what was asked for since.
    const lands = landsWaiting(later, pace !== null, rebased);
    if (this.tape !== undefined && (later || this.callsAhead)) {
      const last = replay(
        this,
        // Different mix positions can share one host timestamp after a precise seek. Only replay
        // calls at the current mix position until host time advances.
        (s) => (later ? jumpFrom(s) <= u + this.lag : s.at === now && s.u <= u + this.lag),
        this,
        undefined,
        lands,
        undefined,
        undefined,
        true,
      );
      if (!later && last > u) this.lag = Math.max(this.lag, last - u);
      if (this.lag !== 0) {
        u += this.lag;
        this.offset -= this.lag;
        this.lag = 0;
        this.u = u;
      }
      begun = last === u;
      pace = this.pace;
      if (later || !Number.isNaN(last)) now = pace === null ? u : pace.reading(u);
    }
    const lastSample = latestFrame();
    if (!begun) {
      const opens = !this.idleHeldFrame(now);
      const was = this.now;
      if (opens && this.members.length === 0) this.tick(now);
      moveEach(this.members, now, (m) => advances(m, was, now, lands), opens, sweepFiled);
      // With no mix on it yet, its clock still moves, so one joining later starts from there.
      this.now = now;
    }
    // The frame carries its held step even if the host made no calls there.
    if (step !== 0) this.stamps.hold(heldSeq, step, groupedGap);
    if (grouped) record(this, 'rebase', () => {});
    this.expireHistory(now, !begun && this.members.length === 0);
    this.woken = false;
    // It is a frame too, which asks every weight signal again, so one reading input follows it.
    if (still || (rebased && !later)) {
      for (const m of this.members) {
        if (
          !begun &&
          still &&
          m.frame <= lastSample &&
          this.history !== undefined &&
          (m.gone.length > 0 || hasLeavings(m) || m.places?.hasParked)
        ) {
          // The held frame aged out older frames even though this mix's pose did not move.
          m.readDepth++;
          try {
            forgetHeld(m);
          } finally {
            m.endRead();
          }
        }
        standStill(m);
      }
    }
    return true;
  }

  /** A stopped debugger hold has no new history frame until there is something to land. */
  private idleHeldFrame(now: number): boolean {
    if (!this.heldStill || this.history === undefined) return false;
    const frame = this.frames.numbered(this.seq);
    return (
      frame !== undefined &&
      frame.at === now &&
      frame.u === this.u &&
      Object.is(frame.k, madeTo(this.tape)) &&
      !this.members.some((m) => m.stirred)
    );
  }

  /**
   * Moves the mix clock to `t` at once, a held step of host time on, its rate and any ramp running on
   * from there as they stood; answers the host time it lands at. A seek ahead the rate never carries
   * the mix to jumps this way.
   */
  jump(t: number): number {
    // With no tape there are no calls to tell apart, and a held step would swallow a host time finer.
    const step = this.tape === undefined ? 0 : held(this.u);
    const u = this.u + step;
    this.paced().hold(this.u, u, this.seq + 1, t);
    if (step !== 0) this.stamps.hold(this.seq + 1, step, undefined, this.u);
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
    // An unpaced clock without a drive does not need to track pinned starts until its first rate write.
    for (const m of this.members)
      for (const v of m.cued)
        if (v.state === 'pending' && !v.placing && v.owner === null && v.spec.start !== undefined) {
          // Older stored cues may only have their original mix time.
          if (Number.isNaN(v.pinned)) v.pinned = v.start;
          pinVoice(m, v);
        }
    return pace;
  }

  /** The rate the mix's own clock plays at, apart from any drive. */
  get pacedRate(): number {
    return this.pace === null ? 1 : this.pace.rateAt(this.u);
  }

  /** Whether it is a clock alone, with no history and no mix: a rate below 0 runs that clock back. */
  private get bare(): boolean {
    return this.history === undefined && this.members.length === 0;
  }

  /** Whether the tape holds calls ahead of where the transport stands, after a seek back. */
  get callsAhead(): boolean {
    const tape = this.tape;
    return (
      tape !== undefined && !this.projecting && tape.timestampAt(tape.undoDepth()) !== undefined
    );
  }

  /** Whether syncing can reach the next recorded call. */
  get replayNeedsFrames(): boolean {
    return this.replaysAt !== Number.POSITIVE_INFINITY;
  }

  /**
   * The host timestamp from which a sync plays the next recorded call again, never before the last
   * sync's; Infinity with none ahead, or where the clock as it runs never comes to it.
   */
  get replaysAt(): number {
    return this.heldStill ? Number.POSITIVE_INFINITY : this.comesToCallAt();
  }

  /** Whether syncing on moves the mix clock, or comes to a recorded call, which may start it. A hold at rate 0 aside. */
  get plays(): boolean {
    if (this.drive === null ? this.pace?.stopped(this.u) !== true : this.driveMoves) return true;
    return this.comesToCallAt() !== Number.POSITIVE_INFINITY;
  }

  /** `replaysAt`, as it is once no hold keeps the clock still. */
  comesToCallAt(): number {
    if (!this.callsAhead) return Number.POSITIVE_INFINITY;
    const next = nextStamp(this);
    if (next === undefined) return this.last;
    const drive = this.drive;
    const pace = this.pace;
    if (drive !== null) {
      if (next.at !== this.now) return drivenWhen(this, drive, next.at);
      const rate = rateWith(drive.clock, drive.wall);
      if (rampOf(drive.clock, drive.wall) !== null || rate > 0) return this.last;
      if (rate < 0) return Number.POSITIVE_INFINITY;
      const wall = heldCallAt(next, this.now) - (drive.u + drive.wall);
      return this.last + Math.max(0, wall);
    } else if (pace !== null && next.at !== this.now && !next.jump) {
      if (pace.stopped(this.u)) return Number.POSITIVE_INFINITY;
      if (next.at > this.now && !Number.isFinite(pace.timeAhead(this.u, next.at)))
        return Number.POSITIVE_INFINITY;
    }
    if (next.seq === this.replayRebaseSeq && this.replayRebaseGap > 0)
      return this.last + this.replayRebaseGap;
    return Math.max(this.last, this.hostTimestamp(jumpFrom(next)) + (next.rebaseGap ?? 0));
  }

  /** A seek the host made while a drive runs: the drive runs on from where it landed. */
  sought(t: number): void {
    const drive = this.drive;
    if (drive === null || this.driving) return;
    // Re-anchored where it landed, with what is left of a ramp under way running on from there.
    const clock = { ...drive.clock };
    rebaseWith(clock, drive.wall);
    clock.anchorElapsed = t;
    logRun(drive);
    drive.clock = clock;
  }

  seekEffects: SeekEffects | null = null;

  /** While a sync moves the clock, the number of the frame it began from; Infinity otherwise. */
  private syncedFrom = Number.POSITIVE_INFINITY;

  /** Begins a frame at mix time `at` and the host time the transport stands at. */
  tick(at: number): void {
    if (this.stamps.frameCall !== undefined && this.seekEffects === null && !replayingTape(this)) {
      this.stamps.finishFrame(this.seq, this.members);
      this.stamps.frameCall = undefined;
    }
    const seq = ++this.seq;
    this.outstanding = null;
    this.dropOrder = 0;
    this.traceStaggers = null;
    const history = this.history;
    if (history !== undefined)
      this.frames.push(
        { seq, at, u: this.u, k: madeTo(this.tape) },
        history.ms,
        seq - 1 > this.syncedFrom,
      );
    this.ticked = this.u;
    for (const m of this.members) {
      if (history !== undefined) {
        const reach = at - history.ms;
        if (this.seekEffects === null) pruneStaggers(m, reach);
        else this.seekEffects.defer(() => pruneStaggers(m, reach));
      }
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

  /** The frame of the tape's a read ahead stopped partway through, and the stops it has left to make there. */
  pausedReplay: { readonly seq: number; readonly stops: readonly ReadStop[] } | null = null;
  /**
   * On a read ahead's own transport, where the mix has a tape: the `stagger` answers of the branch
   * it plays, kept for it once the live journals stand for another.
   */
  branch: BranchAhead | undefined = undefined;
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
    this.drive = driveOn(this, clock);
  }

  /** The number for the next voice or announced mark. */
  takeId(): number {
    const id = this.nextId;
    this.nextId = id + 1 === this.idsTo ? this.idsTop : id + 1;
    this.outstanding = null;
    return id;
  }

  rebase(): void {
    refuseInAnyRead(this.members, 'rebase');
    if (this.replaying || deferHeldCall.get(this)?.(() => this.rebase(), 'rebase')) return;
    this.groupedRebase ||= calling.has(this);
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

  /** Expires frame history, also visiting parked members when the host changes the reach. */
  private expireHistory(now: number, announcements: boolean, shortened = false): void {
    this.kept();
    const history = this.history;
    let asking = now;
    const cut = this.meetingCuts !== this.frames.cuts;
    this.meetingCuts = this.frames.cuts;
    if (history !== undefined && !this.projecting)
      for (const m of this.members) {
        const ms = m.opts.history?.ms;
        if (ms === undefined) continue;
        if (shortened) {
          asking = Math.min(asking, m.sampled);
          m.readDepth++;
          try {
            forget(m, shortened);
            pruneStaggers(m, now - ms);
          } finally {
            m.endRead();
          }
        }
        if (cut) {
          sweepCutMeetings(m, m.cued);
          sweepCutMeetings(m, m.gone);
        }
        const clock = clockOf(this);
        for (const motion of m.releasedMotions) {
          if (!expireReleased(motion, now - ms, this.frames, clock))
            m.releasedMotions.delete(motion);
        }
      }
    if (announcements) landAnnounced(this, now, asking);
    this.shedHistory(now);
  }

  /** Lets go of history past the reach, paging what a store keeps. */
  private shedHistory(now: number): void {
    const history = this.history;
    const reach = this.keepsFrom();
    // In steps: the tape shifts every entry it keeps to let go of the oldest, and one a second
    // behind reach is never played again: those made before the frame a seek to reach lands in.
    // A store's reach has no end, and it keeps the tape whole.
    const first = this.frames.first;
    const agedHeldFrames =
      first !== undefined && first.at >= reach && first.u - this.tapedFrame >= TAPE_STEP_MS;
    if (
      this.tape !== undefined &&
      history !== undefined &&
      Number.isFinite(reach) &&
      (agedHeldFrames || !(reach - this.taped < TAPE_STEP_MS))
    ) {
      const k = (this.frames.at(reach) ?? first)?.k;
      // The calls made by then are behind every seek; one ahead that shares the stamp stays.
      const next = this.tape.timestampAt(this.tape.undoDepth());
      const from = k === undefined || (next !== undefined && next <= k) ? k : above(k);
      if (from !== undefined) {
        pruneTape(this, this.tape, from);
        this.stamps.expireRootWakes(reach);
      }
      this.taped = reach;
      this.tapedFrame = first?.u ?? Number.NEGATIVE_INFINITY;
    }
    this.frames.shed(reach);
    if (history !== undefined && this.dropped.length > 0) {
      const first = this.pager === null ? (this.frames.first?.seq ?? 0) : 0;
      const tapeFloor = this.tape?.timestampAt(0) ?? Number.POSITIVE_INFINITY;
      const middleCut = this.dropCuts !== this.frames.cuts;
      this.dropCuts = this.frames.cuts;
      this.dropped = this.dropped.filter(
        (d) =>
          d.at >= reach &&
          ((d.stamp ?? d.group?.made?.k ?? Number.NEGATIVE_INFINITY) >= tapeFloor ||
            (d.seq >= first &&
              (this.pager !== null ||
                (!middleCut && d.stamp === undefined && d.group === undefined) ||
                d.joined <= first ||
                this.frames.landsBetween(d.joined, d.seq + 1)))),
      );
    }
    // A rebase or jump logs a clock as a rate change does, and history lets go of it the same way.
    if (history !== undefined) this.pace?.shed(reach);
    this.shedGrids(history === undefined ? now : reach);
    pageTransport(this);
  }

  get historyMs(): number {
    return this.lengthMs;
  }

  /**
   * What the old length has let go of by now is settled first, so a longer one never claims it
   * back; a shorter one lets go of the rest at once.
   */
  set historyMs(ms: number) {
    refuseInAnyRead(this.members, 'set the history length');
    if (this.history === undefined)
      throw new Error(
        'blits: a history length is set only where history is kept: make it with `history`',
      );
    checkedLength(ms);
    this.kept();
    const shorter = ms < this.lengthMs;
    this.lengthMs = ms;
    this.kept();
    if (shorter && !Number.isNaN(this.now)) this.expireHistory(this.now, true, true);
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

  /** The oldest frame still held at the transport's current exact clock. */
  pausedFrame(): Frame | undefined {
    return this.frames.firstAt(this.now);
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
    if (timestamp < this.last) return readingAt(this, timestamp - this.offset);
    const drive = this.drive;
    if (drive === null) {
      const u = this.hostAt(timestamp);
      return u === this.u ? this.now : readingAt(this, u);
    }
    // The host time since the last sync first: added to `wall` alone, it could vanish below an ulp.
    const wall = drive.wall + (timestamp - this.last);
    const t = clampTime(elapsedWith(drive.clock, wall));
    const floor = driveFloor(this);
    return t < floor || floorCrossing(drive.clock, drive.wall, floor) <= wall ? floor : t;
  }

  /** The next host sample of a gridless clock, including a retained resume after a pause. */
  nextGridless(timestamp: number): number {
    const { drive, pace } = this;
    const past = timestamp < this.last;
    if (drive === null || past) {
      const u = this.hostAt(timestamp);
      if (pace === null || !pace.stopped(u, past)) return timestamp;
      if (!past) return Infinity;
      const resume = this.hostTimestamp(pace.resumesAfter(u));
      if (drive === null || resume < this.last) return resume;
      timestamp = this.last;
    }
    const wall = drive.wall + (timestamp - this.last);
    return floorCrossing(drive.clock, drive.wall, driveFloor(this)) <= wall ||
      (rateWith(drive.clock, wall) === 0 && rampOf(drive.clock, wall) === null)
      ? Infinity
      : timestamp;
  }

  /** Whether the clock as it now runs stands still for good from before the host's `timestamp`, one ahead. */
  restsBefore(timestamp: number): boolean {
    const drive = this.drive;
    if (drive === null) return this.pace?.restsBefore(this.hostAt(timestamp)) ?? false;
    const wall = drive.wall + (timestamp - this.last);
    const stop = floorCrossing(drive.clock, drive.wall, driveFloor(this));
    return restsBefore(drive.clock, wall) || wall > stop + timeRounding(wall, stop);
  }

  /**
   * Host time at the host's `timestamp`: its timestamp less the offset, never behind where host time
   * stands, and exactly there at the last sync's own timestamp. The offset is a difference, and
   * taking it back can land an ulp either side.
   */
  hostAt(timestamp: number, gap = this.replayRebaseGap): number {
    if (timestamp < this.last) return timestamp - this.offset;
    if (timestamp === this.last) return this.u;
    const u = timestamp - this.offset - gap;
    return u < this.u ? this.u : u;
  }

  /** Host timestamp for a pace position, including any unplayed gap before a future position. */
  hostTimestamp(u: number): number {
    return u + this.offset + (u > this.u ? this.replayRebaseGap : 0);
  }

  /** The rate and direction at the next reading of a future mix time, if reachable. */
  paceAhead(time: number): { rate: number; bent: boolean; back: boolean } | undefined {
    if (!(time > this.now) || this.dozedRamp !== null) return undefined;
    const { drive, pace } = this;
    if (drive !== null) {
      const at = drivenWhen(this, drive, time);
      if (!Number.isFinite(at)) return undefined;
      const wall = at - (this.last - drive.wall);
      const rate = rateWith(drive.clock, wall);
      const ramp = rampOf(drive.clock, wall);
      return {
        rate,
        bent: ramp !== null,
        back: (rate || ramp?.to || drive.clock.lastWay || 1) < 0,
      };
    }
    if (pace === null || Number.isNaN(this.last)) return undefined;
    const at = pace.timeAhead(this.u, time);
    if (!Number.isFinite(at)) return undefined;
    return { rate: pace.rateAt(at), bent: pace.rampAt(at) !== null, back: false };
  }

  when(time: number): number {
    const drive = this.drive;
    if (drive === null) {
      if (this.bare && time > this.now && this.pace !== null)
        return this.hostTimestamp(this.pace.timeAhead(this.u, time));
      const back = this.bare && time < this.now ? this.pace?.timeBack(this.u, time) : undefined;
      return back === undefined ? hostOf(this, time) : this.hostTimestamp(back);
    }
    if (time < this.now && time >= driveFloor(this)) return hostOf(this, time);
    return drivenWhen(this, drive, time);
  }

  /**
   * The host timestamp from `timestamp` on at which the mix clock, reading between `bottom` and `top`
   * there, next reaches `top` or runs back to `bottom`; Infinity where it won't.
   */
  leaves(timestamp: number, top: number, bottom: number): number {
    const past = timestamp < this.last;
    const { drive, pace, offset } = this;
    if (drive === null || past) {
      const u = past ? timestamp - offset : this.hostAt(timestamp);
      const at = this.hostTimestamp(pace === null ? top : pace.leaves(u, top, bottom));
      if (drive === null || at <= this.last) return at;
      if (this.now >= top || this.now < bottom) return this.last;
    }
    const wall = past ? drive.wall : drive.wall + (timestamp - this.last);
    const floor = driveFloor(this);
    const stop = floorCrossing(drive.clock, drive.wall, floor);
    // The drive stops at its floor, and samples nothing before it.
    const at = leavesAt(drive.clock, wall, top, bottom > floor ? bottom : Number.NEGATIVE_INFINITY);
    return stop <= wall || at > stop ? Number.POSITIVE_INFINITY : at + this.last - drive.wall;
  }

  /**
   * Lets go of the grid settings no read at or after `reach` needs, its own and its mixes'. A shared
   * transport with no history keeps its own: with its last mix gone, its clock runs and seeks back anywhere.
   */
  private shedGrids(reach: number): void {
    const paused =
      this.history !== undefined && Number.isFinite(reach) ? this.pausedFrame() : undefined;
    if (this.history !== undefined || !this.shared) this.grids?.shed(reach, paused);
    for (const m of this.members) m.grids?.shed(reach, paused);
  }

  get grid(): number {
    return this.grids?.at(this.now).grid ?? 0;
  }

  set grid(g: number) {
    this.setGrid(g, null);
  }

  /** Sets the grid, its own where `mix` is null, else `mix`'s: see `setGrid`. A debugger's hold defers it. */
  setGrid(g: number, mix: Member | null, origin?: number): void {
    refuseInAnyRead(this.members, 'set the grid');
    checkGrid(g);
    if (deferHeldCall.get(this)?.(() => this.setGrid(g, mix, origin))) return;
    setGrid(this, g, mix, origin);
  }

  next(timestamp: number): number {
    return nextFrameOn(this, timestamp);
  }

  [tickerNext](timestamp: number): number {
    return nextFrameOn(this, timestamp, true);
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

  checkRamp(rate: number, over: number): void {
    if (!Number.isFinite(rate))
      throw new RangeError(`blits: a mix's rate is a finite number, not ${rate}`);
    rampTime(over);
    if (!this.replaying && rate < 0 && !this.bare) steerable(this, rate);
  }

  ramp(rate: number, over: number): void {
    refuseInAnyRead(this.members, 'ramp');
    this.checkRamp(rate, over);
    if (deferHeldCall.get(this)?.(() => this.ramp(rate, over))) return;
    this.setRamp(rate, over, true);
  }

  private setRamp(rate: number, over: number, canDoze: boolean): void {
    this.checkRamp(rate, over);
    const group = calling.get(this);
    if (group !== undefined && this.tape !== undefined) {
      if (rate < 0 && !this.bare) {
        if (this.replaying) return;
        this.dozedRamp = null;
        const starts = this.drive === null;
        steer(this, rate, over);
        if (starts && this.drive !== null) groupDrives.set(this.drive, group);
        return;
      }
      if (this.drive !== null && groupDrives.get(this.drive) === group) steer(this, rate, over);
      this.rampPaced(rate, over);
      return;
    }
    // Put off only while the whole transport sleeps: a member still playing is synced each frame.
    const members = this.members;
    if (
      canDoze &&
      !this.replaying &&
      !this.projecting &&
      members.length > 0 &&
      members.every(dozing)
    ) {
      this.dozedRamp = { rate, over };
      this.hushed++;
      try {
        for (const m of this.members) m.stir();
      } finally {
        this.unhush();
      }
      return;
    }
    // A call the tape plays again sets the rate it recorded; a drive is the host's, never taped. A
    // rate set while recorded calls lie ahead drives too, so it plays them on rather than cutting them.
    if (!this.replaying && !this.bare && (rate < 0 || this.drive !== null || this.callsAhead)) {
      this.dozedRamp = null;
      steer(this, rate, over);
      return;
    }
    this.rampPaced(rate, over);
  }

  /** Sets the live clock after routing host requests through any reverse drive or debug hold. */
  rampPaced(rate: number, over: number): void {
    // The latest rate stands over one the host asked for in a sleep.
    if (!this.replaying) this.dozedRamp = null;
    const pace = this.paced();
    if (this.history === undefined)
      pace.change(this.u, rate, over, Number.NEGATIVE_INFINITY, this.seq, keptMarks(this));
    else pace.change(this.u, rate, over, this.keepsFrom(), this.seq);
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

/**
 * The host's history options as they stand, frozen, so nothing done to its object later changes what
 * the tape and pager were built from; `ms` reads the length in force. Read by name, since the host's
 * may inherit them.
 */
function asMade(history: MixOptions['history'], ms: () => number): TransportApi['history'] {
  if (history === undefined) return undefined;
  const { every, inputs, tape, store, revive } = history;
  return Object.freeze({
    get ms() {
      return ms();
    },
    every,
    inputs,
    tape,
    store,
    revive,
  });
}

function checkedLength(ms: number): number {
  if (!(ms >= 0)) refuse('history', 'ms', '0 or more', ms);
  return ms;
}

function countPlayed(mix: Member, dt: number): void {
  const cap = mix.opts.maxDt;
  const step = cap !== undefined && dt > cap ? cap : dt;
  mix.played += step;
  mix.playedSteps.add(step, mix.played);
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
  t.catchUp = checkedCatchUp(opts.catchUp, t.history !== undefined);
  if (opts.grid !== undefined) {
    checkGrid(opts.grid);
    if (opts.grid > 0) t.grids = new GridLine(opts.grid);
  }
  if (added) gave(t);
  return t;
}
