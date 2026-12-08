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
  /** Each subject's position in `list`, made the first time a retarget asks. */
  index: Map<I, number> | null;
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

  private readonly reading: (Set<I> | null)[] = [];

  begin(): void {
    this.reading.push(null);
  }

  end(): void {
    this.reading.pop();
  }

  record(at: number, list: readonly I[], columns: readonly Column[], n = list.length): void {
    const forgotten = this.reading[this.reading.length - 1];
    if (this.now.at !== at) {
      const spare = this.before;
      this.before = this.now;
      this.now = spare;
      spare.at = at;
      spare.pulls.length = spare.count;
      for (const p of spare.pulls) {
        p.list.length = 0;
        p.index = null;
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
      p = f.pulls[f.count] ?? { list: [], keys: [], axes: [], arrays: [], data: [], index: null };
      f.pulls[f.count++] = p;
    }
    p.list.length = n;
    for (let i = 0; i < n; i++) {
      const subject = list[i] as I;
      p.list[i] = forgotten?.has(subject) ? FORGOTTEN : subject;
    }
    p.index = null;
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
      const { buffer, byteOffset } = col.out;
      data.set(new Float64Array(buffer, byteOffset, len));
      p.keys[c] = col.key;
      p.axes[c] = col.axes;
      p.arrays[c] = col.array;
    }
  }

  /** The subject's last two frames here, latest first, each with the channels pulled for it. */
  frames(subject: I): { at: number; pose: Record<string, unknown> }[] {
    const out: { at: number; pose: Record<string, unknown> }[] = [];
    for (const f of [this.now, this.before]) {
      if (Number.isNaN(f.at)) continue;
      const pose = poseIn(f, subject);
      if (pose !== undefined) out.push({ at: f.at, pose });
    }
    return out;
  }

  forget(subject: I): void {
    for (let i = 0; i < this.reading.length; i++) {
      const forgotten = this.reading[i] ?? new Set<I>();
      forgotten.add(subject);
      this.reading[i] = forgotten;
    }
    for (const f of [this.now, this.before]) {
      for (let k = 0; k < f.count; k++) {
        const p = f.pulls[k] as Pulled<I>;
        for (let i = 0; i < p.list.length; i++)
          if (sameSubject(p.list[i], subject)) p.list[i] = FORGOTTEN;
        p.index?.delete(subject);
      }
    }
  }

  clear(): void {
    this.now = frame();
    this.before = frame();
  }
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

/** What a frame's pulls wrote for `subject`, the latest pull first; undefined where none read it. */
function poseIn<I>(f: Frame<I>, subject: I): Record<string, unknown> | undefined {
  let pose: Record<string, unknown> | undefined;
  let seen: Set<string> | undefined;
  for (let k = f.count - 1; k >= 0; k--) {
    const p = f.pulls[k] as Pulled<I>;
    if (p.index === null) {
      p.index = new Map();
      for (let i = 0; i < p.list.length; i++) {
        const subject = p.list[i] as I | typeof FORGOTTEN;
        if (subject !== FORGOTTEN) p.index.set(subject, i);
      }
    }
    const i = p.index.get(subject);
    if (i === undefined) continue;
    pose ??= Object.create(null) as Record<string, unknown>;
    seen ??= new Set();
    for (let c = 0; c < p.keys.length; c++) {
      const key = p.keys[c] as string;
      if (seen.has(key)) continue;
      seen.add(key);
      const axes = p.axes[c] as number;
      const data = p.data[c] as Float64Array;
      const v = valueAt(data, i * axes, axes, p.arrays[c]);
      if (v !== undefined) pose[key] = v;
    }
  }
  return pose;
}
