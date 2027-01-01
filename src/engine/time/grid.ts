import type { Mixer } from '../mix/mixer.js';
import { overLimit, timeRounding } from '../trace/trace-time.js';
import { above } from './transport/stamps.js';

/**
 * One grid setting on a timeline: from mix time `at`, set in frame `seq`, sampling reads round
 * down to the nearest `origin + k * grid`. A `grid` of 0 is off.
 */
export interface GridMark {
  readonly seq: number;
  readonly at: number;
  readonly grid: number;
  readonly origin: number;
  readonly debuggerWrite?: boolean;
}

/** Counts every change to any grid line, so a cached sampling time knows when it went stale. */
let revision = 0;

/** The revision every grid line stands at. */
export function gridRevision(): number {
  return revision;
}

/** Throws for a grid that is not 0 (off) or a finite number of ms above 0. */
export function checkGrid(grid: number): void {
  if (!(grid >= 0 && grid < Number.POSITIVE_INFINITY))
    throw new RangeError(
      `blits: a grid is a finite number of ms above 0, or 0 for none, not ${grid}`,
    );
}

/**
 * The grid settings a mix or a transport went through, oldest first. A read at a mix time rounds
 * by the setting in force then; a seek back cuts the settings made after the frame it lands in,
 * and the tape makes them again.
 */
export class GridLine {
  private marks: GridMark[];
  private shedPauseSeq = -Infinity;
  /**
   * A setting the host made while recorded calls lay ahead, after a seek back: untaped, it stands
   * over the recorded ones from its time on, as a drive's rate does, until a seek drops it or the
   * tape runs out of calls and it is made for real.
   */
  private over: GridMark | null;
  private edit: GridMark | null;

  constructor(
    grid: number,
    marks?: GridMark[],
    over: GridMark | null = null,
    edit: GridMark | null = null,
  ) {
    this.marks = marks ?? [
      { seq: Number.NEGATIVE_INFINITY, at: Number.NEGATIVE_INFINITY, grid, origin: 0 },
    ];
    this.over = over;
    this.edit = edit;
  }

  /** The setting in force now: the host's over the tape's, else the latest one made. */
  get hostCurrent(): GridMark {
    return this.over ?? this.made;
  }

  /** The latest effective setting, including a debugger’s edit. */
  get current(): GridMark {
    return this.edit ?? this.hostCurrent;
  }

  /** The latest setting made for real, whatever the host holds over it. */
  get made(): GridMark {
    return this.marks[this.marks.length - 1] as GridMark;
  }

  /** Whether any setting it still holds is on. */
  get on(): boolean {
    return (
      (this.edit?.grid ?? 0) > 0 || (this.over?.grid ?? 0) > 0 || this.marks.some((m) => m.grid > 0)
    );
  }

  /** The setting the host made over the tape's, if any. */
  get held(): GridMark | null {
    return this.over;
  }

  /** Sets `grid` from mix time `at` over the tape's settings, without one of its own. */
  hold(grid: number, at: number, seq: number, origin: number): void {
    revision++;
    this.over = { seq, at, grid, origin };
  }

  /** Takes back the setting made over the tape's, answering it. */
  release(): GridMark | null {
    const over = this.over;
    if (over !== null) {
      revision++;
      this.over = null;
    }
    return over;
  }

  /** The setting in force at mix time `t`; the latest one for NaN, before the first sync. */
  at(t: number): GridMark {
    return this.debugAt(t) ?? this.hostAt(t);
  }

  debugAt(t: number): GridMark | null {
    const edit = this.edit;
    return edit !== null && (Number.isNaN(t) || t >= edit.at) ? edit : null;
  }

  debug(grid: number, at: number, seq: number, origin: number): void {
    revision++;
    this.edit = { seq, at: Number.isNaN(at) ? -Infinity : at, grid, origin, debuggerWrite: true };
  }

  clearDebug(): boolean {
    if (this.edit === null) return false;
    revision++;
    this.edit = null;
    return true;
  }

  hostAt(t: number): GridMark {
    const over = this.over;
    if (over !== null && (Number.isNaN(t) || t >= over.at)) return over;
    return this.recordedAt(t);
  }

  /** A retained host grid that conflicts with a member’s grid after `t`, if one exists. */
  conflictAfter(t: number, grid: number): number | undefined {
    const over = this.over;
    if (over !== null && over.at > t && over.grid > 0 && over.grid !== grid) return over.grid;
    for (let i = this.marks.length - 1; i >= 0; i--) {
      const mark = this.marks[i] as GridMark;
      if (!(mark.at > t)) break;
      if (mark.grid > 0 && mark.grid !== grid) return mark.grid;
    }
  }

  /** The setting recorded at mix time `t`, beneath any held setting. */
  recordedAt(t: number): GridMark {
    const marks = this.marks;
    let i = marks.length - 1;
    if (Number.isNaN(t)) return marks[i] as GridMark;
    while (i > 0 && (marks[i] as GridMark).at > t) i--;
    return marks[i] as GridMark;
  }

  /**
   * Sets `grid` from mix time `at` in frame `seq`, counting its cells from `origin`. With `cuts`, on
   * a clock with no history, whose settings no seek takes back by frame, those from `at` on go.
   */
  set(
    grid: number,
    at: number,
    seq: number,
    origin = Number.isNaN(at) ? 0 : at,
    cuts = false,
  ): void {
    revision++;
    if (cuts) {
      let n = this.marks.length;
      while (n > 1 && (this.marks[n - 1] as GridMark).at >= at) n--;
      this.marks.length = n;
    }
    const mark = {
      seq,
      at: Number.isNaN(at) ? Number.NEGATIVE_INFINITY : at,
      grid,
      origin,
    };
    const last = this.made;
    // A second write in the same frame at the same time replaces the first.
    if (this.marks.length > 1 && last.seq === seq && last.at === mark.at)
      this.marks[this.marks.length - 1] = mark;
    else if (!Number.isFinite(mark.at)) this.marks = [mark];
    else this.marks.push(mark);
  }

  /** The mix time of the first setting in force after `t`; Infinity for none. */
  after(t: number): number {
    const edit = this.edit?.at ?? Infinity;
    if (t >= edit) return Infinity;
    const over = this.over;
    if (over !== null && t >= over.at) return edit;
    let next = Math.min(edit, over?.at ?? Infinity);
    for (let i = this.marks.length - 1; i >= 0; i--) {
      const { at } = this.marks[i] as GridMark;
      if (!(at > t)) break;
      if (at < next) next = at;
    }
    return next;
  }

  /** Lets go of the settings made after frame `seq`, which a seek back to it takes back. */
  cut(seq: number, held = false): void {
    if (held && this.over !== null && this.over.seq > seq) this.release();
    if (this.edit !== null && this.edit.seq > seq) this.clearDebug();
    let n = this.marks.length;
    while (n > 1 && (this.marks[n - 1] as GridMark).seq > seq) n--;
    if (n === this.marks.length) return;
    revision++;
    this.marks.length = n;
  }

  /** Lets go of the settings no read at or after mix time `reach` needs. */
  shed(reach: number, paused?: { at: number; seq: number }): void {
    let drop = 0;
    while (drop + 1 < this.marks.length && (this.marks[drop + 1] as GridMark).at <= reach) drop++;
    if (drop > 0) this.marks.splice(0, drop);
    if (paused === undefined || paused.seq === this.shedPauseSeq) return;
    this.shedPauseSeq = paused.seq;
    const { at, seq } = paused;
    const marks = this.marks;
    if (marks[marks.length - 2]?.at !== at) return;

    // Keep the newest setting the oldest retained frame can read, as well as everything it cannot
    // read yet. Settings from earlier mix times may still be read by a seek to before the pause.
    let lo = 0;
    let hi = marks.length;
    while (lo < hi) {
      const mid = (lo + hi) >>> 1;
      if ((marks[mid] as GridMark).at < at) lo = mid + 1;
      else hi = mid;
    }
    const first = lo;
    hi = marks.length;
    while (lo < hi) {
      const mid = (lo + hi) >>> 1;
      const mark = marks[mid] as GridMark;
      if (mark.at === at && mark.seq <= seq) lo = mid + 1;
      else hi = mid;
    }
    if (lo > first + 1) marks.splice(first, lo - first - 1);
  }

  /** A live snapshot for putting a failed seek back. */
  checkpoint(): GridLine {
    return new GridLine(0, [...this.marks], this.over, this.edit);
  }

  /** A copy that a projection reads by, which later settings on this one leave alone. */
  copy(): GridLine {
    return new KeptLine(0, [...this.marks], this.over, this.edit);
  }
}

/** A projection's line, which keeps every setting it moves past, for a trace to list their cells. */
class KeptLine extends GridLine {
  override shed(): void {}
}

/** Where cell `n` of `mark`'s grid starts. */
function edgeOf(mark: GridMark, n: number): number {
  return mark.origin + n * mark.grid;
}

/**
 * The number of the cell of `mark`'s grid that `t` is in. A boundary the host lands on by a computed
 * time can fall a few representable steps short of it, and is in the cell it starts.
 */
function cellOf(t: number, mark: GridMark): number {
  const n = Math.floor((t - mark.origin) / mark.grid);
  const slack = Math.min(2 * timeRounding(t, mark.origin), mark.grid / 4);
  return t >= edgeOf(mark, n + 1) - slack ? n + 1 : n;
}

/** `t` rounded down onto `mark`'s grid; `t` itself where the grid is off. */
export function snap(t: number, mark: GridMark): number {
  return mark.grid === 0 ? t : edgeOf(mark, cellOf(t, mark));
}

/**
 * The grid setting `mix` reads by at mix time `t`: its transport's where that one is on then,
 * else its own; undefined where neither has ever had one. One the host holds on the mix over the
 * tape stands over one recorded on the transport after it, too.
 */
export function gridMarkOf<I, O>(mix: Mixer<I, O>, t: number): GridMark | undefined {
  return gridMarkOn(mix.clock.grids, mix.grids, t);
}

/** `gridMarkOf` by the grid lines of a transport and of a mix on it, null for one with none. */
function gridMarkOn(
  shared: GridLine | null,
  own: GridLine | null,
  t: number,
): GridMark | undefined {
  if (shared !== null) {
    const mark = shared.at(t);
    if (own === null) return mark;
    if (mark.grid > 0) {
      if (mark.debuggerWrite) return mark;
      const edited = own.debugAt(t);
      if (edited !== null) return edited.grid > 0 ? edited : mark;
      const over = own.held;
      // The two agree where the transport's was on as the mix's was written, and then it stands.
      const holds =
        over !== null &&
        over.grid > 0 &&
        t >= over.at &&
        mark !== shared.held &&
        (mark.at > over.at || mark.grid !== over.grid);
      return holds ? over : mark;
    }
  }
  return own?.at(t);
}

/** The time `mix` samples at when its clock reads `t`: `t` rounded down onto its grid then. */
export function sampleOf<I, O>(mix: Mixer<I, O>, t: number): number {
  if (Number.isNaN(t)) return t;
  const mark = gridMarkOf(mix, t);
  return mark === undefined ? t : snap(t, mark);
}

/** The grid `mix` reads by at its clock's time, 0 for none. */
export function gridOf<I, O>(mix: Mixer<I, O>): number {
  return gridMarkOf(mix, mix.now)?.grid ?? 0;
}

/**
 * The mix time where sampling by a transport's grid line, `shared`, and a mix's `own` next moves as
 * the clock runs from `t`, forward for `way` 1 and back for -1: the edge of the cell it is in or, where that is nearer, where a setting was
 * made. Running back, `t` itself on such an edge, since any time before it samples another. `t` too
 * where it has no grid then, so every frame moves it.
 */
export function nextBoundary(
  shared: GridLine | null,
  own: GridLine | null,
  t: number,
  way: 1 | -1,
): number {
  const mark = gridMarkOn(shared, own, t);
  if (mark === undefined || mark.grid === 0) return t;
  const n = cellOf(t, mark);
  if (way > 0) {
    // A cell finer than the clock tells apart there ends at the next time it can read.
    const top = edgeOf(mark, n + 1);
    const edge = top > t ? top : above(t);
    for (
      let at = nextSettingAfter(shared, own, t);
      at < edge;
      at = nextSettingAfter(shared, own, at)
    )
      if (!sameCells(mark, gridMarkOn(shared, own, at))) return at;
    return edge;
  }
  // A time an ulp short of an edge samples from it, as if it were past it.
  const edge = Math.min(t, edgeOf(mark, n));
  let at = Math.max(settingAt(shared, t), settingAt(own, t));
  while (at > edge) {
    const before = -above(-at);
    if (!sameCells(mark, gridMarkOn(shared, own, before))) return at;
    at = Math.max(settingAt(shared, before), settingAt(own, before));
  }
  return edge;
}

/** Whether the two effective settings count the same cells. */
function sameCells(mark: GridMark, other: GridMark | undefined): boolean {
  if (other?.grid !== mark.grid) return false;
  if (other.origin === mark.origin) return true;
  const { grid } = mark;
  const a = mark.origin % grid;
  const b = other.origin % grid;
  if (a === b) return true;
  if ((a < 0) === (b < 0)) return false;
  const large = Math.max(Math.abs(a), Math.abs(b));
  return large >= grid / 2 && grid - large === Math.min(Math.abs(a), Math.abs(b));
}

/** The mix time `line`'s setting in force at `t` was made; -Infinity for no line. */
function settingAt(line: GridLine | null, t: number): number {
  const at = line?.at(t).at ?? Number.NEGATIVE_INFINITY;
  // Below its first retained mark, the line still reads that mark as its baseline.
  return at <= t ? at : Number.NEGATIVE_INFINITY;
}

/**
 * The boundaries of `mix`'s grids between `from` and `to`, one being on all the way, each a mix
 * time its sampling time steps at, ascending. Throws as soon as they and the two ends pass `most`,
 * before a window of too many fills memory.
 */
export function boundariesIn<I, O>(
  mix: Mixer<I, O>,
  from: number,
  to: number,
  most: number,
): number[] {
  const out: number[] = [];
  const { grids: shared } = mix.clock;
  const own = mix.grids;
  for (let b = nextBoundary(shared, own, from, 1); b < to; b = nextBoundary(shared, own, b, 1)) {
    out.push(b);
    if (out.length + 2 > most) throw overLimit(most);
  }
  return out;
}

/**
 * How much of the time from `from` to before `to` a grid `mix` reads by is on for, listing no
 * boundaries.
 */
export function griddedIn<I, O>(
  mix: Mixer<I, O>,
  from: number,
  to: number,
): 'none' | 'some' | 'all' {
  let on = false;
  let off = false;
  for (let t = from; t < to; t = nextSettingAfter(mix.clock.grids, mix.grids, t))
    if ((gridMarkOf(mix, t)?.grid ?? 0) > 0) on = true;
    else off = true;
  return on ? (off ? 'some' : 'all') : 'none';
}

/** The mix time of the first grid setting after `t` on either line; Infinity for none. */
function nextSettingAfter(shared: GridLine | null, own: GridLine | null, t: number): number {
  return Math.min(
    shared?.after(t) ?? Number.POSITIVE_INFINITY,
    own?.after(t) ?? Number.POSITIVE_INFINITY,
  );
}

/** The earliest sampling time of any member reading a shared clock. */
export function earliestSample<I, O>(mixes: readonly Mixer<I, O>[], now: number): number {
  let earliest = now;
  for (const mix of mixes) earliest = Math.min(earliest, sampleOf(mix, now));
  return earliest;
}

/** Earliest reading from the oldest seek landing through the current clock. Between grid
 * settings sampling is monotone, so only the start and later setting changes can lower it.
 */
export function earliestSampleSince<I, O>(
  mixes: readonly Mixer<I, O>[],
  from: number,
  now: number,
): number {
  let earliest = earliestSample(mixes, from);
  for (const mix of mixes)
    for (
      let at = nextSettingAfter(mix.clock.grids, mix.grids, from);
      at <= now;
      at = nextSettingAfter(mix.clock.grids, mix.grids, at)
    )
      earliest = Math.min(earliest, sampleOf(mix, at));
  return earliest;
}
