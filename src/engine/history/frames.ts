import type { Frame } from '../time/transport/transport.js';
import { lastIndex } from './sorted.js';

/** Past this many frames let go of at the front, the list is closed up, once they are half of it. */
const SLACK = 512;
/** Frames held at one mix time are let go this many at a time, so most pushes move nothing. */
const HELD_SLACK = 32;

const NONE: readonly number[] = Object.freeze([]) as readonly number[];

/**
 * The frames a transport's history can still reach, oldest first. A frame leaves the front on
 * most syncs, so the front is an index that moves and the array closes up only now and then.
 */
export class Frames {
  private list: Frame[] = [];
  private head = 0;
  /** Where the frames at the newest mix time begin. */
  private run = 0;
  /** How many times frames have been cut from anywhere but the front, or replaced. */
  cuts = 0;
  /** Highest numbered frame trimmed from inside the retained range. */
  cutThrough = -Infinity;
  private shedThrough = -Infinity;

  get length(): number {
    return this.list.length - this.head;
  }

  /** The oldest frame still held. */
  get first(): Frame | undefined {
    return this.list[this.head];
  }

  /**
   * Adds the newest frame. While the clock stands at one mix time, as rate 0 holds it, the frames
   * there older than `heldMs` of host time are let go: history lets go by mix time, which stands
   * still, so they would otherwise pile up for as long as it does. `passes` where the frame before
   * was begun by the same sync.
   */
  push(frame: Frame, heldMs = Number.POSITIVE_INFINITY, passes = false): void {
    const list = this.list;
    const last = list[list.length - 1];
    if (last !== undefined) {
      last.end = frame.k;
      if (passes || last.passed === true) last.passed = passes;
    }
    list.push(frame);
    if (last === undefined || last.at !== frame.at) {
      this.run = list.length - 1;
      return;
    }
    const from = Math.max(this.run, this.head);
    let end = from;
    while (end < list.length - 1 && (list[end] as Frame).u < frame.u - heldMs) end++;
    if (end - from >= HELD_SLACK) {
      this.cutThrough = Math.max(this.cutThrough, (list[end - 1] as Frame).seq);
      list.splice(from, end - from);
      this.cuts++;
    }
    const keep = list.length - HELD_SLACK;
    let start = keep;
    while (start > from && list[start - 1]?.u === frame.u) start--;
    if (start < keep) {
      this.cutThrough = Math.max(this.cutThrough, (list[keep - 1] as Frame).seq);
      list.splice(start, keep - start);
      this.cuts++;
    }
  }

  private firstKept(reach: number): number {
    let head = this.head;
    while (head + 1 < this.list.length && (this.list[head + 1] as Frame).at <= reach) head++;
    return head;
  }

  /** The frames `shed` would let go, while memory still holds them. */
  outgoing(reach: number): Frame[] {
    return this.list.slice(this.head, this.firstKept(reach));
  }

  /** Lets go of every frame before the last one at or before `reach`, giving each to `each`. */
  shed(reach: number, each?: (frame: Frame) => void): void {
    const list = this.list;
    let head = this.firstKept(reach);
    if (each !== undefined) for (let i = this.head; i < head; i++) each(list[i] as Frame);
    if (head > this.head) this.shedThrough = (list[head - 1] as Frame).seq;
    if (head >= SLACK && head * 2 >= list.length) {
      list.splice(0, head);
      this.run = Math.max(0, this.run - head);
      head = 0;
    }
    this.head = head;
  }

  /**
   * The frame a seek or read to mix time `t` lands on: the last one standing at or before `t`,
   * since rate 0 can hold the clock at `t` for many.
   */
  at(t: number): Frame | undefined {
    return this.list[lastIndex(this.list, t, true, this.head)];
  }

  /**
   * The mix times of the frames held past `after` and before `before`, in order, each once, less
   * those the sync that began them went on past.
   */
  between(after: number, before: number): readonly number[] {
    const list = this.list;
    const last = lastIndex(list, before, false, this.head);
    if (last < this.head || (list[last] as Frame).at <= after) return NONE;
    const out: number[] = [];
    const from = Math.max(this.head, lastIndex(list, after, true, this.head) + 1);
    for (let i = from; i <= last; i++) {
      const { at, passed } = list[i] as Frame;
      if (passed !== true && at !== out[out.length - 1]) out.push(at);
    }
    return out;
  }

  /** Last held frame before the newest run of equal clock readings. */
  get beforeRun(): number {
    return this.run > this.head ? (this.list[this.run - 1] as Frame).seq : -Infinity;
  }

  /** The earliest retained frame at an exact mix time. */
  firstAt(t: number): Frame | undefined {
    if (this.list.at(-1)?.at === t) return this.list[Math.max(this.head, this.run)];
    const i = lastIndex(this.list, t, false, this.head);
    const f = this.list[Math.max(this.head, i + 1)];
    return f?.at === t ? f : undefined;
  }

  /** The frame numbered `seq`, if it is still held. */
  numbered(seq: number): Frame | undefined {
    const list = this.list;
    let lo = this.head;
    let hi = list.length - 1;
    while (lo <= hi) {
      const mid = (lo + hi) >> 1;
      const f = list[mid] as Frame;
      if (f.seq === seq) return f;
      if (f.seq < seq) lo = mid + 1;
      else hi = mid - 1;
    }
    return undefined;
  }

  /**
   * Whether a seek could land on a frame numbered from `from` up to, not including, `to`: one memory
   * holds, or any before the oldest it holds, which a store may keep.
   */
  landsBetween(from: number, to: number): boolean {
    const list = this.list;
    let lo = this.head;
    if (lo >= list.length || from < (list[lo] as Frame).seq) return true;
    let hi = list.length;
    while (lo < hi) {
      const mid = (lo + hi) >> 1;
      if ((list[mid] as Frame).seq < from) lo = mid + 1;
      else hi = mid;
    }
    return lo < list.length && (list[lo] as Frame).seq < to;
  }

  /** Whether an interval contains a retained frame or one released to a store. */
  reaches(from: number, to: number, paged: boolean): boolean {
    if (from >= to) return false;
    if (paged && from <= this.shedThrough) return true;
    const first = this.first;
    return (
      first !== undefined && first.seq < to && this.landsBetween(Math.max(from, first.seq), to)
    );
  }

  /** A time seek can still land on the frame just before reach, after that entire frame. */
  landingAt(reach: number): Frame | undefined {
    return this.at(reach) ?? this.first;
  }

  /** Whether a retained landing still needs the state before a change. */
  landsBeforeChange(
    anchor: Frame | undefined,
    reach: number,
    from: number,
    seq: number,
    late: boolean,
  ): boolean {
    if (anchor === undefined) return false;
    const first = Math.max(anchor.seq, from);
    const end = seq + (late && (seq !== anchor.seq || anchor.at >= reach) ? 1 : 0);
    return first < end && this.landsBetween(first, end);
  }

  /** Whether memory has passed a numbered frame it no longer holds, even inside a paused run. */
  passed(seq: number): boolean {
    const last = this.list[this.list.length - 1];
    return last !== undefined && seq < last.seq && this.numbered(seq) === undefined;
  }

  /** Every frame held, oldest first. */
  all(): Frame[] {
    return this.list.slice(this.head);
  }

  set(frames: Frame[]): void {
    this.list = frames;
    this.head = 0;
    this.cuts++;
    const last = frames[frames.length - 1];
    this.cutThrough = last?.seq ?? -Infinity;
    this.shedThrough = Math.min(this.shedThrough, this.cutThrough);
    const at = last?.at;
    let run = frames.length - 1;
    while (run > 0 && (frames[run - 1] as Frame).at === at) run--;
    this.run = Math.max(run, 0);
  }
}
