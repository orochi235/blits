import type { Channel } from '../../../types.js';
import { axesOf, isVec } from '../../fold/channels.js';
import { copySample } from '../../mix/debug/clone.js';
import type { Subject } from '../../subject/subject.js';
import type { Column } from './layout.js';
import { valueAt } from './sample.js';
import { written } from './written.js';

/**
 * One frame's pose of a subject, and whether it holds every channel or only those pulled. `order`
 * says when the whole pose was read, and `orders` when a channel read apart from it was.
 */
export interface Sample {
  at: number;
  pose: Record<string, unknown>;
  whole: boolean;
  order?: number;
  latestOrder?: number;
  orders?: ReadonlyMap<string, number>;
  /** Channels this frame read only through a pull, even if the frame also had a whole probe. */
  pullOnly?: ReadonlySet<string>;
}

/**
 * Every probed subject's last two poses, where a host probes into its own object and the mix keeps
 * no poses: one row a subject in one buffer, its number on the subject's chain head, so a probe
 * makes no lookup and allocates nothing for it. Typed arrays a head, or a plain object written by
 * key, cost a 10,000-subject probe frame 30–60% (2026-11-08). A row holds its two frames' times and
 * which half is the latest, then each half’s read order and frame number, then both poses; a value that is not numbers goes in the head's
 * `probeOther`.
 */
export class Probes {
  private readonly names: readonly string[];
  /** Where each channel's numbers start in a half; the last entry is the half's width. */
  private readonly layout: Int32Array;
  private readonly width: number;
  private readonly stride: number;
  private rows = new Float64Array(0);
  /**
   * By row, for each half and channel, when a `pull` last wrote that channel alone; 0 for never. It
   * counts only where its absolute value is later than the half's own order, which is NaN for
   * a half no probe noted whole. Negative where a whole probe had no value for that channel.
   * Apart from the rows and none until a pull needs it, so a probe never touches it.
   */
  private pulled = new Float64Array(0);
  /** Whether each channel's values are arrays, which one axis alone does not say. */
  private readonly arrays: readonly boolean[];
  /** Handed to a note on a head with no `probeOther`, and given to it where the note kept a value. */
  private spare: unknown[];
  /**
   * By row, the array of values its head was given, so a seek can empty them all. Held weakly, as a
   * value that refers back to its subject would otherwise keep the subject for good.
   */
  private readonly given = new Map<number, WeakRef<unknown[]>>();
  private count = 0;
  private free: number[] = [];
  private readonly collected = new FinalizationRegistry<{ row: number; epoch: number }>(
    ({ row, epoch }) => {
      if (epoch === this.epoch) this.recycle(row);
    },
  );
  private readonly noter: Noter;
  /** Moved on by a seek: a head noted before then holds a row no longer its own. */
  epoch = 0;

  constructor(names: readonly string[], channels: readonly Channel<unknown>[]) {
    this.names = names;
    const at = new Int32Array(channels.length + 1);
    for (let i = 0; i < channels.length; i++)
      at[i + 1] = (at[i] as number) + axesOf(channels[i] as Channel<unknown>);
    this.layout = at;
    this.arrays = channels.map((c) => Array.isArray(c.rest) || isVec(c));
    this.width = at[channels.length] as number;
    this.stride = 7 + 2 * this.width;
    this.noter = noterFor(names, at);
    this.spare = this.unkept();
  }

  private unkept(): unknown[] {
    return new Array<unknown>(2 * this.names.length).fill(undefined);
  }

  /** Copies a probe's pose into the head's row, over the older half once the frame moves on. */
  note(
    head: Subject<unknown>,
    pose: Record<string, unknown>,
    clock: { readonly sampled: number; readonly seq?: number },
    order = 0,
  ): void {
    // Read here, not passed: a double handed to a call V8 does not inline is boxed, 16 B a probe.
    const now = clock.sampled;
    const rows = this.rowOf(head);
    const base = head.probeRow * this.stride;
    if (rows[base] !== now) {
      rows[base + 1] = rows[base] as number;
      rows[base] = now;
      rows[base + 2] = 1 - (rows[base + 2] as number);
    }
    const half = rows[base + 2] as number;
    rows[base + 3 + half] = order;
    rows[base + 5 + half] = clock.seq ?? -1;
    const into = base + 7 + half * this.width;
    const own = head.probeOther;
    const other = own ?? this.spare;
    if (
      this.noter(rows, other, into, half * this.names.length, pose, own !== null) &&
      own === null
    ) {
      head.probeOther = other;
      this.given.set(head.probeRow, new WeakRef(other));
      this.spare = this.unkept();
    }
  }

  /**
   * Copies row `n` of a pull's columns into the head's row, over the same channels of what this frame
   * has there. The numbers are read back from the columns, or from `pose` where those overlap.
   */
  notePulled(
    head: Subject<unknown>,
    columns: readonly Column[],
    n: number,
    pose: Record<string, unknown> | null,
    clock: { readonly sampled: number; readonly seq?: number },
    order: number,
  ): void {
    const now = clock.sampled;
    const rows = this.rowOf(head);
    const row = head.probeRow;
    const names = this.names.length;
    const base = row * this.stride;
    if ((row + 1) * 2 * names > this.pulled.length) {
      const grown = new Float64Array((rows.length / this.stride) * 2 * names);
      grown.set(this.pulled);
      this.pulled = grown;
    }
    const pulled = this.pulled;
    const other = head.probeOther;
    if (rows[base] !== now) {
      rows[base + 1] = rows[base] as number;
      rows[base] = now;
      const next = 1 - (rows[base + 2] as number);
      rows[base + 2] = next;
      rows[base + 3 + next] = Number.NaN;
      const from = (2 * row + next) * names;
      pulled.fill(0, from, from + names);
      other?.fill(undefined, next * names, (next + 1) * names);
    }
    const half = rows[base + 2] as number;
    rows[base + 5 + half] = clock.seq ?? -1;
    const into = base + 7 + half * this.width;
    const probed = rows[base + 3 + half] as number;
    for (const c of columns) {
      const axes = c.axes;
      if (axes === 0) continue;
      const to = into + (this.layout[c.slot] as number);
      const slot = (2 * row + half) * names + c.slot;
      const previous = pulled[slot] as number;
      const missing =
        !Number.isNaN(probed) &&
        (Math.abs(previous) > probed
          ? previous < 0
          : Number.isNaN(rows[to]) && other?.[half * names + c.slot] === undefined);
      if (pose === null)
        for (let a = 0; a < axes; a++) rows[to + a] = c.out[n * axes + a] as number;
      else {
        const v = pose[c.key];
        for (let a = 0; a < axes; a++)
          rows[to + a] = Array.isArray(v) ? v[a] : typeof v === 'number' ? v : Number.NaN;
      }
      pulled[slot] = missing ? -order : order;
      if (other !== null) other[half * names + c.slot] = undefined;
    }
  }

  /** The head's row, given one first where it has none since the last seek. */
  private rowOf(head: Subject<unknown>): Float64Array {
    if (head.probeEpoch === this.epoch && head.probeRow >= 0) return this.rows;
    const row = this.free.length > 0 ? (this.free.pop() as number) : this.count++;
    if ((row + 1) * this.stride > this.rows.length) {
      const grown = new Float64Array(Math.max(64, row + 1) * 2 * this.stride);
      grown.set(this.rows);
      this.rows = grown;
    }
    this.collected.unregister(head);
    this.collected.register(head, { row, epoch: this.epoch }, head);
    head.probeRow = row;
    head.probeEpoch = this.epoch;
    head.probeOther = null;
    const base = row * this.stride;
    // A time no frame has, so the note that follows takes the row's first half as its latest.
    this.rows[base] = Number.NaN;
    this.rows[base + 1] = Number.NaN;
    this.rows[base + 2] = 1;
    return this.rows;
  }

  /** Keeps a row when the subject's next chain begins at a different record. */
  move(from: Subject<unknown>, to: Subject<unknown>): void {
    const row = from.probeRow;
    if (row < 0) return;
    this.collected.unregister(from);
    from.probeRow = -1;
    const other = from.probeOther;
    from.probeOther = null;
    if (from.probeEpoch !== this.epoch) return;
    to.probeRow = row;
    to.probeEpoch = this.epoch;
    to.probeOther = other;
    this.collected.register(to, { row, epoch: this.epoch }, to);
  }

  /** Gives a dropped subject's row back. */
  release(head: Subject<unknown>): void {
    this.collected.unregister(head);
    if (head.probeEpoch === this.epoch && head.probeRow >= 0) this.recycle(head.probeRow);
    head.probeRow = -1;
    head.probeOther = null;
  }

  private recycle(row: number): void {
    this.free.push(row);
    this.given.delete(row);
  }

  /** Forgets every row and the values kept beside it, as a seek makes them stale. */
  clear(): void {
    for (const ref of this.given.values()) ref.deref()?.fill(undefined);
    this.given.clear();
    this.epoch++;
    this.count = 0;
    this.free = [];
  }

  /**
   * The poses noted on a head, latest first, pushed onto `out`; none from before a seek. Whether it
   * left the latest out as read after frame `through`, having let go of one before its two.
   */
  samples(head: Subject<unknown> | undefined, out: Sample[], through = Infinity): boolean {
    if (head === undefined || head.probeEpoch !== this.epoch || head.probeRow < 0) return false;
    const base = head.probeRow * this.stride;
    const half = this.rows[base + 2] as number;
    const prevAt = this.rows[base + 1] as number;
    const shows = (this.rows[base + 5 + half] as number) <= through;
    if (shows) out.push(this.sampleOf(head, half, this.rows[base] as number));
    if (!Number.isNaN(prevAt) && (this.rows[base + 6 - half] as number) <= through)
      out.push(this.sampleOf(head, 1 - half, prevAt));
    return !shows && !Number.isNaN(prevAt);
  }

  /**
   * One half of a row as a pose. A channel with no number and no other value is left out of a whole
   * pose; one a pull read so is there as undefined, and one no read gave is not.
   */
  private sampleOf(head: Subject<unknown>, half: number, at: number): Sample {
    const pose = Object.create(null) as Record<string, unknown>;
    const base = head.probeRow * this.stride;
    const from0 = base + 7 + half * this.width;
    const order = this.rows[base + 3 + half] as number;
    const whole = !Number.isNaN(order);
    const names = this.names.length;
    const others = half * names;
    const pulled = (2 * head.probeRow + half) * names;
    let latestOrder = whole ? order : 0;
    let orders: Map<string, number> | undefined;
    let pullOnly: Set<string> | undefined;
    for (let i = 0; i < names; i++) {
      const key = this.names[i] as string;
      const read = this.pulled[pulled + i] ?? 0;
      const apart = whole ? Math.abs(read) > order : read > 0;
      if (!whole && !apart) continue;
      const from = from0 + (this.layout[i] as number);
      const axes = (this.layout[i + 1] as number) - (this.layout[i] as number);
      if (apart) {
        orders ??= new Map();
        orders.set(key, Math.abs(read));
        latestOrder = Math.max(latestOrder, Math.abs(read));
        if (read < 0) {
          pullOnly ??= new Set();
          pullOnly.add(key);
        }
        pose[key] = valueAt(this.rows, from, axes, this.arrays[i]);
        continue;
      }
      const kept = head.probeOther?.[others + i];
      if (kept !== undefined) pose[key] = copySample(kept);
      else {
        const v = valueAt(this.rows, from, axes);
        if (v !== undefined) pose[key] = v;
      }
    }
    return {
      at,
      pose,
      whole,
      order: whole ? order : 0,
      latestOrder,
      ...(orders === undefined ? {} : { orders }),
      ...(pullOnly === undefined ? {} : { pullOnly }),
    };
  }
}

/**
 * Copies a pose's channels into a row's half from `into`, a value that is not numbers into `other`
 * from `others`, clearing what `other` held there only where `clear`; true where one went there.
 */
type Noter = (
  rows: Float64Array,
  other: unknown[],
  into: number,
  others: number,
  pose: Record<string, unknown>,
  clear: boolean,
) => boolean;

/** A noter for these channels, each read by its name in place, or a loop where `Function` is refused. */
function noterFor(names: readonly string[], layout: Int32Array): Noter {
  const lines: string[] = [];
  for (let i = 0; i < names.length; i++) {
    const at = layout[i] as number;
    const axes = (layout[i + 1] as number) - at;
    const fits =
      axes === 1 ? "typeof v === 'number' && v === v" : axes > 1 ? `numbers(v, ${axes})` : 'false';
    const store =
      axes === 1
        ? `r[into + ${at}] = v;`
        : Array.from({ length: axes }, (_, a) => `r[into + ${at + a}] = v[${a}];`).join(' ');
    lines.push(`v = p[${JSON.stringify(names[i])}];`);
    lines.push(
      `if (${fits}) { ${store} if (clear && o[others + ${i}] !== undefined) o[others + ${i}] = undefined; }`,
    );
    const missing = axes === 0 ? '' : `r[into + ${at}] = NaN;`;
    lines.push(`else { ${missing} if ((o[others + ${i}] = copy(v)) !== undefined) odd = true; }`);
  }
  const make = written<(c: typeof copySample, n: typeof numbers) => Noter>(
    ['copy', 'numbers'],
    `return function note(r, o, into, others, p, clear) {\nlet v, odd = false;\n${lines.join('\n')}\nreturn odd;\n};`,
  );
  return make === undefined
    ? (...args) => noteLoop(names, layout, ...args)
    : make(copySample, numbers);
}

function noteLoop(
  names: readonly string[],
  layout: Int32Array,
  rows: Float64Array,
  other: unknown[],
  into: number,
  others: number,
  pose: Record<string, unknown>,
  clear: boolean,
): boolean {
  let odd = false;
  for (let i = 0; i < names.length; i++) {
    const v = pose[names[i] as string];
    const from = into + (layout[i] as number);
    const axes = (layout[i + 1] as number) - (layout[i] as number);
    if (axes === 1 && typeof v === 'number' && !Number.isNaN(v)) rows[from] = v;
    else if (axes > 1 && numbers(v, axes))
      for (let a = 0; a < axes; a++) rows[from + a] = v[a] as number;
    else {
      if (axes > 0) rows[from] = Number.NaN;
      const kept = copySample(v);
      other[others + i] = kept;
      if (kept !== undefined) odd = true;
      continue;
    }
    if (clear && other[others + i] !== undefined) other[others + i] = undefined;
  }
  return odd;
}

function numbers(v: unknown, axes: number): v is number[] {
  if (!Array.isArray(v) || v.length !== axes) return false;
  for (let a = 0; a < axes; a++) if (typeof v[a] !== 'number' || Number.isNaN(v[a])) return false;
  return true;
}
