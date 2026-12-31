import type { MarkName, Query } from '../../types.js';
import type { Voice } from '../voice/voice.js';
import { selectedReading } from './origin.js';

/**
 * How a mark reads on its asker's owner's clock: a `mix` time, a `sibling`'s by that clock as it runs, with a
 * `floor` or not, one that `played` by the clock as it ran then, or the reading itself where it is known.
 */
export type MarkClock = 'mix' | 'sibling' | 'floor' | 'played' | number;

/** Whether a known next candidate has yet to reach the query's cutoff. */
export function meetsNext(mark: number, cutoff: number): boolean {
  return mark >= cutoff;
}

/**
 * Picks among the times a query meets, as its resolver says, in the order they are met. A time not
 * yet known from a voice that has left will never be: `left` tells it apart from one still to come.
 */
export class Pick<I = unknown, O = unknown> {
  any = false;
  firstOrder = Number.POSITIVE_INFINITY;
  lastOrder = Number.NEGATIVE_INFINITY;
  first: number | undefined;
  last: number | undefined;
  firstLeft = false;
  lastLeft = false;
  private firstClock: MarkClock = 'mix';
  private lastClock: MarkClock = 'mix';
  private firstAnnounced = false;
  private lastAnnounced = false;
  private pickedClock: MarkClock = 'mix';
  /** Whether a time it met is still to be known. */
  open = false;
  pick: number | undefined;
  order: number | undefined;
  slot: number | undefined;
  announced = false;
  local?: number;
  constructor(
    readonly resolver: NonNullable<Query['resolver']>,
    readonly now: number,
    private readonly owner?: Voice<I, O> | null,
    private readonly mark?: MarkName,
    private readonly sampled = now,
    private readonly early?: number,
  ) {}
  take(
    order: number,
    t: number | undefined,
    left = false,
    clock: MarkClock = 'mix',
    slot?: number,
    announced = false,
    retained = false,
  ): void {
    this.any = true;
    if (order < this.firstOrder) {
      this.firstOrder = order;
      this.first = t;
      this.firstLeft = left;
      this.firstClock = clock;
      this.firstAnnounced = announced;
    }
    if (order > this.lastOrder) {
      this.lastOrder = order;
      this.last = t;
      this.lastLeft = left;
      this.lastClock = clock;
      this.lastAnnounced = announced;
    }
    if (t !== undefined) this.consider(t, clock, order, slot, announced, retained);
    else if (!left) this.open = true;
  }
  /** Takes what `o` picked as though its times had been met here. */
  merge(o: Pick<I, O>): void {
    if (!o.any) return;
    this.any = true;
    if (o.firstOrder < this.firstOrder) {
      this.firstOrder = o.firstOrder;
      this.first = o.first;
      this.firstLeft = o.firstLeft;
      this.firstClock = o.firstClock;
      this.firstAnnounced = o.firstAnnounced;
    }
    if (o.lastOrder > this.lastOrder) {
      this.lastOrder = o.lastOrder;
      this.last = o.last;
      this.lastLeft = o.lastLeft;
      this.lastClock = o.lastClock;
      this.lastAnnounced = o.lastAnnounced;
    }
    if (o.open) this.open = true;
    if (o.pick !== undefined) this.consider(o.pick, o.pickedClock, o.order, o.slot, o.announced);
  }
  private consider(
    t: number,
    clock: MarkClock,
    order?: number,
    slot?: number,
    announced = false,
    retained = false,
  ): void {
    const p = this.pick;
    if (
      this.resolver === 'earliest'
        ? p === undefined || t < p
        : this.resolver === 'latest'
          ? p === undefined || t > p
          : this.resolver === 'next' &&
            (retained || meetsNext(t, this.now)) &&
            (p === undefined || t < p || (retained && t === p))
    ) {
      if (this.owner != null) {
        const local = selectedReading(this.owner, t, this.sampled, clock, this.mark === 'start');
        if (!Number.isFinite(local) && !(local === -Infinity && this.early !== undefined)) {
          this.open = true;
          return;
        }
        this.local = local;
      }
      this.pick = t;
      this.order = order;
      this.slot = slot;
      this.announced = announced;
      this.pickedClock = clock;
    }
  }
  /** Whether the selected mark was expressed on the asker's owner's own clock. */
  get clock(): MarkClock {
    if (this.resolver === 'first') return this.firstClock;
    if (this.resolver === 'last') return this.lastClock;
    return this.pickedClock;
  }
  /** The id of the voice, or the order of the announcement, whose mark it selected. */
  get source(): number | undefined {
    if (this.resolver === 'first') return this.firstOrder;
    if (this.resolver === 'last') return this.lastOrder;
    return this.order;
  }
  /** Whether `source` is an announcement's order. */
  get heard(): boolean {
    if (this.resolver === 'first') return this.firstAnnounced;
    if (this.resolver === 'last') return this.lastAnnounced;
    return this.announced;
  }
  get sibling(): boolean {
    return this.clock !== 'mix';
  }
  /** Undefined while what it picks has no time yet, null where it met nothing that will. */
  answer(): number | undefined | null {
    if (!this.any) return null;
    if (this.resolver === 'first') return this.first ?? (this.firstLeft ? null : undefined);
    if (this.resolver === 'last') return this.last ?? (this.lastLeft ? null : undefined);
    return this.pick ?? (this.open ? undefined : null);
  }
}
