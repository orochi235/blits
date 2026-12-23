import type { Sample } from './protocol.js';

/** How much the plots keep: this much mix time, and never more frames than `cap`. */
export const WINDOW_MS = 10_000;
export const CAP = 1200;
/** How far past now the axis always runs, ms of mix time, and how far a mark ahead can stretch it. */
export const AHEAD_MS = 2_000;
export const AHEAD_CAP_MS = 30_000;

/**
 * The picked subject's samples, by mix time. A sample at the time of the last replaces it, as the
 * frames of a paused mix do; one behind it drops everything after it, as a seek back does.
 */
export class Samples {
  private list: Sample[] = [];

  constructor(
    private readonly windowMs = WINDOW_MS,
    private readonly cap = CAP,
  ) {}

  get length(): number {
    return this.list.length;
  }

  /** The samples kept, oldest first. */
  all(): Sample[] {
    return [...this.list];
  }

  reset(): void {
    this.list = [];
  }

  push(s: Sample): void {
    const list = this.list;
    const last = list[list.length - 1];
    if (last !== undefined && s.now <= last.now) {
      let i = list.length;
      while (i > 0 && (list[i - 1] as Sample).now >= s.now) i--;
      list.length = i;
    }
    list.push(s);
    let drop = 0;
    while (drop < list.length && (list[drop] as Sample).now < s.now - this.windowMs) drop++;
    const cap = Number.isNaN(this.cap) ? CAP : this.cap;
    drop = Math.max(drop, list.length - cap);
    if (drop > 0) list.splice(0, drop);
  }

  /**
   * The times, and each key's values in the same order: NaN where a sample lacks a number,
   * undefined where it lacks a color. `panelRead` holds the keys of the latest sample's values and
   * colors that the panel read, not the host.
   */
  series(): {
    times: number[];
    values: Map<string, number[]>;
    colors: Map<string, (readonly string[] | undefined)[]>;
    weights: Map<number, number[]>;
    read: boolean[];
    panelRead: ReadonlySet<string>;
  } {
    const times = this.list.map((s) => s.now);
    const values = new Map<string, number[]>();
    const colors = new Map<string, (readonly string[] | undefined)[]>();
    const weights = new Map<number, number[]>();
    this.list.forEach((s, i) => {
      for (const [k, v] of Object.entries(s.values)) {
        let col = values.get(k);
        if (col === undefined) {
          col = new Array(times.length).fill(Number.NaN);
          values.set(k, col);
        }
        col[i] = v;
      }
      for (const [k, v] of Object.entries(s.colors ?? {})) {
        let col = colors.get(k);
        if (col === undefined) {
          col = new Array(times.length).fill(undefined);
          colors.set(k, col);
        }
        col[i] = v;
      }
      for (const [k, v] of Object.entries(s.weights)) {
        const id = Number(k);
        let col = weights.get(id);
        if (col === undefined) {
          col = new Array(times.length).fill(Number.NaN);
          weights.set(id, col);
        }
        col[i] = v;
      }
    });
    const last = this.list[this.list.length - 1];
    const panelRead = new Set(
      last?.read
        ? (last.readKeys ?? [...Object.keys(last.values), ...Object.keys(last.colors ?? {})])
        : [],
    );
    return { times, values, colors, weights, read: this.list.map((s) => s.read), panelRead };
  }
}
