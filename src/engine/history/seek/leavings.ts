import type { Left, Subject } from '../../subject/subject.js';
import { lastIndex } from '../sorted.js';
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

  /** Where the entries that left before `reach` end: they are at the front, in the order they left. */
  private timedTo(reach: number): number {
    const list = this.list;
    let end = this.head;
    while (end < list.length && !((list[end] as Left<I>).at >= reach)) end++;
    return end;
  }

  /** Where, from `head` on, those that left at `paused.at` begin. */
  private pausedFrom(paused: Paused, head: number): number {
    return Math.max(head, lastIndex(this.list, paused.at, (e) => e.seq <= paused.before, head) + 1);
  }

  /** Whether the entry at `i` left at `paused.at`, in a frame before the oldest still held there. */
  private pausedOut(paused: Paused, i: number): boolean {
    const e = this.list[i];
    return e !== undefined && passedPaused(paused, e.at, e.seq);
  }

  /** Visits the records that are about to expire, without changing the live lists. */
  outgoing(reach: number, paused: Paused | undefined, out: (e: Left<I>) => void): void {
    const head = this.timedTo(reach);
    for (let i = this.head; i < head; i++) out(this.list[i] as Left<I>);
    if (paused === undefined) return;
    for (let i = this.pausedFrom(paused, head); this.pausedOut(paused, i); i++)
      out(this.list[i] as Left<I>);
  }

  /**
   * Lets go of what `outgoing` visits, handing each to `out` first. One `out` throws at stays, with
   * those after it.
   */
  expire(reach: number, out: ((e: Left<I>) => void) | null = null, paused?: Paused): void {
    const list = this.list;
    const head = this.timedTo(reach);
    while (this.head < head) {
      this.release(list[this.head] as Left<I>, out);
      this.head++;
    }
    if (paused !== undefined) {
      const from = this.pausedFrom(paused, head);
      let end = from;
      try {
        for (; this.pausedOut(paused, end); end++) this.release(list[end] as Left<I>, out);
      } finally {
        if (end > from) list.splice(from, end - from);
      }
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
      if (!within(cut, e.seq, e.sync))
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
      if (!within(cut, e.seq, e.sync) && !seen.has(e.subject)) {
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
