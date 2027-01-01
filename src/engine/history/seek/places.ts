import { Grid } from '../../../values/geometry/grid.js';
import { absent } from '../../subject/numbers.js';
import type { Made } from '../../time/transport/stamps.js';
import type { Frame } from '../../time/transport/transport.js';
import type { Frames } from '../frames.js';
import { type Cut, within } from './cut.js';
import type { SeekEffects } from './effects.js';
import { isReference, Store } from './store.js';

/** The host call a placement was made in: a `Mix.place`, or the `Mix.call` around it. */
export interface PlacedIn {
  /** Where the tape recorded it; undefined until it has, and where it keeps no such call. */
  made: Made | undefined;
  /** The original index, set when a plot replaces this individual placement. */
  replaced?: number;
}

export interface PlacementCall extends PlacedIn {
  readonly slot: number;
  readonly ref: ReturnType<typeof reference<unknown>>;
}

export interface PlacementOp {
  readonly kind: 'place' | 'put' | 'drop' | 'plot';
  readonly slot: number;
  readonly owner: PlacedIn;
  readonly call?: PlacementCall;
  index?: number | undefined;
  allocated?: true;
  superseded?: true;
}

export interface PlaceGroup extends PlacedIn {
  sharedGrids?: Set<number> | undefined;
  placements?: PlacementOp[];
  placeCursor?: number;
}

export function placementCall<I>(slot: number, subject: I, group?: PlaceGroup): PlacementCall {
  const call = {
    slot,
    ref: reference(subject),
    get made() {
      return group?.made ?? this.ownStamp;
    },
    set made(stamp) {
      this.ownStamp = stamp;
    },
    ownStamp: undefined as Made | undefined,
  };
  return call;
}

export function matchesPlace(
  call: PlacementCall | undefined,
  slot: number,
  subject: unknown,
): boolean {
  return call !== undefined && call.slot === slot && isOf(call, subject);
}

/** The frame and mix time of a place or drop, on the transport's own clock, as frames are kept by. */
interface When {
  seq: number;
  t: number;
  /** Made before its frame was read. */
  early: boolean;
  dropOrder?: number;
}

/** An index held for a subject dropped under history. */
interface Parked<I> extends When {
  ref: { subject: I } | WeakRef<object>;
  i: number;
  origin?: Placed<I> | undefined;
}

/** A placement a seek back can undo. */
interface Placed<I> extends Parked<I> {
  /** The call that owns the index and the order in which it first placed the subject. */
  readonly by: PlacedIn;
  readonly n: number;
  released?: true;
  undoReuse?: () => void;
}

type Placement = { version: number; index: number | undefined };
/** What a projection did to one index: gave it to a subject, or took it back at mix time `t`. */
type Seat = { version: number; held: boolean; positioned: boolean; t: number; fresh?: true };
interface Changes<I> {
  base: Places<I>;
  last: number;
  bySubject: Map<I, Placement[]>;
  byIndex: Map<number, Seat[]>;
}

const collected = Symbol('collected placement');

function reference<I>(subject: I): Parked<I>['ref'] {
  return isReference(subject) ? new WeakRef(subject) : { subject };
}

/** Whether `place` is `subject`'s, by a Map's key equality. */
function isOf<I>(place: Pick<Parked<I>, 'ref'>, subject: I): boolean {
  const own = subjectOf(place);
  return own === subject || Object.is(own, subject);
}

function subjectOf<I>(place: Pick<Parked<I>, 'ref'>): I | typeof collected {
  const ref = place.ref;
  return ref instanceof WeakRef ? ((ref.deref() as I | undefined) ?? collected) : ref.subject;
}

/** Whether the tape can still make the call, on the branch it stands on or another. */
function playable({ by }: { by: PlacedIn }): boolean {
  return by.replaced === undefined && by.made !== undefined && by.made.evicted !== true;
}

/** The latest change to one subject or index at a version, if that stage has seen one. */
function changeAt<C extends { version: number }>(
  log: readonly C[] | undefined,
  version: number,
): C | undefined {
  if (log === undefined) return undefined;
  let lo = 0;
  let hi = log.length;
  while (lo < hi) {
    const mid = (lo + hi) >>> 1;
    if ((log[mid] as C).version <= version) lo = mid + 1;
    else hi = mid;
  }
  return log[lo - 1];
}

/** Each log of `logs` as it stood at `version`. */
function changesTo<K, C extends { version: number }>(
  logs: ReadonlyMap<K, readonly C[]>,
  version: number,
): Map<K, C[]> {
  const out = new Map<K, C[]>();
  for (const [key, log] of logs) {
    const prefix = log.filter((c) => c.version <= version);
    if (prefix.length > 0) out.set(key, prefix);
  }
  return out;
}

function note<K, C>(logs: Map<K, C[]>, key: K, change: C): void {
  const log = logs.get(key);
  if (log === undefined) logs.set(key, [change]);
  else log.push(change);
}

/** Registers skipped indices in reverse order so allocation takes the lowest gap first. */
function skipped(from: number, to: number, register: (index: number) => void): void {
  for (let i = to - 1; i >= from; i--) register(i);
}

/**
 * The index the host gives each subject, by `place` or by its place in the list `plot` was given,
 * and where the host says each one is, over `Grid`. Subjects are held as the rest of the mix holds
 * them: an object weakly, anything else until `drop`. An index a subject leaves, by `drop` or by
 * being collected, is handed out again.
 */
export class Places<I> extends Grid {
  /** By subject, its index. */
  at = new Store<I, number>();
  /** By index, its subject's lane number, -1 for one with none or a subject let go. */
  slots = new Int32Array(0);
  /** By lane number, the index it was put in `slots` at, -1 for none. */
  placeOf = new Int32Array(0);
  /** Outside production, by index, its subject, for the check that a bound does not clip a signal. */
  refs: (WeakRef<object> | I | undefined)[] | null = null;
  /**
   * While a bounded fill reads the subject at an index, that index, so `around` need not look it up;
   * else -1. It holds for `curSubject` alone: a patch the fill runs may probe another subject.
   */
  cur = -1;
  /** The subject at `cur`, while it is set. */
  curSubject: unknown = undefined;
  /** Indices a subject left, for `place` to hand out again. */
  free: number[] = [];
  /** Indices past the host’s plotted list that still have no position. */
  private unpositioned = new Set<number>();
  private readonly gaps = new Set<number>();
  /** Indices held for subjects dropped while a seek back may still reach the drop. */
  private parked: Parked<I>[] = [];
  /** Placements the current history window can rewind. */
  private placed: Placed<I>[] = [];
  private prunedAt: number | undefined;

  get hasParked(): boolean {
    return this.parked.length > 0;
  }
  /** Counts placements, so a call's can be told in the order it made them. */
  private made = 0;
  /** Rewound indices reserved for the calls that placed them, while the tape can make those again. */
  private readonly unplaced = new Map<number, Placed<I>>();
  /** Whether `xy` is the mix's own, grown as `place` hands out indices, rather than the array `plot` was given. */
  owned = true;
  /**
   * By index, the token identifying its current placement. Object subjects register under it so a
   * reused index never hears of an old subject's collection.
   */
  private tokens: ({ i: number; origin?: Placed<I> | undefined } | undefined)[] = [];
  private registry: FinalizationRegistry<{ i: number }> | null = null;

  constructor(
    private readonly slotOf: (subject: I) => number,
    private readonly keepRefs: boolean,
  ) {
    super();
    this.refs = keepRefs ? [] : null;
  }

  /**
   * Takes the host's subjects and positions, `axes` numbers a subject; `xy` is read in place, so a
   * move needs only `moved`.
   */
  set(list: readonly I[], xy: Float64Array, cell: number, axes: number): void {
    const n = list.length;
    this.at = new Store<I, number>();
    for (let i = 0; i < n; i++) this.at.set(list[i] as I, i);
    this.slots = new Int32Array(Math.max(n, 16)).fill(-1);
    this.placeOf.fill(-1);
    this.refs = this.keepRefs ? [] : null;
    for (const token of this.tokens) if (token !== undefined) this.registry?.unregister(token);
    this.tokens = [];
    this.free = [];
    this.unpositioned.clear();
    this.gaps.clear();
    this.parked = [];
    for (const placement of this.placed) placement.by.replaced = placement.i;
    this.placed = [];
    let end = n;
    for (const [index, reservation] of this.unplaced) {
      if (index < n || subjectOf(reservation) === collected || !playable(reservation))
        this.unplaced.delete(index);
      else end = Math.max(end, index + 1);
    }
    skipped(n, end, (index) => {
      this.unpositioned.add(index);
      if (!this.unplaced.has(index)) {
        this.free.push(index);
        this.gaps.add(index);
      }
    });
    this.viewed = null;
    for (let i = 0; i < n; i++) {
      const subject = list[i] as I;
      // A subject listed twice is at its last index.
      if (this.at.get(subject) !== i) continue;
      this.hold(subject, i);
    }
    this.n = end;
    this.axes = axes;
    this.xy = xy;
    this.owned = false;
    this.cell = cell;
    this.dirty = true;
  }

  /**
   * `subject`'s index: the one it has or a new one, a freed index
   * first. `when` is given under history, for a seek back to undo the placement.
   */
  place(subject: I, when?: When & { by: PlacedIn }): number {
    const had = this.at.get(subject);
    if (had !== undefined) return had;
    const i = this.vacant(Number.NEGATIVE_INFINITY);
    this.take(subject, i, when);
    if (this.owned) this.put(i, Number.NaN, Number.NaN, Number.NaN);
    return i;
  }

  /**
   * As `place`, for a call the tape makes again: the index that call gave `subject`, at the position
   * the host has for it since. `wanted` is the index recorded, where the call was the placement
   * alone, and drops made before mix time `reach` hold theirs no longer.
   */
  replayPlace(
    subject: I,
    wanted: number | undefined,
    when: When & { by: PlacedIn },
    reach: number,
    effects: SeekEffects | null = null,
  ): number {
    const had = this.at.get(subject);
    if (had !== undefined) return had;
    const i = this.seat(subject, wanted, when.by, reach);
    this.take(subject, i, when, effects);
    return i;
  }

  /** A view with `subject` placed as `replayPlace` would place it, private to a projection's stage. */
  withPlace(subject: I, wanted: number, by: PlacedIn, reach: number): Places<I> {
    const i = this.seat(subject, wanted, by, reach);
    // As `take` leaves it: a reserved one keeps its position, and one handed out again reads what
    // the host's own array holds there, or nothing in the mix's.
    const reserved = this.unplaced.has(i) && this.changed(i) === undefined;
    const changed = this.changed(i);
    const fresh = changed === undefined ? this.gaps.has(i) : changed.fresh === true;
    const positioned = reserved ? this.positioned(i) : !fresh && !this.owned && i < this.n;
    return this.viewChange(subject, i, { held: true, positioned, t: 0 });
  }

  /**
   * The index a call made again gives `subject`: the one held for that call, its first for the
   * subject where it made several, else the one recorded where it is open, else a vacant one.
   */
  private seat(subject: I, wanted: number | undefined, by: PlacedIn, reach: number): number {
    let first: number | undefined;
    let n = Number.POSITIVE_INFINITY;
    const orderOf = (p: Placed<I>): number =>
      p.by === by && isOf(p, subject) ? p.n : Number.POSITIVE_INFINITY;
    if (this.unplaced.size > 0) {
      const reserved = wanted === undefined ? undefined : this.unplaced.get(wanted);
      // A call that is a placement alone made one.
      if (reserved !== undefined && orderOf(reserved) < n && !this.changed(reserved.i))
        return reserved.i;
      for (const p of this.unplaced.values()) {
        const order = orderOf(p);
        if (order >= n || this.changed(p.i)) continue;
        n = order;
        first = p.i;
      }
    }
    if (first !== undefined) return first;
    return wanted !== undefined && this.opens(wanted, reach) ? wanted : this.vacant(reach);
  }

  /** What a projection did to index `i` by this view's stage; undefined on the live places. */
  private changed(i: number): Seat | undefined {
    const c = this.changes;
    return c === undefined ? undefined : changeAt(c.state.byIndex.get(i), c.version);
  }

  /** Whether index `i` can be given out, a drop before mix time `reach` holding none. */
  private opens(i: number, reach: number): boolean {
    const seat = this.changed(i);
    if (seat !== undefined) return !seat.held && (seat.fresh === true || seat.t < reach);
    if (i >= this.n) return true;
    if (this.unplaced.has(i)) return false;
    return this.free.includes(i) || this.parked.some((p) => p.i === i && p.t < reach);
  }

  /** The index a new subject takes: the one let go of last, else one past the list. */
  private vacant(reach: number): number {
    const changes = this.changes;
    if (changes !== undefined) {
      let last: number | undefined;
      let version = 0;
      for (const i of changes.state.byIndex.keys()) {
        const seat = this.changed(i);
        if (seat === undefined || seat.held || seat.version < version) continue;
        if (seat.fresh !== true && !(seat.t < reach)) continue;
        last = i;
        version = seat.version;
      }
      if (last !== undefined) return last;
    }
    if (reach > Number.NEGATIVE_INFINITY) {
      for (let k = this.parked.length - 1; k >= 0; k--) {
        const { i, t } = this.parked[k] as Parked<I>;
        if (t < reach && this.changed(i) === undefined) return i;
      }
    }
    for (let k = this.free.length - 1; k >= 0; k--) {
      const i = this.free[k] as number;
      if (this.changed(i) === undefined) return i;
    }
    return this.n;
  }

  /** Gives `subject` index `i`, which `seat` or `place` chose, wherever it was held. */
  private take(
    subject: I,
    i: number,
    when: (When & { by: PlacedIn }) | undefined,
    effects: SeekEffects | null = null,
  ): void {
    let undoReuse: (() => void) | undefined;
    const reserved = this.unplaced.get(i);
    if (reserved !== undefined) this.unplaced.delete(i);
    else if (i >= this.n) {
      skipped(this.n, i, (gap) => {
        this.free.push(gap);
        this.gaps.add(gap);
        if (!this.owned) this.unpositioned.add(gap);
      });
      this.n = i + 1;
      if (!this.owned) this.unpositioned.add(i);
    } else {
      const { free, parked } = this;
      let k = free.lastIndexOf(i);
      if (k < 0) {
        // Still held for a drop out of reach, which no sync has let go of yet.
        const at = parked.findIndex((p) => p.i === i);
        const [expired] = parked.splice(at, 1);
        if (expired !== undefined && effects !== null) {
          const oldRelease = expired.origin?.released;
          const oldPosition = this.xy.slice(i * this.axes, (i + 1) * this.axes);
          const unpositioned = this.unpositioned.has(i);
          undoReuse = () => {
            this.parked.splice(at, 0, expired);
            const origin = expired.origin;
            if (origin !== undefined) {
              if (oldRelease === undefined) delete origin.released;
              else origin.released = oldRelease;
            }
            if (oldPosition.length > 0) this.xy.set(oldPosition, i * this.axes);
            if (unpositioned) this.unpositioned.add(i);
            else this.unpositioned.delete(i);
            this.dirty = true;
          };
        }
        if (expired?.origin !== undefined) expired.origin.released = true;
        this.release(i);
        k = free.length - 1;
      }
      if (k === free.length - 1) free.pop();
      else free.splice(k, 1);
      if (!this.gaps.delete(i) && this.unpositioned.delete(i)) this.dirty = true;
    }
    this.room(i + 1);
    this.at.set(subject, i);
    this.viewed = null;
    let placement: Placed<I> | undefined;
    if (when !== undefined) {
      const { by, seq, t, early, dropOrder } = when;
      const n = reserved?.n ?? ++this.made;
      placement = { ref: reference(subject), i, seq, t, early, dropOrder, by, n };
      if (undoReuse !== undefined && effects !== null) {
        const entry = placement;
        entry.undoReuse = undoReuse;
        effects.defer(() => {
          delete entry.undoReuse;
        });
      }
      this.placed.push(placement);
    }
    this.hold(subject, i, placement);
  }

  private hold(subject: I, i: number, origin?: Placed<I>): void {
    const slot = this.slotOf(subject);
    if (slot >= 0) this.numbered(slot, i);
    const object = isReference(subject);
    if (this.refs !== null) this.refs[i] = object ? new WeakRef(subject as object) : subject;
    const token = { i, origin };
    this.tokens[i] = token;
    if (!object) return;
    this.registry ??= new FinalizationRegistry((t) => {
      if (this.tokens[t.i] === t) this.release(t.i);
    });
    this.registry.register(subject as object, token, token);
  }

  /** Room for indices below `n`; the mix's own positions start as no position, NaN. */
  private room(n: number): void {
    if (this.slots.length < n) {
      const slots = new Int32Array(Math.max(n, this.slots.length * 2)).fill(-1);
      slots.set(this.slots);
      this.slots = slots;
    }
    const a = this.axes;
    if (this.owned && this.xy.length < a * n) {
      const xy = new Float64Array(Math.max(a * n, this.xy.length * 2, 32)).fill(Number.NaN);
      xy.set(this.xy);
      this.xy = xy;
    }
  }

  /** The lanes numbered `subject`: its place, if it has one, reads the number from now on. */
  number(subject: I, slot: number): void {
    const i = this.at.get(subject);
    if (i !== undefined) this.numbered(slot, i);
  }

  private numbered(slot: number, i: number): void {
    if (slot >= this.placeOf.length) {
      const grown = new Int32Array(Math.max(slot + 1, this.placeOf.length * 2, 64)).fill(-1);
      grown.set(this.placeOf);
      this.placeOf = grown;
    }
    this.placeOf[slot] = i;
    this.slots[i] = slot;
  }

  /** The lanes let lane number `slot` go. */
  forgot(slot: number): void {
    if (slot >= this.placeOf.length) return;
    const i = this.placeOf[slot] as number;
    if (i < 0) return;
    this.placeOf[slot] = -1;
    if (this.slots[i] === slot) this.slots[i] = -1;
  }

  /**
   * The host dropped `subject`: its index is freed. Given the drop's frame and mix time, under
   * history, the index and its position are held for it instead, while a seek back may reach it.
   */
  drop(subject: I, when?: When): void {
    const i = this.at.get(subject);
    if (i === undefined) return;
    this.at.delete(subject);
    const token = this.tokens[i];
    if (token !== undefined) this.registry?.unregister(token);
    if (when === undefined) {
      this.release(i);
      return;
    }
    this.parked.push({ ref: reference(subject), i, ...when, origin: token?.origin });
    this.viewed = null;
    this.clearIndex(i);
  }

  /**
   * Frees the indices held for drops made before mix time `reach`, which no seek back reaches, and
   * those reserved for calls no seek forward makes again.
   */
  pruneHeld(reach: number, frames: Frames, paused?: { at: number; seq: number }): void {
    if (paused !== undefined && this.prunedAt !== paused.seq) this.prune(reach, frames, paused);
  }

  prune(reach: number, frames: Frames, paused?: { at: number; seq: number }): void {
    this.prunedAt = paused?.seq;
    let anchor: Frame | undefined;
    const pastPause = (p: Parked<I>): boolean =>
      paused !== undefined && p.t === paused.at && p.seq < paused.seq;
    if (this.parked.length > 0)
      this.parked = this.parked.filter((p) => {
        if (p.t >= reach && subjectOf(p) !== collected) {
          if (!pastPause(p)) return true;
          anchor ??= frames.landingAt(reach);
          if (frames.landsBeforeChange(anchor, reach, p.origin?.seq ?? -Infinity, p.seq, !p.early))
            return true;
        }
        if (p.origin !== undefined) p.origin.released = true;
        this.release(p.i);
        this.viewed = null;
        return false;
      });
    if (this.placed.length > 0)
      this.placed = this.placed.filter((p) => {
        if (p.released || p.t < reach) return false;
        if (!pastPause(p)) return true;
        anchor ??= frames.landingAt(reach);
        return frames.landsBeforeChange(anchor, reach, -Infinity, p.seq, !p.early);
      });
    this.lapse(reach);
  }

  /**
   * Frees each reserved index placed before mix time `reach`, or whose subject or calls are gone. Its
   * frame was cut by the seek that took it back, so no frame held at a paused time speaks for it.
   */
  private lapse(reach: number): void {
    for (const p of this.unplaced.values())
      if (p.t < reach || subjectOf(p) === collected || !playable(p)) {
        this.release(p.i);
        this.unplaced.delete(p.i);
      }
  }

  /** A seek back to the end of frame `seq`: a subject dropped after it has its index again. */
  back(seq: number, dropOrder?: number): void {
    const cut = { seq, strict: false, dropOrder };
    for (let i = this.placed.length - 1; i >= 0; i--) {
      const p = this.placed[i] as Placed<I>;
      if (within(cut, p.seq, p.early, p.dropOrder)) break;
      const subject = subjectOf(p);
      this.placed.pop();
      if (p.undoReuse === undefined && (subject === collected || p.released)) continue;
      if (subject !== collected && this.at.get(subject) === p.i) {
        this.at.delete(subject);
        const token = this.tokens[p.i];
        if (token !== undefined) this.registry?.unregister(token);
        this.clearIndex(p.i);
      }
      if (p.undoReuse === undefined) this.unplaced.set(p.i, p);
      else {
        this.unplaced.delete(p.i);
        p.undoReuse();
      }
    }
    const parked = this.parked;
    // Latest first, so a subject dropped twice since ends at the index it had before the first.
    for (let n = parked.length - 1; n >= 0; n--) {
      const p = parked[n] as Parked<I>;
      if (within(cut, p.seq, p.early, p.dropOrder) || this.unplaced.has(p.i)) continue;
      const subject = subjectOf(p);
      if (subject === collected) {
        this.release(p.i);
        continue;
      }
      const had = this.at.get(subject);
      if (had !== undefined) this.drop(subject);
      this.at.set(subject, p.i);
      this.hold(subject, p.i, p.origin);
    }
    this.parked = parked.filter((p) => within(cut, p.seq, p.early, p.dropOrder));
    this.lapse(Number.NEGATIVE_INFINITY);
    this.viewed = null;
  }

  /**
   * The indices as a read back to `cut` finds them: these, or, where a subject was dropped after
   * it, a view giving that subject its index again.
   */
  backTo(cut: Cut): Places<I> {
    if (this.parked.length === 0 && this.placed.length === 0) return this;
    if (this.viewed?.cut === cut) return this.viewed.view;
    const after = this.parked.filter((p) => !within(cut, p.seq, p.early, p.dropOrder));
    const late = this.placed.filter(
      (p) => !p.released && !within(cut, p.seq, p.early, p.dropOrder),
    );
    const view = after.length === 0 && late.length === 0 ? this : this.viewWith(after, late);
    this.viewed = { cut, view };
    return view;
  }

  /** The last view `backTo` made, and the cut it read, until an index is held or given back. */
  private viewed: { cut: Cut; view: Places<I> } | null = null;

  private viewWith(after: Parked<I>[], late: Parked<I>[]): Places<I> {
    const base = this.at;
    const parked = new Store<I, number>();
    const holders = new Map<number, Parked<I>>();
    for (const p of after) {
      const subject = subjectOf(p);
      if (subject !== collected && !parked.has(subject)) {
        parked.set(subject, p.i);
        holders.set(p.i, p);
      }
    }
    const at = Object.create(base) as Store<I, number>;
    const hidden = new Set(late.filter((p) => subjectOf(p) !== collected).map((p) => p.i));
    at.get = (subject: I) => {
      const i = parked.get(subject) ?? base.get(subject);
      return i === undefined || hidden.has(i) ? undefined : i;
    };
    const view = Object.create(this) as Places<I>;
    view.at = at;
    view.holderAt = (i) => (hidden.has(i) ? undefined : (holders.get(i) ?? this.holderAt(i)));
    view.changes = undefined;
    return view;
  }

  private changes?: { state: Changes<I>; version: number };

  /** A drop projected at mix time `t` masks one key while leaving earlier stages' lookups intact. */
  without(subject: I, t: number): Places<I> {
    return this.viewChange(subject, undefined, { held: false, positioned: false, t });
  }

  private viewChange(
    subject: I,
    index: number | undefined,
    seat: Omit<Seat, 'version'>,
  ): Places<I> {
    const previous = this.changes;
    const version = previous?.version ?? 0;
    let state: Changes<I> = previous?.state ?? {
      base: this,
      last: 0,
      bySubject: new Map(),
      byIndex: new Map(),
    };
    const was = changeAt(state.bySubject.get(subject), version);
    if (was !== undefined && was.index === index) return this;
    // An earlier stage can branch without inheriting the later stage's placements or drops.
    if (state.last > version)
      state = {
        base: state.base,
        last: version,
        bySubject: changesTo(state.bySubject, version),
        byIndex: changesTo(state.byIndex, version),
      };
    const { base, bySubject, byIndex } = state;
    const next = ++state.last;
    const i = index ?? this.at.get(subject);
    note(bySubject, subject, { version: next, index });
    if (index !== undefined && index > this.n)
      skipped(this.n, index, (gap) =>
        note(byIndex, gap, { version: next, held: false, positioned: false, t: 0, fresh: true }),
      );
    if (i !== undefined) note(byIndex, i, { version: next, ...seat });
    const at = Object.create(base.at) as Store<I, number>;
    at.get = (s: I) => {
      const p = changeAt(bySubject.get(s), next);
      return p === undefined ? base.at.get(s) : p.index;
    };
    const view = Object.create(base) as Places<I>;
    view.at = at;
    view.holderAt = (i) => {
      const entry = changeAt(byIndex.get(i), next);
      return entry === undefined ? base.holderAt(i) : entry.held ? entry : undefined;
    };
    view.n = index === undefined ? this.n : Math.max(this.n, index + 1);
    view.positioned = (i: number) => {
      const seat = changeAt(byIndex.get(i), next);
      return seat?.held === true ? seat.positioned && base.hasRoom(i) : base.positioned(i);
    };
    view.changes = { state, version: next };
    return view;
  }

  /** Frees index `i`, its subject dropped or collected. */
  private release(i: number): void {
    this.clearIndex(i);
    // The host's own array is the host's: a reused index reads whatever it holds there.
    if (this.owned) this.put(i, Number.NaN, Number.NaN, Number.NaN);
    this.free.push(i);
  }

  private clearIndex(i: number): void {
    this.tokens[i] = undefined;
    if (this.refs !== null) this.refs[i] = undefined;
    const slot = this.slots[i] as number;
    if (slot >= 0) this.placeOf[slot] = -1;
    this.slots[i] = -1;
  }

  /** The identity of the placement currently holding this index, if any. */
  holderAt(i: number): object | undefined {
    return this.tokens[i];
  }

  /** The subject at index `i`, where it is still held; only outside production. */
  subjectAt(i: number): I | typeof absent {
    if (this.refs === null) return absent;
    const ref = this.refs[i];
    if (ref instanceof WeakRef) {
      const subject = ref.deref() as I | undefined;
      if (subject === undefined) return absent;
      return this.at.get(subject) === i ? subject : absent;
    }
    const subject = ref as I;
    return this.at.get(subject) === i ? subject : absent;
  }

  /** Whether `subject` is within `r` of (`x`, `y`, `z`), by the same test `query` makes. */
  inside(subject: I, x: number, y: number, z: number, r: number, r2: number): boolean {
    const i = this.at.get(subject);
    if (i === undefined || !this.positioned(i)) return false;
    return this.withinRadius(i, x, y, z, r, r2);
  }

  override put(i: number, x: number, y: number, z: number): void {
    this.unpositioned.delete(i);
    super.put(i, x, y, z);
  }

  override positioned(i: number): boolean {
    return this.hasRoom(i) && !this.unpositioned.has(i);
  }

  /** Whether the positions have room for index `i`. */
  hasRoom(i: number): boolean {
    return this.axes * (i + 1) <= this.xy.length;
  }
}
