import type { Query } from '../../types.js';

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
  private firstSibling = false;
  private lastSibling = false;
  private pickedSibling = false;
  /** Whether a time it met is still to be known. */
  open = false;
  pick: number | undefined;
  constructor(
    readonly resolver: NonNullable<Query['resolver']>,
    readonly now: number,
  ) {}
  take(order: number, t: number | undefined, left = false, sibling = false): void {
    this.any = true;
    if (order < this.firstOrder) {
      this.firstOrder = order;
      this.first = t;
      this.firstLeft = left;
      this.firstSibling = sibling;
    }
    if (order > this.lastOrder) {
      this.lastOrder = order;
      this.last = t;
      this.lastLeft = left;
      this.lastSibling = sibling;
    }
    if (t !== undefined) this.consider(t, sibling);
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
      this.firstSibling = o.firstSibling;
    }
    if (o.lastOrder > this.lastOrder) {
      this.lastOrder = o.lastOrder;
      this.last = o.last;
      this.lastLeft = o.lastLeft;
      this.lastSibling = o.lastSibling;
    }
    if (o.open) this.open = true;
    if (o.pick !== undefined) this.consider(o.pick, o.pickedSibling);
  }
  private consider(t: number, sibling: boolean): void {
    const p = this.pick;
    if (
      this.resolver === 'earliest'
        ? p === undefined || t < p
        : this.resolver === 'latest'
          ? p === undefined || t > p
          : this.resolver === 'next' && t >= this.now && (p === undefined || t < p)
    ) {
      this.pick = t;
      this.pickedSibling = sibling;
    }
  }
  /** Whether the selected mark was expressed on the asker's owner's own clock. */
  get sibling(): boolean {
    if (this.resolver === 'first') return this.firstSibling;
    if (this.resolver === 'last') return this.lastSibling;
    return this.pickedSibling;
  }
  /** Undefined while what it picks has no time yet, null where it met nothing that will. */
  answer(): number | undefined | null {
    if (!this.any) return null;
    if (this.resolver === 'first') return this.first ?? (this.firstLeft ? null : undefined);
    if (this.resolver === 'last') return this.last ?? (this.lastLeft ? null : undefined);
    return this.pick ?? (this.open ? undefined : null);
  }
}
