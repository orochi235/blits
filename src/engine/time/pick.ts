import type { Query } from '../../types.js';
import type { Announced } from './transport/announce.js';

type AnnouncementSource = { readonly order: Announced['order']; readonly slot: Announced['slot'] };

export type MarkClock = 'mix' | 'sibling' | 'floor';

/** Whether a known next candidate has yet to reach the query's cutoff. */
export function meetsNext(mark: number, cutoff: number): boolean {
  return mark >= cutoff;
}

/**
 * Picks among the times a query meets, as its resolver says, in the order they are met. A time not
 * yet known from a voice that has left will never be: `left` tells it apart from one still to come.
 */
export class Pick {
  any = false;
  firstOrder = Number.POSITIVE_INFINITY;
  lastOrder = Number.NEGATIVE_INFINITY;
  first: number | undefined;
  last: number | undefined;
  firstLeft = false;
  lastLeft = false;
  private firstClock: MarkClock = 'mix';
  private lastClock: MarkClock = 'mix';
  private pickedClock: MarkClock = 'mix';
  /** Whether a time it met is still to be known. */
  open = false;
  pick: number | undefined;
  announcement: AnnouncementSource | undefined;
  constructor(
    readonly resolver: NonNullable<Query['resolver']>,
    readonly now: number,
  ) {}
  take(
    order: number,
    t: number | undefined,
    left = false,
    clock: MarkClock = 'mix',
    announcement?: AnnouncementSource,
  ): void {
    this.any = true;
    if (order < this.firstOrder) {
      this.firstOrder = order;
      this.first = t;
      this.firstLeft = left;
      this.firstClock = clock;
    }
    if (order > this.lastOrder) {
      this.lastOrder = order;
      this.last = t;
      this.lastLeft = left;
      this.lastClock = clock;
    }
    if (t !== undefined) this.consider(t, clock, announcement);
    else if (!left) this.open = true;
  }
  /** Takes what `o` picked as though its times had been met here. */
  merge(o: Pick): void {
    if (!o.any) return;
    this.any = true;
    if (o.firstOrder < this.firstOrder) {
      this.firstOrder = o.firstOrder;
      this.first = o.first;
      this.firstLeft = o.firstLeft;
      this.firstClock = o.firstClock;
    }
    if (o.lastOrder > this.lastOrder) {
      this.lastOrder = o.lastOrder;
      this.last = o.last;
      this.lastLeft = o.lastLeft;
      this.lastClock = o.lastClock;
    }
    if (o.open) this.open = true;
    if (o.pick !== undefined) this.consider(o.pick, o.pickedClock);
  }
  private consider(t: number, clock: MarkClock, announcement?: AnnouncementSource): void {
    const p = this.pick;
    if (
      this.resolver === 'earliest'
        ? p === undefined || t < p
        : this.resolver === 'latest'
          ? p === undefined || t > p
          : this.resolver === 'next' && meetsNext(t, this.now) && (p === undefined || t < p)
    ) {
      this.pick = t;
      this.announcement = announcement;
      this.pickedClock = clock;
    }
  }
  /** Whether the selected mark was expressed on the asker's owner's own clock. */
  get clock(): MarkClock {
    if (this.resolver === 'first') return this.firstClock;
    if (this.resolver === 'last') return this.lastClock;
    return this.pickedClock;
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
