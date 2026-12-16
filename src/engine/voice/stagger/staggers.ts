import { Store } from '../../history/seek/store.js';

/** Past this many entries let go of at the front, the list is closed up, once they are half of it. */
const SLACK = 512;

/** Made where the mix now stands. */
const GIVEN = 0;
/** Taken off by a seek back, for the replay to make again. */
const AHEAD = 1;
/** Made again by a replay, or let go of. */
const SPENT = 2;

/** A `stagger` answer, or, with `leaves`, the subject leaving the voice: faded out or dropped. */
interface Entry<I> {
  readonly subject: I;
  readonly at: number;
  readonly seq: number;
  readonly delay: number;
  readonly leaves: boolean;
  trace?: true;
  state: typeof GIVEN | typeof AHEAD | typeof SPENT;
}

export interface PackedStaggers<K> {
  entries: {
    key: K;
    at: number | null;
    seq: number;
    delay: number | null | string;
    ahead: boolean;
    reserved?: true;
    trace?: true;
  }[];
  sought?: number;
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
  private reserved = new Map<I, Entry<I>>();
  private head = 0;
  /** Replay consumption can leave spent entries behind answers still inside the window. */
  private consumed = 0;
  /** By subject, the entries a replay has still to make, next first. */
  private ahead = new Store<I, Entry<I>[]>();
  /** By subject, its latest entry where the mix now stands. */
  private last = new Store<I, Entry<I>>();
  /** The frame the latest seek back went to; -Infinity before one. */
  private sought = Number.NEGATIVE_INFINITY;
  /** How many entries are kept, given or ahead. */
  size = 0;

  /** Keeps the journal and each entry's replay state when a voice leaves memory. */
  pack<K>(keyOf: (subject: I) => K): PackedStaggers<K> {
    const entries: PackedStaggers<K>['entries'] = [];
    const packEntry = (e: Entry<I>, reserved?: true) => {
      entries.push({
        key: keyOf(e.subject),
        at: Number.isNaN(e.at) ? null : e.at,
        seq: e.seq,
        delay: e.leaves ? null : Number.isFinite(e.delay) ? e.delay : String(e.delay),
        ahead: e.state === AHEAD,
        ...(reserved ? { reserved } : {}),
        ...(e.trace === true ? { trace: true } : {}),
      });
    };
    for (let i = this.head; i < this.list.length; i++) {
      const e = this.list[i];
      if (e !== undefined && e.state !== SPENT) packEntry(e);
    }
    for (const e of this.reserved.values()) packEntry(e, true);
    return { entries, ...(Number.isFinite(this.sought) ? { sought: this.sought } : {}) };
  }

  static unpack<I, K>(packed: PackedStaggers<K>, subjectOf: (key: K) => I): Staggers<I> {
    const journal = new Staggers<I>();
    journal.sought = packed.sought ?? Number.NEGATIVE_INFINITY;
    for (const e of packed.entries) {
      const subject = subjectOf(e.key);
      const delay = e.delay === null ? Number.NaN : Number(e.delay);
      const at = e.at ?? Number.NaN;
      const reach = Number.NEGATIVE_INFINITY;
      if (e.reserved) journal.hold(subject, at, e.seq, delay, reach, -Infinity, e.trace);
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
    const had = this.standing(subject);
    if (had !== undefined) return had;
    const queue = this.ahead.get(subject);
    if (queue === undefined) return this.takeReservation(subject);
    let found: number | undefined;
    while (found === undefined && queue.length > 0) {
      const e = queue.shift() as Entry<I>;
      this.spend(e);
      this.consumed++;
      if (!isLeaving(e)) found = e.delay;
    }
    if (queue.length === 0) this.ahead.delete(subject);
    return found ?? this.takeReservation(subject);
  }

  /**
   * The answer a replay gives at its next meeting of `subject`, left for it; with `left`, at the
   * meeting after it next leaves. Undefined where it has none.
   */
  next(subject: I, left = false, at?: number): number | undefined {
    // Nothing is ahead of a mix that never went back, and nothing left standing.
    if (!left && this.sought === Number.NEGATIVE_INFINITY) return this.reserved.get(subject)?.delay;
    const queue = this.ahead.get(subject);
    let from = 0;
    let past = !left;
    if (at !== undefined && queue !== undefined) {
      for (let i = 0; i < queue.length; i++) {
        const e = queue[i] as Entry<I>;
        if (isLeaving(e) && e.at <= at) {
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
        if (at !== undefined) break;
        past = true;
      } else if (past) return e.delay;
    }
    return past ? this.reserved.get(subject)?.delay : undefined;
  }

  /** The answer a seek back left standing for a subject whose record it could not put back. */
  private standing(subject: I): number | undefined {
    const had = this.last.get(subject);
    return had !== undefined && had.state === GIVEN && had.seq <= this.sought && !isLeaving(had)
      ? had.delay
      : undefined;
  }

  /** Keeps an answer given at mix time `at` in frame `seq`, letting go of those from before `reach`. */
  give(subject: I, at: number, seq: number, delay: number, reach: number, first = -Infinity): void {
    this.last.set(subject, this.push(subject, at, seq, delay, GIVEN, reach, first));
  }

  /**
   * Keeps that `subject` left the voice, where it had an answer to leave, so its next meeting asks
   * afresh. A replay's leaving makes the one ahead again, and with it any answer before it that a
   * record put back already holds.
   */
  leave(subject: I, at: number, seq: number, reach: number, first = -Infinity, met = false): void {
    this.takeReservation(subject);
    const queue = this.ahead.get(subject);
    let again = false;
    if (queue?.some(isLeaving)) {
      again = true;
      for (;;) {
        const e = queue.shift() as Entry<I>;
        this.spend(e);
        this.consumed++;
        if (isLeaving(e)) break;
      }
      if (queue.length === 0) this.ahead.delete(subject);
    }
    const had = this.last.get(subject);
    if (again || (had === undefined ? met : !isLeaving(had)))
      this.last.set(subject, this.push(subject, at, seq, Number.NaN, GIVEN, reach, first, true));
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
      ...(trace ? { trace } : {}),
    });
    this.size++;
  }

  retainReservation(subject: I): void {
    const e = this.reserved.get(subject);
    if (e !== undefined) delete e.trace;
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

  /** Takes the replaced future off the journal and returns how to put it back. */
  fork(): (() => void) | undefined {
    const future: Entry<I>[] = [];
    for (let i = this.head; i < this.list.length; i++) {
      const e = this.list[i];
      if (e?.state !== AHEAD || e.seq <= this.sought) continue;
      future.push(e);
      this.remove(i, e);
    }
    if (future.length === 0) return undefined;
    return () => {
      for (const e of future) {
        const seq = Math.max(e.seq, this.sought + 1);
        this.enqueue(
          this.push(e.subject, e.at, seq, e.delay, AHEAD, -Infinity, -Infinity, e.leaves),
        );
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
      if (tail !== undefined && (e.at < tail.at || e.seq < tail.seq)) this.ordered = false;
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
    leaves = false,
  ): Entry<I> {
    this.prune(reach, first);
    const tail = this.list.at(-1);
    if (tail !== undefined && (at < tail.at || seq < tail.seq || Number.isNaN(at)))
      this.ordered = false;
    const e: Entry<I> = { subject, at, seq, delay, state, leaves };
    this.list.push(e);
    this.size++;
    return e;
  }

  /** Lets go of entries no longer covered by either the time or frame window. */
  prune(reach: number, first = -Infinity): void {
    const list = this.list;
    const compact = !this.ordered || this.consumed >= 32;
    for (let i = this.head; i < list.length; i++) {
      const e = list[i];
      if (e === undefined) continue;
      if (e.state === SPENT || Number.isNaN(e.at) || e.at <= reach || e.seq < first)
        this.remove(i, e);
      else if (!compact) break;
    }
    while (this.head < list.length && list[this.head] === undefined) this.head++;
    for (const [subject, e] of this.reserved)
      if (e.trace && (Number.isNaN(e.at) || e.at <= reach || e.seq < first))
        this.takeReservation(subject);
    if (compact || (this.head >= SLACK && this.head * 2 >= list.length)) {
      this.list = list.filter((e) => e !== undefined);
      this.head = 0;
      this.consumed = 0;
    }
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
