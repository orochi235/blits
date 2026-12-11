import { Grid } from '../../../values/geometry/grid.js';
import { type Cut, within } from './cut.js';
import { isReference, Store } from './store.js';

/** An index held for a subject dropped under history, and the frame and mix time of the drop. */
interface Parked<I> {
  ref: { subject: I } | WeakRef<object>;
  i: number;
  seq: number;
  t: number;
  /** Made before its frame was read. */
  early: boolean;
}

type Placement = { version: number; index: number | undefined };
interface Changes<I> {
  base: Places<I>;
  last: number;
  bySubject: Map<I, Placement[]>;
}

const collected = Symbol('collected placement');

function reference<I>(subject: I): Parked<I>['ref'] {
  return isReference(subject) ? new WeakRef(subject) : { subject };
}

function subjectOf<I>(place: Parked<I>): I | typeof collected {
  const ref = place.ref;
  return ref instanceof WeakRef ? ((ref.deref() as I | undefined) ?? collected) : ref.subject;
}

/** The latest change to one subject at a version, if that stage has seen one. */
function placementAt(
  log: readonly Placement[] | undefined,
  version: number,
): Placement | undefined {
  if (log === undefined) return undefined;
  let lo = 0;
  let hi = log.length;
  while (lo < hi) {
    const mid = (lo + hi) >>> 1;
    if ((log[mid] as Placement).version <= version) lo = mid + 1;
    else hi = mid;
  }
  return log[lo - 1];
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
  /** Indices held for subjects dropped while a seek back may still reach the drop. */
  private parked: Parked<I>[] = [];
  /** Placements the current history window can rewind. */
  private placed: Parked<I>[] = [];
  /** Rewound indices reserved for the tape calls that placed them. */
  private readonly unplaced = new Map<number, Parked<I>>();
  /** Whether `xy` is the mix's own, grown as `place` hands out indices, rather than the array `plot` was given. */
  owned = true;
  /**
   * By index, the token its object subject is registered under: a reused index never hears of an
   * old subject's collection.
   */
  private tokens: ({ i: number } | undefined)[] = [];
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
    this.parked = [];
    this.placed = [];
    this.unplaced.clear();
    this.viewed = null;
    for (let i = 0; i < n; i++) {
      const subject = list[i] as I;
      // A subject listed twice is at its last index.
      if (this.at.get(subject) !== i) continue;
      this.hold(subject, i);
    }
    this.n = n;
    this.axes = axes;
    this.xy = xy;
    this.owned = false;
    this.cell = cell;
    this.dirty = true;
  }

  /** `subject`'s index: the one it has, or a new one, a freed index first. */
  place(subject: I): number {
    const had = this.at.get(subject);
    if (had !== undefined) return had;
    for (const p of this.unplaced.values()) {
      const reserved = subjectOf(p);
      if (reserved === collected) {
        this.unplaced.delete(p.i);
        this.release(p.i);
      } else if (reserved === subject || Object.is(reserved, subject)) {
        const index = this.replayPlace(subject, p.i);
        if (this.owned) this.put(index, NaN, NaN, NaN);
        return index;
      }
    }
    const reused = this.free.pop();
    const i = reused ?? this.n++;
    this.room(i + 1);
    this.at.set(subject, i);
    this.hold(subject, i);
    if (this.owned) this.put(i, Number.NaN, Number.NaN, Number.NaN);
    else if (reused === undefined) this.unpositioned.add(i);
    else if (this.unpositioned.delete(i)) this.dirty = true;
    return i;
  }

  /** Tracks a place made after the frame history started keeping. */
  notePlace(subject: I, i: number, when: Omit<Parked<I>, 'ref' | 'i'>): void {
    this.placed.push({ ref: reference(subject), i, ...when });
    this.viewed = null;
  }

  replayPlace(subject: I, i: number): number {
    const had = this.at.get(subject);
    if (had !== undefined) return had;
    const reservation = this.unplaced.get(i);
    const reserved = reservation === undefined ? collected : subjectOf(reservation);
    const free = this.free.indexOf(i);
    if (reserved !== subject && !Object.is(reserved, subject) && free < 0 && i < this.n)
      return this.place(subject);
    if (reservation !== undefined) this.unplaced.delete(i);
    if (free >= 0) {
      this.free.splice(free, 1);
      if (this.unpositioned.delete(i)) this.dirty = true;
    }
    const grows = i >= this.n;
    this.n = Math.max(this.n, i + 1);
    this.room(i + 1);
    if (grows && !this.owned) this.unpositioned.add(i);
    this.at.set(subject, i);
    this.hold(subject, i);
    this.viewed = null;
    return i;
  }

  /** A replayed place is private to this projection stage. */
  withPlace(subject: I, i: number): Places<I> {
    return this.viewChange(subject, i);
  }

  private hold(subject: I, i: number): void {
    const slot = this.slotOf(subject);
    if (slot >= 0) this.numbered(slot, i);
    const object = isReference(subject);
    if (this.refs !== null) this.refs[i] = object ? new WeakRef(subject as object) : subject;
    if (!object) return;
    const token = { i };
    this.tokens[i] = token;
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
  drop(subject: I, when?: { seq: number; t: number; early: boolean }): void {
    const i = this.at.get(subject);
    if (i === undefined) return;
    this.at.delete(subject);
    const token = this.tokens[i];
    if (token !== undefined) this.registry?.unregister(token);
    if (when === undefined) {
      this.release(i);
      return;
    }
    this.parked.push({ ref: reference(subject), i, ...when });
    this.viewed = null;
    this.clearIndex(i);
  }

  /** Frees the indices held for drops made before mix time `reach`, which no seek back reaches. */
  prune(reach: number, paused?: { at: number; seq: number }): void {
    const past = (p: Parked<I>): boolean =>
      p.t < reach || (paused !== undefined && p.t === paused.at && p.seq < paused.seq);
    if (this.parked.length > 0)
      this.parked = this.parked.filter((p) => {
        if (!past(p) && subjectOf(p) !== collected) return true;
        this.release(p.i);
        this.viewed = null;
        return false;
      });
    if (this.placed.length > 0) this.placed = this.placed.filter((p) => !past(p));
    for (const p of this.unplaced.values())
      if (past(p) || subjectOf(p) === collected) {
        this.release(p.i);
        this.unplaced.delete(p.i);
      }
  }

  /** A seek back to the end of frame `seq`: a subject dropped after it has its index again. */
  back(seq: number): void {
    for (let i = this.placed.length - 1; i >= 0; i--) {
      const p = this.placed[i] as Parked<I>;
      if (p.seq <= seq) break;
      const subject = subjectOf(p);
      this.placed.pop();
      if (subject === collected) continue;
      if (this.at.get(subject) === p.i) {
        this.at.delete(subject);
        const token = this.tokens[p.i];
        if (token !== undefined) this.registry?.unregister(token);
        this.clearIndex(p.i);
      }
      this.unplaced.set(p.i, p);
    }
    const parked = this.parked;
    // Latest first, so a subject dropped twice since ends at the index it had before the first.
    for (let n = parked.length - 1; n >= 0; n--) {
      const p = parked[n] as Parked<I>;
      if (p.seq <= seq || this.unplaced.has(p.i)) continue;
      const subject = subjectOf(p);
      if (subject === collected) {
        this.release(p.i);
        continue;
      }
      const had = this.at.get(subject);
      if (had !== undefined) this.drop(subject);
      this.at.set(subject, p.i);
      this.hold(subject, p.i);
    }
    this.parked = parked.filter((p) => p.seq <= seq);
    this.viewed = null;
  }

  /**
   * The indices as a read back to `cut` finds them: these, or, where a subject was dropped after
   * it, a view giving that subject its index again.
   */
  backTo(cut: Cut): Places<I> {
    if (this.parked.length === 0 && this.placed.length === 0) return this;
    if (this.viewed?.cut === cut) return this.viewed.view;
    const after = this.parked.filter((p) => !within(cut, p.seq, p.early));
    const late = this.placed.filter((p) => !within(cut, p.seq, p.early));
    const view = after.length === 0 && late.length === 0 ? this : this.viewWith(after, late);
    this.viewed = { cut, view };
    return view;
  }

  /** The last view `backTo` made, and the cut it read, until an index is held or given back. */
  private viewed: { cut: Cut; view: Places<I> } | null = null;

  private viewWith(after: Parked<I>[], late: Parked<I>[]): Places<I> {
    const base = this.at;
    const parked = new Store<I, number>();
    for (const p of after) {
      const subject = subjectOf(p);
      if (subject !== collected && !parked.has(subject)) parked.set(subject, p.i);
    }
    const at = Object.create(base) as Store<I, number>;
    const hidden = new Set(late.filter((p) => subjectOf(p) !== collected).map((p) => p.i));
    at.get = (subject: I) => {
      const i = parked.get(subject) ?? base.get(subject);
      return i === undefined || hidden.has(i) ? undefined : i;
    };
    const view = Object.create(this) as Places<I>;
    view.at = at;
    view.changes = undefined;
    return view;
  }

  private changes?: { state: Changes<I>; version: number };

  /** A projected drop masks one key while leaving earlier stages' lookups intact. */
  without(subject: I): Places<I> {
    return this.viewChange(subject, undefined);
  }

  private viewChange(subject: I, index: number | undefined): Places<I> {
    const previous = this.changes;
    const version = previous?.version ?? 0;
    let state = previous?.state ?? { base: this, last: 0, bySubject: new Map<I, Placement[]>() };
    const was = placementAt(state.bySubject.get(subject), version);
    if (was !== undefined && was.index === index) return this;
    // An earlier stage can branch without inheriting the later stage's placements or drops.
    if (state.last > version) {
      const bySubject = new Map<I, Placement[]>();
      for (const [s, log] of state.bySubject) {
        const prefix = log.filter((p) => p.version <= version);
        if (prefix.length > 0) bySubject.set(s, prefix);
      }
      state = { base: state.base, last: version, bySubject };
    }
    const { base, bySubject } = state;
    const next = ++state.last;
    const change = { version: next, index };
    const log = bySubject.get(subject);
    if (log === undefined) bySubject.set(subject, [change]);
    else log.push(change);
    const at = Object.create(base.at) as Store<I, number>;
    at.get = (s: I) => {
      const p = placementAt(bySubject.get(s), next);
      return p === undefined ? base.at.get(s) : p.index;
    };
    const view = Object.create(base) as Places<I>;
    view.at = at;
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

  /** The subject at index `i`, where it is still held; only outside production. */
  subjectAt(i: number): I | undefined {
    const ref = this.refs?.[i];
    const s = ref instanceof WeakRef ? (ref.deref() as I | undefined) : ref;
    return s !== undefined && this.at.get(s) === i ? s : undefined;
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
