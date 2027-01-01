import type { Left, Subject } from '../../subject/subject.js';
import type { Frames } from '../frames.js';
import { type Cut, within } from './cut.js';
import { Store } from './store.js';

/** Where a paused mix stands: its mix time, and the oldest frame held there. */
export type Paused = { readonly at: number; readonly seq: number; readonly before: number };

export function passedPaused(paused: Paused | undefined, at: number, seq: number): boolean {
  return paused !== undefined && at === paused.at && seq > paused.before && seq < paused.seq;
}

/**
 * Under history, the records subjects left a voice with, while a seek or a read back may reach
 * them: in the order they left, the oldest let go of from the front, and each subject's found
 * without looking through the others'.
 */
export class Leavings<I> {
  private list: Left<I>[] = [];
  /** How many at the front of `list` have been let go of, cleared out once they are half of it. */
  private head = 0;
  private readonly by = new Store<I, Left<I>[]>();

  static from<I>(entries: readonly Left<I>[]): Leavings<I> | null {
    if (entries.length === 0) return null;
    const out = new Leavings<I>();
    for (const e of entries) out.push(e);
    return out;
  }

  get empty(): boolean {
    return this.list.length === this.head;
  }

  push(e: Left<I>): void {
    this.list.push(e);
    const own = this.by.get(e.subject);
    if (own === undefined) this.by.set(e.subject, [e]);
    else own.push(e);
  }

  private sweptCuts = 0;

  private front(first: number): number {
    let end = this.head;
    while (end < this.list.length && !((this.list[end] as Left<I>).seq >= first)) end++;
    return end;
  }

  /** Finds entries whose entire readable lifetime is in gaps between retained frames. */
  private holes(head: number, frames: Frames, reach: number): Set<Left<I>> | undefined {
    if (frames.cuts === this.sweptCuts) return undefined;
    const anchor = frames.landingAt(reach);
    const previous = new Map<I, number>();
    let holes: Set<Left<I>> | undefined;
    for (let i = head; i < this.list.length; i++) {
      const e = this.list[i] as Left<I>;
      const met = e.held?.metSeq ?? -1;
      const start =
        met >= 0 && Number.isFinite(met)
          ? met
          : Math.min(
              e.ramp?.seq ?? Infinity,
              e.ramp?.asked?.ramp.seq ?? Infinity,
              e.parted?.seq ?? Infinity,
              e.parted?.ramp?.seq ?? Infinity,
              e.parted?.ramp?.asked?.ramp.seq ?? Infinity,
            );
      const prior = previous.get(e.subject) ?? -Infinity;
      previous.set(e.subject, e.seq);
      if (
        !Number.isFinite(start) ||
        frames.landsBeforeChange(anchor, reach, Math.max(start, prior), e.seq, true)
      )
        continue;
      holes ??= new Set();
      holes.add(e);
    }
    return holes;
  }

  /** Visits the records that are about to expire, without changing the live lists. */
  outgoing(
    first: number,
    frames: Frames,
    out: (e: Left<I>) => void,
    reach = Number.NEGATIVE_INFINITY,
  ): void {
    const head = this.front(first);
    for (let i = this.head; i < head; i++) out(this.list[i] as Left<I>);
    const holes = this.holes(head, frames, reach);
    if (holes !== undefined) for (const e of holes) out(e);
  }

  /**
   * Lets go of what `outgoing` visits, handing each to `out` first. One `out` throws at stays,
   * with those after it.
   */
  expire(
    first: number,
    out: ((e: Left<I>) => void) | null = null,
    frames?: Frames,
    reach = Number.NEGATIVE_INFINITY,
  ): void {
    const list = this.list;
    const head = this.front(first);
    while (this.head < head) {
      this.release(list[this.head] as Left<I>, out);
      this.head++;
    }
    if (frames !== undefined && frames.cuts !== this.sweptCuts) {
      const holes = this.holes(head, frames, reach);
      if (holes !== undefined) {
        let read = head;
        let write = head;
        try {
          for (; read < list.length; read++) {
            const e = list[read] as Left<I>;
            if (holes.has(e)) this.release(e, out);
            else list[write++] = e;
          }
        } finally {
          if (write < read) {
            list.copyWithin(write, read);
            list.length -= read - write;
          }
        }
      }
      this.sweptCuts = frames.cuts;
    }
    if (head >= 32 && head * 2 >= list.length) {
      this.list = list.slice(head);
      this.head = 0;
    }
  }

  private release(e: Left<I>, out: ((e: Left<I>) => void) | null): void {
    if (out !== null) out(e);
    this.unindex(e);
  }

  private unindex(e: Left<I>): void {
    const own = this.by.get(e.subject) as Left<I>[];
    if (own.length === 1) this.by.delete(e.subject);
    else if (own[0] === e) own.shift();
    else own.splice(own.indexOf(e), 1);
  }

  /**
   * The record `subject` had at `cut` and left with after it: undefined where it has not left since,
   * so what it has now says, and null where it has but had none then, whatever record it has now.
   * It had none where it left saying only that it had faded out, after `cut`, of a voice that had
   * not met it.
   */
  at(subject: I, cut: Cut): Subject<unknown> | null | undefined {
    const own = this.by.get(subject);
    if (own === undefined) return undefined;
    for (const e of own)
      if (!within(cut, e.seq, e.sync, e.dropOrder))
        return e.held === null ||
          (!e.held.reaches &&
            (e.held.metSeq > cut.seq ||
              (e.held.metSeq < 0 &&
                e.parted !== null &&
                !within(cut, e.parted.seq, e.parted.early ?? e.sync))))
          ? null
          : e.held;
    return undefined;
  }

  /** Each subject's first leaving after `cut`, which holds what it had at `cut`. */
  after(cut: Cut): Left<I>[] {
    const out: Left<I>[] = [];
    const seen = new Set<I>();
    for (const e of this.all())
      if (!within(cut, e.seq, e.sync, e.dropOrder) && !seen.has(e.subject)) {
        seen.add(e.subject);
        out.push(e);
      }
    return out;
  }

  /** Each time `subject` left, oldest first. */
  of(subject: I): readonly Left<I>[] {
    return this.by.get(subject) ?? [];
  }

  /** Every entry, oldest first. */
  all(): readonly Left<I>[] {
    return this.head === 0 ? this.list : this.list.slice(this.head);
  }
}
