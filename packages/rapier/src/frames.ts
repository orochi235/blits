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

  /** Each frame's holds by its number, with the host time it was played or `restored` at. */
  private readonly bySeq = new Map<
    number,
    { at: number; sample: Held; host: number; restored: boolean }
  >();
  /** The last load that reached further back than one still fresh: the time it was for, and when it landed. */
  private loaded: { t: number; now: number; host: number } | undefined;

  constructor(
    readonly name: string,
    private readonly stepAt: (at: number) => number,
    /** The mix's own clocks, read as a load lands and as it ages. */
    private readonly clock: () => { readonly now: number; readonly timestamp: number },
    /** How long memory keeps what it holds, the mix's `historyMs`. */
    private readonly length: () => number,
  ) {}

  hold(seq: number, at: number, sample: Held, host: number): void {
    this.bySeq.set(seq, { at, sample, host, restored: false });
  }

  /** Whether the engine may still seek with what the last load gave it, which it keeps this long. */
  private fresh(): boolean {
    if (this.loaded === undefined) return false;
    const { now, timestamp } = this.clock();
    if (Math.max(now - this.loaded.now, timestamp - this.loaded.host) <= this.length()) return true;
    this.loaded = undefined;
    return false;
  }

  holdsAt(seq: number): { at: number; holds: Holds } | undefined {
    return this.bySeq.get(seq)?.sample;
  }

  /** Lets go of the holds of frames numbered after `seq`, which a seek back to it has replaced. */
  back(seq: number): void {
    for (const n of this.bySeq.keys()) if (n > seq) this.bySeq.delete(n);
  }

  /**
   * A paused run ages in host time while its mix time stands still, from when a store gave a hold
   * back. Of those played at one host time it keeps the newest 32.
   */
  forgetPaused(at: number, host: number, newest: number, page?: Page): void {
    const gone: number[] = [];
    for (const [seq, h] of this.bySeq) {
      if (h.at !== at) continue;
      if (h.host >= host - this.length() && (h.restored || h.host !== host || seq + 32 > newest))
        continue;
      gone.push(seq);
    }
    this.dropHolds(gone, page);
  }

  forgetHolds(t: number, page?: Page): void {
    if (this.fresh()) return;
    const gone: number[] = [];
    for (const [seq, { at }] of this.bySeq) if (at < t) gone.push(seq);
    this.dropHolds(gone, page);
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
  readonly restore = (records: readonly Paged[], from: number, t: number): void => {
    const { now, timestamp: host } = this.clock();
    // As the engine does, one that reaches as far back stands until it is too old.
    if (!this.fresh() || t < (this.loaded as { t: number }).t) this.loaded = { t, now, host };
    for (const r of records) {
      if (r.mix !== this.name || r.stream !== 'host' || r.voice !== undefined) continue;
      if (r.subject === HOLDS) {
        // One still in memory keeps its own age.
        if (!this.bySeq.has(r.seq)) {
          const data = r.data as Holds | Held;
          const sample = 'holds' in data ? data : { at: r.at, holds: data };
          this.bySeq.set(r.seq, { at: r.at, sample, host, restored: true });
        }
      } else if (typeof r.subject === 'string' && r.subject.startsWith(BRANCH)) {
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
  stash(branch: number, from: number): void {
    const frames = this.cutAfter(from);
    if (frames.length > 0) this.aside.set(String(branch), { from, frames });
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
    const old = this.list[start];
    const before = this.list[start - 1];
    if (old === undefined || before === undefined || !(before.at < from && from < old.at))
      return false;
    const step = this.stepAt(from);
    if (step <= (before.step ?? this.stepAt(before.at))) return false;
    const left = before.left ?? { at: before.at, holds: old.holds };
    old.source ??= { at: old.at, seq: old.seq };
    const { source } = old;
    this.list.splice(start, 0, { ...old, at: from, step, left, shared: true, source, cut: true });
    return true;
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
    this.loaded = undefined;
  }
}
