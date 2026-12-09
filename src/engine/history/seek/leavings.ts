import type { Left, Subject } from '../../subject/subject.js';
import { lastIndex } from '../sorted.js';
import { type Cut, within } from './cut.js';
import { Store } from './store.js';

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

  /** Visits the records that are about to expire, without changing the live lists. */
  outgoing(
    reach: number,
    paused: { at: number; seq: number } | undefined,
    out: (e: Left<I>) => void,
  ): void {
    const list = this.list;
    let head = this.head;
    while (head < list.length && !((list[head] as Left<I>).at >= reach))
      out(list[head++] as Left<I>);
    if (paused === undefined) return;
    const from = Math.max(head, lastIndex(list, paused.at, false, head) + 1);
    for (let i = from; i < list.length; i++) {
      const e = list[i] as Left<I>;
      if (e.at !== paused.at || e.seq >= paused.seq) break;
      out(e);
    }
  }

  /**
   * Lets go of every entry that left before `reach`, handing each to `out` first. They are at the
   * front: entries are in the order they left, and mix time does not run back along it.
   */
  expire(
    reach: number,
    out: ((e: Left<I>) => void) | null = null,
    paused?: { at: number; seq: number },
  ): void {
    const list = this.list;
    let head = this.head;
    while (head < list.length && !((list[head] as Left<I>).at >= reach)) {
      const e = list[head] as Left<I>;
      if (out !== null) out(e);
      this.unindex(e);
      this.head = ++head;
    }
    if (paused !== undefined) {
      const from = Math.max(head, lastIndex(list, paused.at, false, head) + 1);
      let end = from;
      while (end < list.length) {
        const e = list[end] as Left<I>;
        if (e.at !== paused.at || e.seq >= paused.seq) break;
        this.unindex(e);
        end++;
      }
      if (end > from) list.splice(from, end - from);
    }
    if (head >= 32 && head * 2 >= list.length) {
      this.list = list.slice(head);
      this.head = 0;
    }
  }

  private unindex(e: Left<I>): void {
    const own = this.by.get(e.subject) as Left<I>[];
    if (own.length === 1) this.by.delete(e.subject);
    else if (own[0] === e) own.shift();
    else own.splice(own.indexOf(e), 1);
  }

  /**
   * The record `subject` had at `cut` and left with after it, if it left after `cut`. None where it
   * left saying only that it had faded out, after `cut`, of a voice that had not met it.
   */
  at(subject: I, cut: Cut): Subject<unknown> | undefined {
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
          ? undefined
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
