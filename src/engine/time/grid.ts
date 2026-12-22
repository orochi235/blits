import type { Mixer } from '../mix/mixer.js';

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
  /**
   * A setting the host made while recorded calls lay ahead, after a seek back: untaped, it stands
   * over the recorded ones from its time on, as a drive's rate does, until a seek drops it or the
   * tape runs out of calls and it is made for real.
   */
  private over: GridMark | null;

  constructor(grid: number, marks?: GridMark[], over: GridMark | null = null) {
    this.marks = marks ?? [
      { seq: Number.NEGATIVE_INFINITY, at: Number.NEGATIVE_INFINITY, grid, origin: 0 },
    ];
    this.over = over;
  }

  /** The setting in force now: the host's over the tape's, else the latest one made. */
  get current(): GridMark {
    return this.over ?? (this.marks[this.marks.length - 1] as GridMark);
  }

  /** Whether any setting it still holds is on. */
  get on(): boolean {
    return (this.over?.grid ?? 0) > 0 || this.marks.some((m) => m.grid > 0);
  }

  /** The setting the host made over the tape's, if any. */
  get held(): GridMark | null {
    return this.over;
  }

  /** Sets `grid` from mix time `at` over the tape's settings, without one of its own. */
  hold(grid: number, at: number, seq: number, origin: number, debuggerWrite: boolean): void {
    revision++;
    this.over = { seq, at, grid, origin, debuggerWrite };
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
    const over = this.over;
    if (over !== null && (Number.isNaN(t) || t >= over.at)) return over;
    const marks = this.marks;
    let i = marks.length - 1;
    if (Number.isNaN(t)) return marks[i] as GridMark;
    while (i > 0 && (marks[i] as GridMark).at > t) i--;
    return marks[i] as GridMark;
  }

  /** Sets `grid` from mix time `at` in frame `seq`, counting its cells from `origin`. */
  set(
    grid: number,
    at: number,
    seq: number,
    origin = Number.isNaN(at) ? 0 : at,
    debuggerWrite = false,
  ): void {
    revision++;
    const mark = {
      seq,
      at: Number.isNaN(at) ? Number.NEGATIVE_INFINITY : at,
      grid,
      origin,
      debuggerWrite,
    };
    const last = this.current;
    // A second write in the same frame at the same time replaces the first.
    if (this.marks.length > 1 && last.seq === seq && last.at === mark.at)
      this.marks[this.marks.length - 1] = mark;
    else if (!Number.isFinite(mark.at)) this.marks = [mark];
    else this.marks.push(mark);
  }

  /** Lets go of the settings made after frame `seq`, which a seek back to it takes back. */
  cut(seq: number): void {
    let n = this.marks.length;
    while (n > 1 && (this.marks[n - 1] as GridMark).seq > seq) n--;
    if (n === this.marks.length) return;
    revision++;
    this.marks.length = n;
  }

  /** Lets go of the settings no read at or after mix time `reach` needs. */
  shed(reach: number): void {
    let drop = 0;
    while (drop + 1 < this.marks.length && (this.marks[drop + 1] as GridMark).at <= reach) drop++;
    if (drop > 0) this.marks.splice(0, drop);
  }

  /** A copy that a projection reads by, which later settings on this one leave alone. */
  copy(): GridLine {
    return new GridLine(0, [...this.marks], this.over);
  }

  /** Every setting in force somewhere, oldest first: the host's ends the tape's at its time. */
  all(): readonly GridMark[] {
    const over = this.over;
    if (over === null) return this.marks;
    return [...this.marks.filter((m) => m.at < over.at), over];
  }
}

/** `t` rounded down onto `mark`'s grid; `t` itself where the grid is off. */
export function snap(t: number, mark: GridMark): number {
  const grid = mark.grid;
  if (grid === 0) return t;
  // A boundary the host lands on by a computed time can fall an ulp short of it.
  const n = Math.floor((t - mark.origin) / grid + 1e-9);
  return mark.origin + n * grid;
}

/**
 * The grid setting `mix` reads by at mix time `t`: its transport's where that one is on then,
 * else its own; undefined where neither has ever had one.
 */
export function gridMarkOf<I, O>(mix: Mixer<I, O>, t: number): GridMark | undefined {
  const shared = mix.clock.grids;
  if (shared !== null) {
    const mark = shared.at(t);
    if (mark.grid > 0 || mix.grids === null) return mark;
  }
  return mix.grids?.at(t);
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
 * The mix time after `t` where `mix`'s sampling time next moves: the next boundary on its grid,
 * or `t` itself where it has no grid then, so every frame moves it.
 */
export function nextBoundary<I, O>(mix: Mixer<I, O>, t: number): number {
  const mark = gridMarkOf(mix, t);
  if (mark === undefined || mark.grid === 0) return t;
  return snap(t, mark) + mark.grid;
}

/**
 * The boundaries of `mix`'s grids from `from` to `to`, each a mix time its sampling time steps
 * at, ascending; null where no grid is on anywhere in the window.
 */
export function boundariesIn<I, O>(
  mix: Mixer<I, O>,
  from: number,
  to: number,
  most: number,
): number[] | null {
  let on = false;
  const out: number[] = [];
  let t = from;
  while (t < to) {
    const mark = gridMarkOf(mix, t);
    if (mark === undefined || mark.grid === 0) {
      // Off here: on again only where a later setting starts, which the next lookup finds.
      const next = nextSettingAfter(mix, t);
      if (!(next < to)) break;
      out.push(next);
      t = next;
      continue;
    }
    on = true;
    let b = snap(t, mark) + mark.grid;
    const next = nextSettingAfter(mix, t);
    if (next < b) b = next;
    if (!(b < to)) break;
    out.push(b);
    if (out.length > most)
      throw new RangeError(`blits: a trace reads at most ${most} points; this grid gives more`);
    t = b;
  }
  return on ? out : null;
}

/** The mix time of the first grid setting after `t` on either of `mix`'s lines; Infinity for none. */
function nextSettingAfter<I, O>(mix: Mixer<I, O>, t: number): number {
  let next = Number.POSITIVE_INFINITY;
  for (const line of [mix.clock.grids, mix.grids])
    if (line !== null)
      for (const m of line.all())
        if (m.at > t && m.at < next) {
          next = m.at;
          break;
        }
  return next;
}
