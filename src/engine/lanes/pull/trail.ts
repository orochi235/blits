import { Store } from '../../history/seek/store.js';
import type { Column } from './layout.js';
import { valueAt } from './sample.js';

export { Probes, type Sample } from './probes.js';

const FORGOTTEN = Symbol('forgotten subject');

/** One `pull`'s subjects and the numbers it wrote for them, column by column. */
interface Pulled<I> {
  list: (I | typeof FORGOTTEN)[];
  keys: string[];
  axes: number[];
  arrays: boolean[];
  data: Float64Array[];
  /** Each subject's position in `list`, objects held weakly, made the first time a retarget asks. */
  index: Store<I, number> | null;
  /** Subjects dropped since this pull was recorded, which no read takes from it. */
  forgotten: Set<I> | null;
  order: number;
  seq: number;
}

/** Every `pull` made at one mix time. */
interface Frame<I> {
  at: number;
  pulls: Pulled<I>[];
  count: number;
}

const frame = <I>(): Frame<I> => ({ at: Number.NaN, pulls: [], count: 0 });

/**
 * The last two frames `pull` read, kept as copies of its columns: the first retarget from
 * `'current'` takes the speed to leave at from them, as the mix keeps no poses until one is cued.
 * Copying the columns costs nothing a `pull` would notice, where keeping a pose a subject would.
 */
export class Trail<I> {
  private now: Frame<I> = frame();
  private before: Frame<I> = frame();

  private readonly reading: { rows: number; forgotten?: Map<I, number> }[] = [];
  /** By call depth, the rows a pull whose columns alias wrote, before a later column wrote over them. */
  private readonly staged: Float64Array[][] = [];

  begin(): void {
    this.reading.push({ rows: 0 });
  }

  end(): void {
    this.reading.pop();
  }

  /**
   * Places for this call's rows, column by column, which a pull whose output columns alias writes
   * each folded value into as it writes the output: the output keeps only the last column's numbers
   * where they overlap, and `record` copies from these instead.
   */
  stage(columns: readonly Column[], rows: number): Float64Array[] {
    const depth = this.reading.length - 1;
    let staged = this.staged[depth];
    if (staged === undefined) {
      staged = [];
      this.staged[depth] = staged;
    }
    staged.length = columns.length;
    for (let c = 0; c < columns.length; c++) {
      const len = rows * (columns[c] as Column).axes;
      const data = staged[c];
      if (data === undefined || data.length < len) staged[c] = new Float64Array(Math.max(len, 64));
    }
    return staged;
  }

  /** How many rows the pull under way has written, from its first. */
  get through(): number {
    return this.reading.at(-1)?.rows ?? 0;
  }

  /** Notes that the pull under way has written its first `rows` rows. */
  readThrough(rows: number): void {
    const call = this.reading.at(-1);
    if (call !== undefined) call.rows = rows;
  }

  /** Records what a pull at `at` wrote; one that sampled nothing leaves the frames before it alone. */
  record(
    at: number,
    list: readonly I[],
    columns: readonly Column[],
    n = list.length,
    order = 0,
    staged?: readonly Float64Array[],
    seq = -1,
  ): void {
    if (n === 0 || !columns.some((c) => c.axes > 0)) return;
    const forgotten = this.reading.at(-1)?.forgotten;
    if (this.now.at !== at) {
      const spare = this.before;
      this.before = this.now;
      this.now = spare;
      spare.at = at;
      spare.pulls.length = spare.count;
      for (const p of spare.pulls) {
        p.list.length = 0;
        p.index = null;
        p.forgotten = null;
      }
      spare.count = 0;
    }
    const f = this.now;
    let i = f.count - 1;
    while (i >= 0 && !samePull(f.pulls[i] as Pulled<I>, list, columns, n)) i--;
    let p: Pulled<I>;
    if (i >= 0) {
      p = f.pulls[i] as Pulled<I>;
      // A repeated pull still comes last for any subject or column it shares with others.
      for (let j = i + 1; j < f.count; j++) f.pulls[j - 1] = f.pulls[j] as Pulled<I>;
      f.pulls[f.count - 1] = p;
    } else {
      p = f.pulls[f.count] ?? {
        list: [],
        keys: [],
        axes: [],
        arrays: [],
        data: [],
        index: null,
        forgotten: null,
        order,
        seq,
      };
      f.pulls[f.count++] = p;
    }
    p.order = order;
    p.seq = seq;
    p.list.length = n;
    if (forgotten === undefined) for (let i = 0; i < n; i++) p.list[i] = list[i] as I;
    else
      for (let i = 0; i < n; i++) {
        const subject = list[i] as I;
        p.list[i] = i < (forgotten.get(subject) ?? 0) ? FORGOTTEN : subject;
      }
    p.index = null;
    p.forgotten = null;
    p.keys.length = columns.length;
    p.axes.length = columns.length;
    p.arrays.length = columns.length;
    for (let c = 0; c < columns.length; c++) {
      const col = columns[c] as Column;
      const len = n * col.axes;
      let data = p.data[c];
      if (data === undefined || data.length < len) {
        data = new Float64Array(Math.max(len, 64));
        p.data[c] = data;
      }
      const from = staged?.[c];
      if (from !== undefined) data.set(from.subarray(0, len));
      else {
        const { buffer, byteOffset } = col.out;
        data.set(new Float64Array(buffer, byteOffset, len));
      }
      p.keys[c] = col.key;
      p.axes[c] = col.axes;
      p.arrays[c] = col.array;
    }
  }

  /** The subject's last two sampled times, with the pulls visible by `through`. */
  frames(subject: I, ordered = false, through = Infinity): TrailSample[] {
    const out: TrailSample[] = [];
    for (const f of [this.now, this.before]) {
      if (Number.isNaN(f.at)) continue;
      const one = poseIn(f, subject, ordered, through);
      if (one !== undefined) out.push(one);
    }
    return out;
  }

  /** Whether a frame kept here read the subject only after frame `through`, with one before it let go of. */
  hides(subject: I, through: number): boolean {
    if (Number.isNaN(this.before.at)) return false;
    for (const f of [this.now, this.before])
      if (
        !Number.isNaN(f.at) &&
        poseIn(f, subject, false, through) === undefined &&
        poseIn(f, subject, false, Infinity) !== undefined
      )
        return true;
    return false;
  }

  forget(subject: I): void {
    for (const call of this.reading) {
      call.forgotten ??= new Map();
      call.forgotten.set(subject, call.rows);
    }
    // Marked, not searched for: a churning host drops subjects by the hundred against long pulls.
    // Once the marks outnumber the pull's rows, its index costs no more than they do, and holds
    // none of the subjects it never read, which a frame kept through a pause would gather.
    for (const f of [this.now, this.before]) {
      for (let k = 0; k < f.count; k++) {
        const p = f.pulls[k] as Pulled<I>;
        if (p.index === null && p.forgotten !== null && p.forgotten.size >= p.list.length) {
          p.index = indexOf(p);
          p.forgotten = null;
        }
        if (p.index !== null) p.index.delete(subject);
        else if (p.forgotten === null) p.forgotten = new Set([subject]);
        else p.forgotten.add(subject);
      }
    }
  }

  /**
   * No pull is recorded from here on: holds the subjects of the last two frames weakly, where
   * the next pulls would have replaced them.
   */
  settle(): void {
    for (const f of [this.now, this.before]) {
      f.pulls.length = f.count;
      for (const p of f.pulls) {
        p.index ??= indexOf(p);
        p.list = [];
        p.forgotten = null;
      }
    }
  }

  clear(): void {
    this.now = frame();
    this.before = frame();
  }
}

/** Where each subject a pull read stands in its list, those dropped since left out. */
function indexOf<I>(p: Pulled<I>): Store<I, number> {
  const index = new Store<I, number>();
  for (let i = 0; i < p.list.length; i++) {
    const subject = p.list[i] as I | typeof FORGOTTEN;
    if (subject !== FORGOTTEN && p.forgotten?.has(subject) !== true) index.set(subject, i);
  }
  return index;
}

function sameSubject(a: unknown, b: unknown): boolean {
  return a === b || (Number.isNaN(a) && Number.isNaN(b));
}

function samePull<I>(
  p: Pulled<I>,
  list: readonly I[],
  columns: readonly Column[],
  rows: number,
): boolean {
  if (p.list.length !== rows || p.keys.length !== columns.length) return false;
  for (let c = 0; c < columns.length; c++) if (p.keys[c] !== columns[c]?.key) return false;
  for (let i = 0; i < rows; i++) if (!sameSubject(p.list[i], list[i])) return false;
  return true;
}

interface TrailSample {
  at: number;
  pose: Record<string, unknown>;
  order?: number;
  orders?: Map<string, number>;
}

/** What a frame's pulls wrote for `subject`, the latest pull first; undefined where none read it. */
function poseIn<I>(
  f: Frame<I>,
  subject: I,
  ordered: boolean,
  through: number,
): TrailSample | undefined {
  let sample: TrailSample | undefined;
  let seen: Set<string> | undefined;
  for (let k = f.count - 1; k >= 0; k--) {
    const p = f.pulls[k] as Pulled<I>;
    if (p.seq > through) continue;
    if (p.index === null) {
      p.index = indexOf(p);
    }
    const i = p.index.get(subject);
    if (i === undefined) continue;
    sample ??= {
      at: f.at,
      pose: Object.create(null) as Record<string, unknown>,
      ...(ordered ? { order: p.order, orders: new Map() } : {}),
    };
    seen ??= new Set();
    for (let c = 0; c < p.keys.length; c++) {
      const axes = p.axes[c] as number;
      // A zero-width column holds no numbers to say whether the pose had the vector at all.
      if (axes === 0) continue;
      const key = p.keys[c] as string;
      if (seen.has(key)) continue;
      seen.add(key);
      sample.orders?.set(key, p.order);
      const data = p.data[c] as Float64Array;
      const v = valueAt(data, i * axes, axes, p.arrays[c]);
      if (v !== undefined || ordered) sample.pose[key] = v;
    }
  }
  return sample;
}
