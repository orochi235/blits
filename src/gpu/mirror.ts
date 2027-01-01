import { reading } from '../engine/mix/signals/reading.js';
import type { Form } from '../values/motion/laws/forms.js';
import { RunFlag, type Segment } from '../values/motion/laws/stretch.js';
import type { Motions } from '../values/motion/motions.js';
import { warnOnce } from '../warn.js';
import { Anchors, putTime, SECOND_LOW, SECOND_TIME, TIME_LOW } from './anchors.js';
import { Numbering } from './numbering.js';
import { putRun, rangesOf, runWidth, spliced } from './run-row.js';
import { reaches } from './unread.js';
import { releaseLowAt } from './wgsl/closed.js';

/** The warning where two voices fold one motion patch, each taking its one watch from the other. */
export const SHARED =
  'one motion patch is folded by two voices at once, on one mix or two, so the gpu engine rebuilds its mirror of the patch every frame; give each voice a patch of its own';

const PENDING = RunFlag.PENDING;
const OLDER = RunFlag.OLDER;

export interface MotionRead {
  readonly holds?: boolean;
  readonly first?: boolean;
  readonly unread?: (row: number) => boolean;
  readonly delayAnchor?: number;
}

/** The time a row shows, NaN while hidden, and 0 for a held first frame. */
export function timeAt(
  t: number,
  delays: Float64Array | null,
  row: number,
  read: MotionRead,
): number {
  if (read.first) return 0;
  if (delays === null) return t;
  const x = t - (delays[row] as number);
  return x >= 0 || Number.isNaN(x) ? x : read.holds ? 0 : Number.NaN;
}

export const readableAt = (at: number, row: number, read: MotionRead): boolean =>
  !Number.isNaN(at) && !read.unread?.(row);

/**
 * A motion voice's runs as the GPU reads them: each registered subject's run, in registration
 * order, kept in step with its `Motions` by `watch`. A subject the patch has not met yet gets the
 * row its first stretch would have, without the patch numbering it: registering is not meeting.
 * Before each dispatch, `prepare` commits the changes due by each subject's time, as a live
 * `sample` would, since a host reading only the GPU's buffers makes none; `take` then hands over
 * the rows that changed.
 */
export class Mirror<I> {
  /** Each registered subject's run, `stride` numbers apiece, its release time counted from its anchor. */
  rows = new Float32Array(0);
  stride = 0;
  private readonly anchors = new Anchors();
  private delayAnchor = 0;
  /** Rows moved to a new anchor since the last `take`, `[from, to)`. */
  private moved: [number, number] | null = null;
  private numbering: Numbering<I>;
  /** Subject numbers whose run or pending changes moved, or that were given up, since the last `prepare`. */
  private readonly touched = new Set<number>();
  private readonly firsts = new Set<number>();
  private readonly waiting = new Set<number>();
  /** Subject numbers with a change still to come or an earlier stretch kept, met every frame. */
  private due = new Set<number>();
  /** Rows written since the last `take`. */
  private dirty = new Set<number>();
  /** Set where every row is written at the next `prepare`, as after numbering. */
  private rewrite = false;
  /** Set where `take` hands over every row as one range, as after a rewrite or a new anchor. */
  private all = false;
  private times: [number, number] = [Number.NaN, Number.NaN];
  private detached = false;
  private vals: Float32Array;
  private readonly listen = (s: number) => {
    this.touched.add(s);
  };
  private readonly forgot = (subject: I) => {
    for (const row of this.numbering.forget(subject)) {
      this.dirty.add(row);
      this.firsts.add(row);
    }
  };

  constructor(
    readonly motions: Motions<I>,
    readonly list: readonly I[],
    /** The voice's numbers as the runner packed them, the first a place for its time. */
    readonly packed: Float32Array,
    /** Each registered subject's delay, in registration order; null where the voice does not stagger. */
    readonly delays: Float64Array | null = null,
    readonly reach: Uint32Array | null = null,
    readable?: (row: number) => boolean,
  ) {
    this.vals = packed;
    this.numbering = this.number(readable);
    this.watch();
  }

  /** Takes the patch's one watch, from a mirror on another mix that may never let it go. */
  private watch(): void {
    this.motions.watch(null);
    this.motions.watch(this.listen, this.forgot);
  }

  /** Matches every registered subject to its number, and sets every row to be written. */
  private number(readable?: (row: number) => boolean): Numbering<I> {
    const m = this.motions;
    const numbering = new Numbering(m, this.list, this.reach, readable);
    this.numbering = numbering;
    this.due = new Set();
    for (const s of numbering.slots) if (s >= 0 && this.isDue(s)) this.due.add(s);
    this.stride = runWidth(m.shape.law[0] as Form, m.n, m.turns !== null);
    this.rows = new Float32Array(this.list.length * this.stride);
    this.touched.clear();
    this.firsts.clear();
    this.waiting.clear();
    this.rewrite = true;
    this.all = true;
    return numbering;
  }

  /** The voice time rows are written against; NaN until a frame shows the voice. */
  get anchor(): number {
    return this.anchors.anchor;
  }

  /**
   * Counts rows `from` to `to`'s release times from the current anchor, and marks them so. Only
   * those numbers move, so the rest of each row stands; a row whose subject has a change this
   * frame is written in full after.
   */
  private shift(from: number, to: number): void {
    const { rows, stride, anchors, numbering, motions } = this;
    const low = releaseLowAt(motions.shape.law[0] as Form, motions.n, motions.turns !== null);
    for (let row = from, o = from * stride; row < to; row++, o += stride) {
      const at = numbering.releaseAt(row);
      if (at !== undefined) putTime(rows, o, o + low, at - this.anchorAt(row));
      rows[o + 1] = anchors.mark(rows[o + 1] as number);
    }
  }

  /** Lets go of the number of each touched subject's row where the patch gave it up or to another. */
  private recheck(): void {
    for (const s of this.touched) {
      const rows = this.numbering.recheck(s);
      if (rows === undefined) continue;
      this.due.delete(s);
      for (const row of rows) {
        this.dirty.add(row);
        this.firsts.add(row);
      }
    }
  }

  private flags(s: number): number {
    return this.motions.runs[this.motions.base(s) + 1] as number;
  }

  /** Whether a read can still commit a change or expire some of the run's history. */
  private isDue(s: number): boolean {
    return (this.flags(s) & (PENDING | OLDER)) !== 0 || this.motions.prior?.[s] !== undefined;
  }

  /**
   * Whether a run changed since the last `prepare`, so the fold made then is out of date. A mirror
   * whose watch another took cannot hear changes, so it counts as stirred until it takes it back.
   */
  get stirred(): boolean {
    return (
      this.touched.size > 0 ||
      this.dirty.size > 0 ||
      (!this.detached && this.motions.listener !== this.listen)
    );
  }

  /** Rows due for upload or that can change on the next preparation, in order. */
  dirtyRows(): number[] {
    if (this.all) return Array.from(this.list, (_, i) => i);
    const rows = new Set(this.dirty);
    for (const row of this.waiting) rows.add(row);
    if (this.moved !== null)
      for (let row = this.moved[0]; row < this.moved[1]; row++) rows.add(row);
    for (const s of this.touched) this.numbering.inspect(s, rows);
    // The next frame can release pending changes or discard older stretches at a new horizon.
    for (const s of this.due) this.numbering.inspect(s, rows);
    return [...rows].sort((a, b) => a - b);
  }

  /**
   * Commits each registered subject's changes due by voice time `t`, letting go of stretches
   * older than `horizon`, as a live sample at `t` does, and writes the rows that changed. A change
   * timed later waits on `due` for the frame it falls due in. With `delays`, `t` and `horizon` are
   * at delay 0 and each row's are its delay less; a row before its start commits nothing, or
   * commits at 0 where `holds`, as a sample of a voice holding its first frame does. A row
   * `unread` says the CPU would not sample this frame, unreached or silent, commits nothing.
   */
  prepare(t: number, horizon: number, opts: MotionRead = {}): void {
    const { delayAnchor = 0 } = opts;
    const atRow = (row: number) => timeAt(t, this.delays, row, opts);
    const readable = (row: number) => readableAt(atRow(row), row, opts);
    const anchored = t - delayAnchor;
    if (this.delayAnchor !== delayAnchor) {
      this.delayAnchor = delayAnchor;
      this.rewrite = true;
      this.all = true;
    }
    const m = this.motions;
    try {
      if (m.listener !== this.listen) {
        warnOnce(m, SHARED, 'shared motions');
        this.number(readable);
        this.watch();
      } else this.recheck();
      const step = this.anchors.step(anchored, this.list.length);
      if (step === 'all') {
        this.all = true;
        if (!this.rewrite) this.shift(0, this.list.length);
      } else if (step !== null && !this.rewrite) {
        this.shift(step[0], step[1]);
        const m = this.moved;
        this.moved = m === null ? step : [Math.min(m[0], step[0]), Math.max(m[1], step[1])];
      }
      if (this.rewrite) for (let row = 0; row < this.list.length; row++) this.firsts.add(row);
      for (const row of this.waiting) {
        if (!readable(row)) continue;
        this.firsts.add(row);
        this.dirty.add(row);
        this.waiting.delete(row);
      }
      const work = new Set(this.due);
      const was = reading.horizon;
      const live = !Number.isNaN(t) && reading.live;
      try {
        // An initializer or a release can drop, number, or retarget another subject.
        while (this.firsts.size > 0 || work.size > 0 || this.touched.size > 0) {
          if (this.touched.size > 0) {
            this.recheck();
            for (const s of this.touched) {
              work.add(s);
              this.numbering.inspect(s, this.dirty);
            }
            this.touched.clear();
          }
          if (this.firsts.size > 0) {
            const row = this.firsts.values().next().value as number;
            if ((this.numbering.slots[row] as number) < 0 && reaches(this.reach, row)) {
              if (readable(row)) this.numbering.unmetAt(row);
              else this.waiting.add(row);
            }
            this.firsts.delete(row);
            continue;
          }
          const s = work.values().next().value;
          if (s === undefined) continue;
          const rows = this.numbering.rowsFor(s);
          if (rows !== undefined && live) {
            for (const row of rows) {
              const at = atRow(row);
              if (!readableAt(at, row, opts)) continue;
              reading.horizon = horizon - (this.delays?.[row] ?? 0);
              const flags = this.flags(s);
              if (!m.quiet(s, at)) {
                m.advance(s, at);
                if (flags & (PENDING | OLDER)) for (const changed of rows) this.dirty.add(changed);
              } else if (flags & OLDER) {
                // A backwards clock can move between retained stretches without pruning them.
                for (const changed of rows) this.dirty.add(changed);
              }
              break;
            }
          }
          work.delete(s);
          if (rows !== undefined && this.isDue(s)) this.due.add(s);
          else this.due.delete(s);
        }
      } catch (error) {
        for (const s of work) this.touched.add(s);
        throw error;
      } finally {
        reading.horizon = was;
      }
      if (this.rewrite) {
        for (let row = 0; row < this.list.length; row++) this.write(row, atRow(row));
        this.rewrite = false;
      } else for (const row of this.dirty) this.write(row, atRow(row));
      const times = this.anchors.times(anchored);
      if (!Object.is(times[0], this.times[0]) || !Object.is(times[1], this.times[1])) {
        this.times = times;
        this.vals = this.packed.slice();
        putTime(this.vals, 0, TIME_LOW, times[0]);
        putTime(this.vals, SECOND_TIME, SECOND_LOW, times[1]);
      }
    } finally {
      if (this.detached && m.listener === this.listen) m.watch(null);
    }
  }

  /** The voice's numbers this frame, its time counted from each anchor, at offsets 0 and SECOND_TIME; a new array when it moved. */
  values(): Float32Array {
    return this.vals;
  }

  private write(row: number, t: number): void {
    const m = this.motions;
    const s = this.numbering.slots[row] as number;
    if (s < 0) {
      const u = this.numbering.initial(row);
      if (u !== undefined) this.put(row, u.run.flags, u.run.stretches[0] as Segment);
      return;
    }
    const b = m.base(s);
    const runs = m.runs;
    const flags = runs[b + 1] as number;
    // An earlier stretch plays at `t`, as after a seek back with history kept.
    if ((flags & OLDER) !== 0 && t < (runs[b] as number)) this.put(row, flags, m.playing(s, t));
    else this.put(row, flags, m.latest(s));
  }

  /** Release times are relative to the subject's anchor, with its remaining delay in f64. */
  private anchorAt(row: number): number {
    const offset = this.delays === null ? 0 : (this.delays[row] as number) - this.delayAnchor;
    return this.anchors.anchor - offset;
  }

  private put(row: number, flags: number, seg: Segment): void {
    const anchors = this.anchors;
    putRun(
      this.rows,
      row * this.stride,
      this.motions,
      anchors.mark(flags),
      seg,
      this.anchorAt(row),
    );
  }

  /** The rows written since the last call, as sorted `[start, end)` byte ranges, touching ones joined. */
  take(): [number, number][] {
    const moved = this.moved;
    this.moved = null;
    if (this.all) {
      this.all = false;
      this.dirty.clear();
      return this.rows.length > 0 ? [[0, this.rows.byteLength]] : [];
    }
    const bytes = this.stride * 4;
    const out = rangesOf(this.dirty, bytes);
    this.dirty.clear();
    return moved === null ? out : spliced(out, moved[0] * bytes, moved[1] * bytes);
  }

  /** Stops listening to the patch. */
  detach(): void {
    this.detached = true;
    if (this.motions.listener === this.listen) this.motions.watch(null);
  }
}
