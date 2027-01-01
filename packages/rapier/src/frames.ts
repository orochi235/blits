import type { Paged } from '@msb235/blits';
import type { Goal, Placed } from './rapier.js';
import { BRANCH, FRAMES, framesSubject, HOLDS, type Pages, UPTO } from './store.js';

/** Each pushed body's force, then torque, by key. */
export type Pushes = Record<number, number[]>;
/** Each held body's shown pose, and the one before it if it was held then too, by key. */
export type Holds = Record<
  number,
  { now: Placed; before: Placed | undefined; dt: number; speedAt?: Placed | undefined }
>;
/** Each kinematic body's goal, by key, where a voice on its controls writes one. */
export type Goals = Record<number, Goal>;
/** Holds left by a frame, with the actual time their poses were sampled. */
interface Held {
  at: number;
  holds: Holds;
}
/** What a frame did to the world: its pushes, the bodies its authored voices held, and the kinematic goals. */
export interface Frame {
  at: number;
  /** The last fixed step this frame reached. Missing in older store records. */
  step?: number;
  seq: number;
  pushes: Pushes;
  holds: Holds;
  left?: Held | undefined;
  goals: Goals;
  /** Set where another frame may have its `seq` too: part of a longer frame, or passed by a seek forward. */
  shared?: true;
  /** The original frame's identity, shared by its split pieces. */
  source?: { at: number; seq: number };
  /** A seek-only cut preserves inputs without starting a new frame's step allowance. */
  cut?: true | undefined;
}

/** The retention state of the engine transport, available from Blits 3.3.0. */
export interface Retention {
  readonly frames?: {
    readonly first: { readonly seq: number } | undefined;
    readonly cuts: number;
    readonly cutThrough: number;
    numbered(seq: number): unknown;
  };
  readonly pager?: { readonly loaded: unknown } | null;
}

/** Writes records to a history store. What it is given stays in memory until it returns, so one that throws is tried again. */
type Page = (records: readonly Paged[]) => void;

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
   * The frames of each branch the tape keeps aside, logged after `from`, keyed by its first call's id.
   */
  private readonly aside = new Map<string, { from: number; frames: Frame[] }>();

  /** Each numbered frame’s holds, in numbering order outside a preparation. */
  private bySeq = new Map<number, { at: number; sample: Held }>();
  private orderChanged = false;
  private checkedCuts: number | undefined;
  private checkedThrough = -Infinity;
  private checkedFirst: number | undefined;

  constructor(
    readonly name: string,
    private readonly stepAt: (at: number) => number,
    private readonly retention?: () => Retention | undefined,
  ) {}

  hold(seq: number, at: number, sample: Held): void {
    this.bySeq.set(seq, { at, sample });
  }

  private fresh(): boolean {
    return this.retention?.()?.pager?.loaded != null;
  }

  holdsAt(seq: number): Held | undefined {
    return this.bySeq.get(seq)?.sample;
  }

  /** Lets go of the holds of frames numbered after `seq`, which a seek back to it has replaced. */
  back(seq: number): void {
    for (const n of this.bySeq.keys()) if (n > seq) this.bySeq.delete(n);
    this.checkedCuts = undefined;
  }

  /** Pages holds only once the engine can no longer reach their frames in memory or a preparation. */
  forgetHolds(newest: number, page?: Page): void {
    const transport = this.retention?.();
    if (transport?.pager?.loaded != null) return;
    const frames = transport?.frames;
    // Without numbered history, the frame log still replays time-based holds.
    const first = frames?.first?.seq ?? newest;
    const cuts = frames?.cuts ?? 0;
    if (!this.orderChanged && this.checkedCuts === cuts && this.checkedFirst === first) return;

    const gone: number[] = [];
    if (this.orderChanged || this.checkedCuts === undefined) {
      for (const seq of this.bySeq.keys())
        if (seq < first || (frames !== undefined && frames.numbered(seq) === undefined))
          gone.push(seq);
    } else {
      for (const seq of this.bySeq.keys()) {
        if (seq >= first) break;
        gone.push(seq);
      }
      if (frames !== undefined && cuts !== this.checkedCuts) {
        const from = Math.max(first, this.checkedThrough + 1);
        const to = frames.cutThrough;
        if (to - from < this.bySeq.size) {
          for (let seq = from; seq <= to; seq++)
            if (this.bySeq.has(seq) && frames.numbered(seq) === undefined) gone.push(seq);
        } else {
          for (const seq of this.bySeq.keys()) {
            if (seq > to) break;
            if (seq >= from && frames.numbered(seq) === undefined) gone.push(seq);
          }
        }
      }
    }
    this.dropHolds(gone, page);
    if (this.orderChanged) {
      this.bySeq = new Map([...this.bySeq].sort(([a], [b]) => a - b));
      this.orderChanged = false;
    }
    this.checkedFirst = first;
    this.checkedCuts = cuts;
    this.checkedThrough = frames?.cutThrough ?? -Infinity;
  }

  private dropHolds(seqs: readonly number[], page?: Page): void {
    if (seqs.length === 0) return;
    page?.(
      seqs.map((seq) => {
        const { at, sample } = this.bySeq.get(seq) as { at: number; sample: Held };
        return { mix: this.name, stream: 'host', subject: HOLDS, seq, at, data: sample };
      }),
    );
    for (const seq of seqs) this.bySeq.delete(seq);
  }

  readonly ours = (r: Paged): boolean =>
    r.mix === this.name && r.stream === 'host' && r.voice === undefined && framesSubject(r.subject);

  /** Takes back the frames a store loaded for a seek to `t`, from the latest at or before `from` on. */
  readonly restore = (records: readonly Paged[], from: number): void => {
    for (const r of records) {
      if (r.mix !== this.name || r.stream !== 'host' || r.voice !== undefined) continue;
      if (r.subject === HOLDS) {
        if (!this.bySeq.has(r.seq)) {
          const data = r.data as Holds | Held;
          const sample = 'holds' in data ? data : { at: r.at, holds: data };
          this.bySeq.set(r.seq, { at: r.at, sample });
          this.orderChanged = true;
        }
      } else if (typeof r.subject === 'string' && r.subject.startsWith(BRANCH)) {
        const key = r.subject.slice(BRANCH.length);
        if (!this.aside.has(key))
          this.aside.set(key, { from: r.at, frames: (r.data as Frame[]).map((f) => ({ ...f })) });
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

  /** The frame that first reached this fixed step, or the last frame if it is still ahead. */
  atStep(step: number): Frame | undefined {
    const n = this.lowerBound((frame) => (frame.step ?? this.stepAt(frame.at)) < step);
    return this.list[n] ?? this.list[this.list.length - 1];
  }

  /** The exact frame, or the first frame in the open tolerance interval around `t`. */
  near(t: number, eps: number): Frame | undefined {
    const first = this.within(t, eps);
    if (first === undefined || first.at >= t) return first;
    const exact = this.list[this.lowerBound((frame) => frame.at < t)];
    return exact?.at === t ? exact : first;
  }

  private within(t: number, eps: number): Frame | undefined {
    const n = this.lowerBound((frame) => frame.at <= t - eps && frame.at < t);
    const frame = this.list[n];
    return frame !== undefined && Math.abs(frame.at - t) < eps ? frame : undefined;
  }

  /** Looks up the outgoing holds of a replayed frame, including older store records. */
  leftBy(frame: Frame): Held | undefined {
    if (frame.left !== undefined) return frame.left;
    const after = this.list[this.list.indexOf(frame) + 1];
    return after === undefined ? undefined : { at: frame.at, holds: after.holds };
  }

  /** The last sample at or before a landing. */
  leftAt(at: number): Held | undefined {
    const n = this.lowerBound((frame) => frame.at <= at);
    const before = this.list[n - 1];
    if (before?.left !== undefined) return before.left;
    const after = this.list[n];
    return after === undefined ? undefined : { at: before?.at ?? at, holds: after.holds };
  }

  private lowerBound(before: (frame: Frame) => boolean): number {
    let lo = 0;
    let hi = this.list.length;
    while (lo < hi) {
      const mid = (lo + hi) >> 1;
      if (before(this.list[mid] as Frame)) lo = mid + 1;
      else hi = mid;
    }
    return lo;
  }

  /** The times of the frames logged after `from` and before `to`, earliest first. */
  between(from: number, to: number): number[] {
    const times: number[] = [];
    for (let n = this.lowerBound((frame) => frame.at <= from); n < this.list.length; n++) {
      const { at, cut } = this.list[n] as Frame;
      if (at >= to) break;
      if (cut !== true) times.push(at);
    }
    return times;
  }

  /** Whether a frame is logged within `eps` of `t`. */
  has(t: number, eps: number): boolean {
    return this.within(t, eps) !== undefined;
  }

  /** Lets go of every frame after `from`, which is from a future the host has left. */
  cut(from: number): void {
    this.cutAfter(from);
  }

  /** Moves the frames after `from` aside under their tape branch's id. */
  stash(branch: number, from: number, siblings: readonly number[] = []): void {
    for (const sibling of siblings) {
      if (sibling === branch) continue;
      const key = String(sibling);
      const kept = this.aside.get(key);
      if (kept === undefined || kept.from <= from) continue;
      const start = this.lowerBound((frame) => frame.at <= from);
      const end = this.lowerBound((frame) => frame.at <= kept.from);
      const prefix = this.list.slice(start, end).map((frame) => ({ ...frame }));
      const split = this.splitFrame(end, kept.from);
      if (split !== undefined && split.at > from) prefix.push(split);
      this.aside.set(key, { from, frames: prefix.concat(kept.frames) });
    }
    this.aside.set(String(branch), { from, frames: this.cutAfter(from) });
  }

  /** Exchanges the live sibling at this fork with the selected sibling. */
  pick(branch: number, from: number, siblings: readonly number[], nested = false): void {
    if (!this.kept(branch)) return;
    const live = this.liveSibling(siblings);
    if (live === undefined) return;
    if (nested) {
      // The frame before the replayed ancestor might precede this fork. The earliest saved
      // divergence bounds the nested exchange to history that can differ between its siblings.
      let fork = Infinity;
      for (const id of siblings)
        fork = Math.min(fork, this.aside.get(String(id))?.from ?? Infinity);
      from = Math.max(from, fork);
    }
    this.stash(live, from, siblings);
    this.unstash(branch, from);
  }

  /** The sibling whose frames are in the live log, including siblings that played no steps. */
  liveSibling(siblings: readonly number[]): number | undefined {
    let live: number | undefined;
    for (const id of siblings) {
      if (this.kept(id)) continue;
      if (live !== undefined) return undefined;
      live = id;
    }
    return live;
  }

  /** Whether the branch has frames aside. */
  kept(branch: number): boolean {
    return this.aside.has(String(branch));
  }

  /** Puts back the frames after `from` of the selected branch. */
  unstash(branch: number, from: number): void {
    const key = String(branch);
    const kept = this.aside.get(key);
    if (kept === undefined) return;
    this.aside.delete(key);
    this.cut(from);
    const prefix = this.list[this.list.length - 1];
    for (const f of kept.frames) {
      if (f.at <= from) continue;
      if (this.list[this.list.length - 1] === prefix) {
        const source = prefix?.source;
        if (
          prefix !== undefined &&
          source !== undefined &&
          prefix.at < source.at &&
          source.at === f.source?.at &&
          source.seq === f.source.seq
        )
          prefix.cut = true;
      }
      this.list.push(f);
    }
  }

  private cutAfter(from: number): Frame[] {
    const start = this.after(from);
    const end = this.split(start, from) ? start + 1 : start;
    this.playedThrough(end, from);
    return this.list.splice(end);
  }

  /** Playing on or cutting a new future makes the retained prefix a played frame. */
  private playedThrough(end: number, from: number): void {
    const last = this.list[end - 1];
    if (last?.cut === true && last.at === from) last.cut = undefined;
  }

  /**
   * Where `from` falls inside the stretch of the frame at `start`, logs the part up to `from` as a
   * frame of its own: its steps took that frame's inputs, whatever is logged or let go of after
   * `from`. Answers whether it did.
   */
  private split(start: number, from: number): boolean {
    const left = this.splitFrame(start, from);
    if (left === undefined) return false;
    const old = this.list[start] as Frame;
    if (left.source !== undefined) old.source = left.source;
    this.list.splice(start, 0, left);
    return true;
  }

  /** Copies a frame's prefix without changing the frame or the log. */
  private splitFrame(start: number, from: number): Frame | undefined {
    const old = this.list[start];
    const before = this.list[start - 1];
    if (old === undefined || before === undefined || !(before.at < from && from < old.at))
      return undefined;
    const step = this.stepAt(from);
    if (step <= (before.step ?? this.stepAt(before.at))) return undefined;
    const left = before.left ?? { at: before.at, holds: old.holds };
    const source = old.source ?? { at: old.at, seq: old.seq };
    return { ...old, at: from, step, left, shared: true, source, cut: true };
  }

  /**
   * Numbers the frames after `from` a seek forward to `to` has played with the frame it ended in,
   * `seq`. A store cuts by number on a seek back, and theirs are from before the frames `from` follows.
   */
  pass(from: number, to: number, seq: number): void {
    const start = this.after(to);
    let n = this.split(start, to) ? start : start - 1;
    for (; n >= 0 && (this.list[n] as Frame).at > from; n--)
      this.list[n] = { ...(this.list[n] as Frame), seq, shared: true };
  }

  /** Lets go of the branches aside that forked before `t`, which a seek from memory no longer reaches. */
  forget(t: number, page?: Page): void {
    if (this.fresh()) return;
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
  record(frame: Frame, from: number): Frame {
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
    if (this.split(start, from)) {
      // Synced again at the time sought, the frame takes no step: the part split off took them all.
      if (at === from) return list[start] as Frame;
      start++;
      end++;
    }
    if (at > from) this.playedThrough(start, from);
    list.splice(start, end - start, frame);
    return frame;
  }

  /**
   * Lets go of the frames older than `t`, but the last of them, which a step at `t` may still read.
   * None go while a seek may still use what a load brought back, which replays from them.
   */
  forgetBefore(t: number, page?: Page): void {
    if (this.fresh()) return;
    const list = this.list;
    let old = 0;
    while (old < list.length - 1 && (list[old + 1] as Frame).at < t) old++;
    if (old === 0) return;
    page?.(this.paged(list.slice(0, old)));
    list.splice(0, old);
  }

  /**
   * Frames as the store keeps them. It has one record per subject and `seq`, so the subject of a
   * one whose `seq` is another frame's too ends in its time.
   */
  private paged(frames: readonly Frame[]): Paged[] {
    return frames.map(({ at, seq, ...data }) => ({
      mix: this.name,
      stream: 'host',
      subject: data.shared ? FRAMES + UPTO + at : FRAMES,
      at,
      seq,
      data,
    }));
  }

  clear(): void {
    this.list = [];
    this.aside.clear();
    this.bySeq.clear();
    this.orderChanged = false;
    this.checkedCuts = undefined;
  }
}
