import type { Frames } from '../../history/frames.js';
import { Store } from '../../history/seek/store.js';

/** Past this many entries let go of at the front, the list is closed up, once they are half of it. */
const SLACK = 512;

/** Made where the mix now stands. */
const GIVEN = 0;
/** Taken off by a seek back, for the replay to make again. */
const AHEAD = 1;
/** Made again by a replay, or let go of. */
const SPENT = 2;

/**
 * Where on the tape an entry was made: the stamp `k` of the last call made by then, and the clock time
 * `t`, host time `u` and frame `seq` of its moment. Rate 0 holds `t` across frames, and two syncs can
 * share `u`, so only all of them tell each frame apart.
 */
export interface Place {
  readonly k: number;
  readonly t: number;
  readonly u: number;
  readonly seq: number;
  readonly call?: true;
}

/** A place in the same stretch between calls as `k`, before any frame of it or after them all. */
const edge = (k: number, t: number, end: number): Place => ({ k, t, u: end, seq: end });

/** Before any call, so on every branch. */
const START = edge(Number.NEGATIVE_INFINITY, Number.NEGATIVE_INFINITY, Number.NEGATIVE_INFINITY);

/** Whether `a` comes before `b`, with `same` the answer for one and the same frame. */
export function placedBefore(a: Place, b: Place, same: boolean): boolean {
  if (a.k !== b.k) return a.k < b.k;
  // Before the first sync the clock reads NaN, and every other time is after that.
  if (a.t !== b.t && !(Number.isNaN(a.t) && Number.isNaN(b.t))) return !(a.t > b.t);
  if (a.u !== b.u && !(Number.isNaN(a.u) && Number.isNaN(b.u))) return !(a.u > b.u);
  return a.seq === b.seq ? same : a.seq < b.seq;
}

/**
 * Whether an entry was made by the place two branches part at, so both hold it. A leaving made in
 * that very frame is the work of the call that starts its branch.
 */
const sharedBy = (e: Entry<unknown>, parting: Place): boolean =>
  placedBefore(e.place, parting, !e.leaves);

/** A `stagger` answer, or, with `leaves`, the subject leaving the voice: faded out or dropped. */
interface Entry<I> {
  readonly subject: I;
  readonly at: number;
  readonly seq: number;
  readonly delay: number;
  readonly leaves: boolean;
  readonly place: Place;
  trace?: true;
  state: typeof GIVEN | typeof AHEAD | typeof SPENT;
}

/** Answers one voice had ahead, taken off its journal, in the order they were made. */
export class Future<I> {
  private bySubject: Map<I, Entry<I>[]> | null = null;

  constructor(readonly entries: readonly Entry<I>[]) {}

  /** Splits it into what was made by `parting` and what was made after. */
  split(parting: Place): [by: Future<I>, after: Future<I>] {
    const by: Entry<I>[] = [];
    const after: Entry<I>[] = [];
    for (const e of this.entries) (sharedBy(e, parting) ? by : after).push(e);
    return [new Future(by), new Future(after)];
  }

  /** Those of `subject`, next first. */
  of(subject: I): readonly Entry<I>[] {
    if (this.bySubject === null) {
      this.bySubject = new Map();
      for (const e of this.entries) {
        const queue = this.bySubject.get(e.subject);
        if (queue === undefined) this.bySubject.set(e.subject, [e]);
        else queue.push(e);
      }
    }
    return this.bySubject.get(subject) ?? [];
  }
}

/** Those of `queue` made by `parting`. */
export const madeBy = <I>(queue: readonly Entry<I>[], parting: Place): readonly Entry<I>[] =>
  queue.filter((e) => sharedBy(e, parting));

export interface PackedStaggers<K> {
  entries: {
    key: K;
    at: number | null;
    seq: number;
    clock?: number;
    host?: number;
    frame?: number;
    delay: number | null | string;
    ahead: boolean;
    reserved?: true;
    trace?: true;
    call?: true;
    /** A store written before a place told paused frames apart holds the first two alone. */
    place?: [k: number, t: number, u?: number, seq?: number];
  }[];
  sought?: number;
}

/** A stored place; one with no frame counts as by any frame at its time for an answer, after them for a leaving. */
function placeOf([k, t, u, seq]: [number, number, number?, number?], leaves: boolean): Place {
  if (u !== undefined && seq !== undefined) return { k, t, u, seq };
  return edge(k, t, leaves ? Number.POSITIVE_INFINITY : Number.NEGATIVE_INFINITY);
}

const entryTime = (e: Entry<unknown>): number => (e.place === START ? e.at : e.place.t);

const entryPlace = (e: Entry<unknown>): Place =>
  e.place === START ? { ...START, t: e.at, seq: e.seq } : e.place;

function packEntry<I, K>(
  e: Entry<I>,
  key: K,
  reserved?: true,
): PackedStaggers<K>['entries'][number] {
  return {
    key,
    at: Number.isNaN(e.at) ? null : e.at,
    seq: e.seq,
    delay: e.leaves ? null : Number.isFinite(e.delay) ? e.delay : String(e.delay),
    ahead: e.state === AHEAD,
    ...(reserved ? { reserved } : {}),
    ...(e.place.call === true ? { call: true } : {}),
    ...(e.trace === true ? { trace: true } : {}),
    ...(Number.isFinite(e.place.k) && Number.isFinite(e.place.t)
      ? { place: [e.place.k, e.place.t, e.place.u, e.place.seq] }
      : {
          ...(Number.isFinite(entryTime(e)) ? { clock: entryTime(e) } : {}),
          ...(Number.isFinite(e.place.u) ? { host: e.place.u } : {}),
          ...(Number.isFinite(e.place.seq) ? { frame: e.place.seq } : {}),
        }),
  };
}

const isLeaving = (e: Entry<unknown>): boolean => e.leaves;

/**
 * A voice's `stagger` answers under history, and when each subject left it, in the order made, so a
 * replay after a seek back gives each answer again where the live mix gave it rather than asking.
 * A seek back to frame `seq` takes every entry made after it off, ahead, for the replay to make
 * again in turn. An entry is let go once history no longer reaches the moment it was made: memory
 * follows the history window, not the voice's life.
 */
export class Staggers<I> {
  /** Every entry kept, in the order made; let go of from the front as history lets go of its moment. */
  private list: (Entry<I> | undefined)[] = [];
  private ordered = true;
  private sweptCuts = 0;
  /** Installed by the owning mix only for store-backed history. */
  archive: ((entries: readonly Entry<I>[], reach: number) => void) | null = null;
  private reserved = new Map<I, Entry<I>>();
  private head = 0;
  /** By subject, the entries a replay has still to make, next first. */
  private ahead = new Store<I, Entry<I>[]>();
  /** By subject, its latest entry where the mix now stands. */
  private last = new Store<I, Entry<I>>();
  /** The frame the latest seek back went to; -Infinity before one. */
  private sought = Number.NEGATIVE_INFINITY;
  /** How many entries are kept, given or ahead. */
  size = 0;

  /** Whether a seek has gone back, so answers may wait ahead. */
  get wentBack(): boolean {
    return this.sought !== Number.NEGATIVE_INFINITY;
  }

  /** Keeps the journal and each entry's replay state when a voice leaves memory. */
  pack<K>(keyOf: (subject: I) => K): PackedStaggers<K> {
    const entries: PackedStaggers<K>['entries'] = [];
    for (const e of this.replayOrder()) entries.push(packEntry(e, keyOf(e.subject)));
    for (const e of this.reserved.values()) entries.push(packEntry(e, keyOf(e.subject), true));
    return { entries, ...(Number.isFinite(this.sought) ? { sought: this.sought } : {}) };
  }

  static packEntry = packEntry;

  static unpack<I, K>(packed: PackedStaggers<K>, subjectOf: (key: K) => I): Staggers<I> {
    const journal = new Staggers<I>();
    journal.sought = packed.sought ?? Number.NEGATIVE_INFINITY;
    for (const e of packed.entries) {
      const subject = subjectOf(e.key);
      const delay = e.delay === null ? Number.NaN : Number(e.delay);
      const at = e.at ?? Number.NaN;
      const reach = Number.NEGATIVE_INFINITY;
      const savedPlace =
        e.place === undefined
          ? { ...START, t: e.clock ?? at, u: e.host ?? -Infinity, seq: e.frame ?? e.seq }
          : placeOf(e.place, e.delay === null);
      const place = e.call === true ? { ...savedPlace, call: true as const } : savedPlace;
      if (e.reserved)
        journal.hold(subject, at, e.seq, delay, reach, -Infinity, e.trace, false, place);
      else {
        const entry = journal.push(
          subject,
          at,
          e.seq,
          delay,
          e.ahead ? AHEAD : GIVEN,
          reach,
          -Infinity,
          e.delay === null,
          place,
        );
        if (e.ahead) journal.enqueue(entry);
        else journal.last.set(subject, entry);
      }
    }
    return journal;
  }

  /**
   * The answer the voice gives as it meets `subject` afresh, taken: where a seek back could not put
   * back the record the subject had then, the one that record was made with; else the next a
   * replay has to give; undefined where it is to ask.
   */
  take(subject: I): number | undefined {
    return (
      this.standing(subject) ?? this.takeAhead(subject)?.delay ?? this.takeReservation(subject)
    );
  }

  /** The answer ahead a replay gives next, taken, with the leavings before it. */
  private takeAhead(subject: I): Entry<I> | undefined {
    const queue = this.ahead.get(subject);
    if (queue === undefined) return undefined;
    let found: Entry<I> | undefined;
    while (found === undefined && queue.length > 0) {
      const e = queue.shift() as Entry<I>;
      this.spend(e);
      if (!isLeaving(e)) found = e;
    }
    if (queue.length === 0) this.ahead.delete(subject);
    return found;
  }

  /**
   * Takes the answer kept for a meeting of `subject`, as `take` does, and keeps `delay`, as `give`
   * does. One a replay gives again later than the run it was made in keeps its place on the tape,
   * so every branch that parts after that still has it.
   */
  meet(
    subject: I,
    at: number,
    seq: number,
    delay: number,
    reach: number,
    first: number | undefined,
    place: Place,
  ): void {
    let from = place;
    if (this.standing(subject) === undefined) {
      const e = this.takeAhead(subject);
      if (e === undefined) this.takeReservation(subject);
      else if (placedBefore(e.place, place, false)) from = e.place;
    }
    this.give(subject, at, seq, delay, reach, first, from);
  }

  /**
   * The answer a replay gives at its next meeting of `subject`, left for it; with `left`, at the
   * meeting after it next leaves. Undefined where it has none. A read ahead on a branch the journal
   * does not stand for gives the `queue` it has there.
   */
  next(
    subject: I,
    left = false,
    place?: Place,
    queue: readonly Entry<I>[] | undefined = this.ahead.get(subject),
  ): number | undefined {
    // Nothing is ahead of a mix that never went back, and nothing left standing.
    if (!left && this.sought === Number.NEGATIVE_INFINITY) return this.reserved.get(subject)?.delay;
    let from = 0;
    let past = !left;
    if (place !== undefined && queue !== undefined) {
      for (let i = 0; i < queue.length; i++) {
        const e = queue[i] as Entry<I>;
        if (isLeaving(e) && placedBefore(entryPlace(e), place, true)) {
          from = i + 1;
          past = true;
        }
      }
    }
    if (from === 0 && !left) {
      const had = this.standing(subject);
      if (had !== undefined) return had;
    }
    for (let i = from; i < (queue?.length ?? 0); i++) {
      const e = queue?.[i] as Entry<I>;
      if (isLeaving(e)) {
        if (place !== undefined) break;
        past = true;
      } else if (past) return e.delay;
    }
    return past ? this.reserved.get(subject)?.delay : undefined;
  }

  /** The entries of `subject` a replay has still to make, next first. */
  queued(subject: I): readonly Entry<I>[] {
    return this.ahead.get(subject) ?? [];
  }

  /** The answer a seek back left standing for a subject whose record it could not put back. */
  private standing(subject: I): number | undefined {
    const had = this.last.get(subject);
    return had !== undefined && had.state === GIVEN && had.seq <= this.sought && !isLeaving(had)
      ? had.delay
      : undefined;
  }

  /** Keeps an answer given at mix time `at` in frame `seq`, letting go of those from before `reach`. */
  give(
    subject: I,
    at: number,
    seq: number,
    delay: number,
    reach: number,
    first = -Infinity,
    place = START,
  ): void {
    this.last.set(subject, this.push(subject, at, seq, delay, GIVEN, reach, first, false, place));
  }

  /**
   * Keeps that `subject` left the voice, where it had an answer to leave, so its next meeting asks
   * afresh. A replay's leaving makes the one ahead again, and with it any answer before it that a
   * record put back already holds. One the replay has none of ends the stay the answers ahead
   * made by now were for.
   */
  leave(
    subject: I,
    at: number,
    seq: number,
    reach: number,
    first = -Infinity,
    met = false,
    place = START,
    drop = false,
  ): void {
    this.takeReservation(subject);
    const queue = this.ahead.get(subject);
    let again = false;
    if (queue !== undefined) {
      const cutoff = place === START ? { ...START, t: at, seq } : place;
      const paired = drop ? undefined : queue.find((e) => e.leaves && e.place.k === place.k);
      for (;;) {
        const e = queue[0];
        if (e === undefined || (paired === undefined && !placedBefore(entryPlace(e), cutoff, true)))
          break;
        queue.shift();
        this.spend(e);
        if (e.leaves) {
          again = true;
          break;
        }
      }
    }
    if (queue?.length === 0) this.ahead.delete(subject);
    const had = this.last.get(subject);
    if (again || (had === undefined ? met : !isLeaving(had)))
      this.last.set(
        subject,
        this.push(subject, at, seq, Number.NaN, GIVEN, reach, first, true, place),
      );
  }

  /**
   * Keeps an answer for the next meeting of `subject` to take, as a replay's would be; `swept`
   * where the caller has just let go of those history no longer reaches.
   */
  hold(
    subject: I,
    at: number,
    seq: number,
    delay: number,
    reach: number,
    first = -Infinity,
    trace?: true,
    swept = false,
    place = START,
  ): void {
    if (!swept) this.prune(reach, first);
    this.takeReservation(subject);
    this.reserved.set(subject, {
      subject,
      at,
      seq,
      delay,
      state: AHEAD,
      leaves: false,
      place,
      ...(trace ? { trace } : {}),
    });
    this.size++;
  }

  retainReservation(subject: I): void {
    const e = this.reserved.get(subject);
    if (e?.trace === true) this.reserved.set(subject, { ...e, trace: undefined });
  }

  /** Lets go of the answers kept for meetings to come, as history lets go of the voice. */
  releaseReservations(): void {
    for (const subject of this.reserved.keys()) this.takeReservation(subject);
  }

  private takeReservation(subject: I): number | undefined {
    const e = this.reserved.get(subject);
    if (e === undefined) return undefined;
    this.reserved.delete(subject);
    this.spend(e);
    return e.delay;
  }

  private enqueue(e: Entry<I>): void {
    const queue = this.ahead.get(e.subject);
    if (queue === undefined) this.ahead.set(e.subject, [e]);
    else queue.push(e);
  }

  /** The queued answers a retained projection can read after the journal changes branches. */
  future(): Future<I> | undefined {
    const entries = [...this.replayOrder()].filter((e) => e.state === AHEAD);
    return entries.length === 0 ? undefined : new Future(entries);
  }

  /** Standing entries keep their journal order. Future entries follow each subject's replay queue. */
  private *replayOrder(): IterableIterator<Entry<I>> {
    for (let i = this.head; i < this.list.length; i++) {
      const e = this.list[i];
      if (e?.state === GIVEN) yield e;
      else if (e?.state === AHEAD) {
        const queue = this.ahead.get(e.subject);
        if (queue?.[0] === e) yield* queue;
      }
    }
  }

  /**
   * Takes the future the journal stands for off it from where its branch and another part;
   * undefined where it has none.
   */
  fork(parting: Place): Future<I> | undefined {
    const future: Entry<I>[] = [];
    for (const e of this.replayOrder()) {
      if (e.state === AHEAD && !sharedBy(e, parting)) future.push(e);
    }
    if (future.length === 0) return undefined;
    for (let i = this.head; i < this.list.length; i++) {
      const e = this.list[i];
      if (e?.state !== AHEAD || sharedBy(e, parting)) continue;
      this.remove(i, e);
    }
    return new Future(future);
  }

  /** Puts a branch's future, which `fork` took off, back ahead of where the mix stands. */
  rejoin(future: Future<I>): void {
    for (const e of future.entries) {
      const seq = Math.max(e.seq, this.sought + 1);
      this.enqueue(
        this.push(e.subject, e.at, seq, e.delay, AHEAD, -Infinity, -Infinity, e.leaves, e.place),
      );
    }
  }

  /** Lets go of every entry. */
  clear(): void {
    this.list = [];
    this.ordered = true;
    this.reserved = new Map();
    this.head = 0;
    this.ahead = new Store();
    this.last = new Store();
    this.size = 0;
  }

  /** Returns how to put the journal back as it stands now. */
  save(): () => void {
    const { ordered, sought, size, sweptCuts } = this;
    const list = this.list.slice(this.head);
    const states = list.map((e) => e?.state ?? SPENT);
    const reserved = new Map(this.reserved);
    const subjects = new Map<I, [Entry<I>[] | undefined, Entry<I> | undefined]>();
    for (const e of list)
      if (e !== undefined && !subjects.has(e.subject))
        subjects.set(e.subject, [this.ahead.get(e.subject)?.slice(), this.last.get(e.subject)]);
    return () => {
      this.clear();
      Object.assign(this, { ordered, sought, size, sweptCuts, list, reserved });
      list.forEach((e, i) => {
        if (e !== undefined) e.state = states[i] as Entry<I>['state'];
      });
      for (const e of reserved.values()) e.state = AHEAD;
      for (const [subject, [queue, last]] of subjects) {
        if (queue !== undefined) this.ahead.set(subject, queue);
        if (last !== undefined) this.last.set(subject, last);
      }
    };
  }

  /** A seek back to the end of frame `seq`: every entry made after it is ahead, before those already. */
  back(seq: number): void {
    this.sought = seq;
    const list = this.list;
    const moved = new Map<I, Entry<I>[]>();
    const move = (e: Entry<I>) => {
      e.state = AHEAD;
      const m = moved.get(e.subject);
      if (m === undefined) moved.set(e.subject, [e]);
      else m.push(e);
    };
    for (let j = this.head; j < list.length; j++) {
      const e = list[j];
      if (e?.state === GIVEN && e.seq > seq) move(e);
    }
    for (const [subject, e] of this.reserved) {
      if (e.seq <= seq) continue;
      if (e.trace) {
        this.takeReservation(subject);
        continue;
      }
      this.reserved.delete(subject);
      const tail = list.at(-1);
      if (
        tail !== undefined &&
        (entryTime(e) < entryTime(tail) || e.seq < tail.seq || Number.isNaN(entryTime(e)))
      )
        this.ordered = false;
      list.push(e);
      move(e);
    }
    for (const [subject, entries] of moved) {
      const queue = this.ahead.get(subject);
      this.ahead.set(subject, queue === undefined ? entries : entries.concat(queue));
      this.last.delete(subject);
    }
    // Each subject touched stands where its latest entry by the frame sought left it.
    let open = moved.size;
    for (let j = list.length - 1; j >= this.head && open > 0; j--) {
      const e = list[j];
      if (e?.state !== GIVEN || !moved.has(e.subject)) continue;
      if (this.last.get(e.subject) !== undefined) continue;
      this.last.set(e.subject, e);
      open--;
    }
  }

  /** Marks an entry made again or let go of. */
  private spend(e: Entry<I>): void {
    if (e.state === SPENT) return;
    e.state = SPENT;
    this.size--;
  }

  private push(
    subject: I,
    at: number,
    seq: number,
    delay: number,
    state: Entry<I>['state'],
    reach: number,
    first: number,
    leaves: boolean,
    place: Place,
  ): Entry<I> {
    this.prune(reach, first);
    const tail = this.list.at(-1);
    const e: Entry<I> = { subject, at, seq, delay, state, leaves, place };
    if (
      tail !== undefined &&
      (entryTime(e) < entryTime(tail) || seq < tail.seq || Number.isNaN(entryTime(e)))
    )
      this.ordered = false;
    this.list.push(e);
    this.size++;
    return e;
  }

  /**
   * Lets go of entries no longer covered by either the time or frame window. One ahead has the frame
   * number of the run sought over, which frames played since pass at once, so only time lets it go.
   */
  prune(reach: number, first = -Infinity): void {
    const list = this.list;
    const live = this.size - this.reserved.size;
    const compact = !this.ordered || list.length - this.head - live >= 32;
    let outgoing: number[] | undefined;
    for (let i = this.head; i < list.length; i++) {
      const e = list[i];
      if (e === undefined) continue;
      const t = entryTime(e);
      if (e.state === SPENT || Number.isNaN(t)) this.remove(i, e);
      else if (t <= reach || (e.seq < first && e.state !== AHEAD)) {
        if (this.archive === null) this.remove(i, e);
        else {
          outgoing ??= [];
          outgoing.push(i);
        }
      } else if (!compact) break;
    }
    if (outgoing !== undefined) {
      this.archive?.(
        outgoing.map((i) => list[i] as Entry<I>),
        reach,
      );
      for (const i of outgoing) this.remove(i, list[i] as Entry<I>);
    }
    while (this.head < list.length && list[this.head] === undefined) this.head++;
    for (const [subject, e] of this.reserved) {
      if (e.trace !== true) continue;
      const t = entryTime(e);
      if (Number.isNaN(t) || t <= reach || e.seq < first) this.takeReservation(subject);
    }
    if (compact || (this.head >= SLACK && this.head * 2 >= list.length)) {
      this.list = list.filter((e) => e !== undefined);
      this.head = 0;
    }
  }

  /** A held clock can evict a stay from the middle of the frame window. */
  sweepGaps(frames: Frames, reach: number): void {
    if (this.sweptCuts === frames.cuts) return;
    const outgoing = this.archive === null ? null : new Map<number, Entry<I>>();
    const prior = new Map<I, number>();
    const visible = new Set<I>();
    for (let i = this.head; i < this.list.length; i++) {
      const e = this.list[i];
      if (e === undefined || e.state === SPENT) continue;
      if (!e.leaves) {
        if (prior.has(e.subject)) visible.add(e.subject);
        prior.set(e.subject, i);
        continue;
      }
      const start = prior.get(e.subject);
      const answer = start === undefined ? undefined : this.list[start];
      if (
        start !== undefined &&
        answer !== undefined &&
        answer.state === GIVEN &&
        e.state === GIVEN &&
        answer.place.call !== true &&
        e.place.call !== true &&
        !frames.landsBetween(answer.seq, e.seq + 1)
      ) {
        if (outgoing === null) {
          this.remove(start, answer);
          if (!visible.has(e.subject)) this.remove(i, e);
        } else {
          outgoing.set(start, answer);
          if (!visible.has(e.subject)) outgoing.set(i, e);
        }
      }
      prior.delete(e.subject);
      visible.delete(e.subject);
    }
    if (outgoing !== null && outgoing.size !== 0) {
      this.archive?.([...outgoing.values()], reach);
      for (const [i, e] of outgoing) this.remove(i, e);
    }
    this.sweptCuts = frames.cuts;
  }

  private remove(index: number, e: Entry<I>): void {
    this.list[index] = undefined;
    if (e.state === AHEAD) {
      const queue = this.ahead.get(e.subject);
      if (queue !== undefined) {
        queue.splice(queue.indexOf(e), 1);
        if (queue.length === 0) this.ahead.delete(e.subject);
      }
    } else if (e.state === GIVEN && this.last.get(e.subject) === e) this.last.delete(e.subject);
    this.spend(e);
  }
}
