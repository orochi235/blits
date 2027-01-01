import type { Subject } from '../../subject/subject.js';

/** The fewest records listed before those collected or passed are looked for as one joins. */
const FEW = 64;

class WaitingRef extends WeakRef<Subject<unknown>> {
  constructor(
    held: Subject<unknown>,
    public since: number,
  ) {
    super(held);
  }
}

/**
 * A voice's records whose `since` was still ahead when last worked out, which a later start, rate
 * change or seek moves. An object subject's is held weakly, so it goes with its subject as the
 * voice's own hold on it does; any other subject the host lets go of with a drop.
 */
export class Early {
  /**
   * The latest finite `since` listed: the mix time the voice is next visited to let go of those
   * passed. Infinity where none is finite, and -Infinity, due at once, where the one it came from
   * has left and it is to be worked out again.
   */
  until = Number.POSITIVE_INFINITY;
  /** How many records listed count from `until`. */
  private last = 0;
  private readonly strong = new Map<Subject<unknown>, number>();
  private readonly weak = new Set<WaitingRef>();
  private refs: WeakMap<Subject<unknown>, WaitingRef> | null = null;
  private room = FEW;

  /** How many are listed, those collected since the last `prune` among them. */
  get size(): number {
    return this.strong.size + this.weak.size;
  }

  /** Whether the list has doubled since it was last pruned, and is to be before another joins. */
  get full(): boolean {
    return this.size >= this.room;
  }

  /** Lists `held`, `weakly` for an object subject's; true where the voice is due sooner by it. */
  add(held: Subject<unknown>, weakly: boolean): boolean {
    const since = held.since;
    let before: number | undefined;
    if (!weakly) {
      before = this.strong.get(held);
      if (Object.is(before, since)) return false;
      this.strong.set(held, since);
    } else {
      const ref = this.refs?.get(held);
      if (ref === undefined) {
        const entry = new WaitingRef(held, since);
        this.weak.add(entry);
        this.refs ??= new WeakMap();
        this.refs.set(held, entry);
      } else {
        before = ref.since;
        if (Object.is(before, since)) return false;
        ref.since = since;
      }
    }
    if (before !== undefined && this.uncount(before)) return true;
    const none = this.until === Number.POSITIVE_INFINITY;
    if (this.until !== Number.NEGATIVE_INFINITY) this.count(held.since);
    return none && this.until !== Number.POSITIVE_INFINITY;
  }

  /** Takes `held` off; true where the voice is due to work `until` out again. */
  delete(held: Subject<unknown>): boolean {
    const since = this.strong.get(held);
    if (since !== undefined) {
      this.strong.delete(held);
      return this.uncount(since);
    }
    const ref = this.refs?.get(held);
    if (ref === undefined) return false;
    this.refs?.delete(held);
    this.weak.delete(ref);
    return this.uncount(ref.since);
  }

  private uncount(since: number): boolean {
    if (!Number.isFinite(since) || since !== this.until || --this.last > 0) return false;
    this.until = Number.NEGATIVE_INFINITY;
    return true;
  }

  /**
   * Lets go of the records collected and those whose `since` has passed by `now`, NaN for none, once
   * `move` has worked each out again.
   */
  prune(now: number, move?: (held: Subject<unknown>) => void): void {
    this.until = Number.POSITIVE_INFINITY;
    this.last = 0;
    for (const held of this.strong.keys()) {
      move?.(held);
      if (held.since <= now) this.strong.delete(held);
      else {
        if (move !== undefined) this.strong.set(held, held.since);
        this.count(held.since);
      }
    }
    for (const ref of this.weak) {
      const held = ref.deref();
      if (held !== undefined) {
        move?.(held);
        if (!(held.since <= now)) {
          ref.since = held.since;
          this.count(ref.since);
          continue;
        }
        this.refs?.delete(held);
      }
      this.weak.delete(ref);
    }
    this.room = Math.max(FEW, this.size * 2);
  }

  private count(since: number): void {
    if (!Number.isFinite(since)) return;
    if (this.until === Number.POSITIVE_INFINITY || since > this.until) {
      this.until = since;
      this.last = 1;
    } else if (since === this.until) this.last++;
  }
}
