import type { Paged } from '@msb235/blits';
import type { Goal, Placed } from './rapier.js';
import { BRANCH, FRAMES, HOLDS, type Pages } from './store.js';

/** Each pushed body's force, then torque, by key. */
export type Pushes = Record<number, number[]>;
/** Each held body's shown pose, and the one before it if it was held then too, by key. */
export type Holds = Record<number, { now: Placed; before: Placed | undefined; dt: number }>;
/** Each kinematic body's goal, by key, where a voice on its controls writes one. */
export type Goals = Record<number, Goal>;
/** What a frame did to the world: its pushes, the bodies its authored voices held, and the kinematic goals. */
export interface Frame {
  at: number;
  seq: number;
  pushes: Pushes;
  holds: Holds;
  goals: Goals;
}

/**
 * Each frame's pushes at its mix time. A seek replays steps on what the host reads now, so the
 * world reads the pushes of the frame that caused each step from here instead: the first frame
 * at or after the step's end. It reaches back past memory to the world's copy a replay starts
 * from; older frames go to the store as host records under `FRAMES`, and come back when
 * `prepare` loads.
 */
export class FrameLog implements Pages {
  /** Earliest first. */
  list: Frame[] = [];
  /**
   * The frames of each branch the tape keeps aside, logged after `from`, by the host times of the
   * call it forks after and its first call. `switchBranch` brings a branch's back.
   */
  private readonly aside = new Map<string, { from: number; frames: Frame[] }>();

  private readonly bySeq = new Map<number, { at: number; holds: Holds }>();

  constructor(readonly name: string) {}

  hold(seq: number, at: number, holds: Holds): void {
    this.bySeq.set(seq, { at, holds });
  }

  holdsAt(seq: number): Holds | undefined {
    return this.bySeq.get(seq)?.holds;
  }

  forgetHolds(t: number): Paged[] {
    const records: Paged[] = [];
    for (const [seq, { at, holds }] of this.bySeq) {
      if (at >= t) continue;
      this.bySeq.delete(seq);
      records.push({ mix: this.name, stream: 'host', subject: HOLDS, seq, at, data: holds });
    }
    return records;
  }

  readonly ours = (r: Paged): boolean =>
    r.mix === this.name && r.stream === 'host' && r.subject === FRAMES;

  /** Takes back the frames a store loaded, from the latest at or before `from` on. */
  readonly restore = (records: readonly Paged[], from: number): void => {
    for (const r of records) {
      if (r.mix !== this.name || r.stream !== 'host') continue;
      if (r.subject === HOLDS) this.hold(r.seq, r.at, r.data as Holds);
      else if (typeof r.subject === 'string' && r.subject.startsWith(BRANCH)) {
        const key = r.subject.slice(BRANCH.length);
        if (!this.aside.has(key)) this.aside.set(key, { from: r.at, frames: r.data as Frame[] });
      }
    }
    let start = Number.NEGATIVE_INFINITY;
    for (const r of records) if (this.ours(r) && r.at <= from && r.at > start) start = r.at;
    const byAt = new Map<number, Paged>();
    for (const r of records)
      if (this.ours(r) && r.at >= start && (byAt.get(r.at)?.seq ?? -1) < r.seq) byAt.set(r.at, r);
    const first = this.list[0]?.at ?? Number.POSITIVE_INFINITY;
    const older = [...byAt.values()]
      .filter((r) => r.at < first)
      .sort((a, b) => a.at - b.at)
      .map((r) => ({ ...(r.data as Omit<Frame, 'at' | 'seq'>), at: r.at, seq: r.seq }));
    // Not spread into `unshift`: hours of frames outnumber the arguments an engine takes.
    if (older.length > 0) this.list = older.concat(this.list);
  };

  /** The first frame at or after `t`, else the last. */
  at(t: number): Frame | undefined {
    const list = this.list;
    let lo = 0;
    let hi = list.length;
    while (lo < hi) {
      const mid = (lo + hi) >> 1;
      if ((list[mid] as Frame).at < t) lo = mid + 1;
      else hi = mid;
    }
    return list[lo] ?? list[list.length - 1];
  }

  /** Whether a frame is logged within `eps` of `t`. */
  has(t: number, eps: number): boolean {
    const f = this.at(t - eps);
    return f !== undefined && Math.abs(f.at - t) < eps;
  }

  /** Lets go of every frame after `from`, which is from a future the host has left. */
  cut(from: number): void {
    this.list.length = this.after(from);
  }

  /** Moves the frames after `from` aside, as the branch forking after `fork` and starting at `first`. */
  stash(fork: number | undefined, first: number, from: number): void {
    const frames = this.list.splice(this.after(from));
    if (frames.length > 0) this.aside.set(`${fork}:${first}`, { from, frames });
  }

  /** Whether the branch forking after `fork` and starting at `first` has frames aside. */
  kept(fork: number | undefined, first: number): boolean {
    return this.aside.has(`${fork}:${first}`);
  }

  /** Puts back the frames after `from` of the branch forking after `fork` and starting at `first`. */
  unstash(fork: number | undefined, first: number, from: number): void {
    const key = `${fork}:${first}`;
    const kept = this.aside.get(key);
    if (kept === undefined) return;
    this.aside.delete(key);
    this.cut(from);
    for (const f of kept.frames) if (f.at > from) this.list.push(f);
  }

  /** Lets go of the branches aside that forked before `t`, which a seek from memory no longer reaches. */
  forget(t: number, page?: (records: readonly Paged[]) => void): void {
    for (const [key, kept] of this.aside) {
      if (kept.from >= t) continue;
      // Alternate futures survive a cut even when the seek returns to before their fork.
      page?.([
        {
          mix: this.name,
          stream: 'host',
          subject: BRANCH + key,
          at: kept.from,
          seq: 0,
          data: kept.frames,
        },
      ]);
      this.aside.delete(key);
    }
  }

  /** How many frames are logged at or before `t`. */
  private after(t: number): number {
    const list = this.list;
    let n = list.length;
    while (n > 0 && (list[n - 1] as Frame).at > t) n--;
    return n;
  }

  /**
   * Logs `frame`, which stands for the frames logged after `from` up to its own time. Those ahead
   * stay for a seek forward, which replays them as the mix's tape does its calls.
   */
  record(frame: Frame, from: number): void {
    const list = this.list;
    const at = frame.at;
    let end = list.length;
    while (end > 0 && (list[end - 1] as Frame).at > at) end--;
    let start = end;
    while (
      start > 0 &&
      ((list[start - 1] as Frame).at > from || (list[start - 1] as Frame).at === at)
    )
      start--;
    list.splice(start, end - start, frame);
  }

  /** Takes out the frames older than `t`, but the last of them, which a step at `t` may still read. */
  takeBefore(t: number): Frame[] | undefined {
    const list = this.list;
    let old = 0;
    while (old < list.length - 1 && (list[old + 1] as Frame).at < t) old++;
    return old > 0 ? list.splice(0, old) : undefined;
  }

  clear(): void {
    this.list = [];
    this.aside.clear();
    this.bySeq.clear();
  }
}
