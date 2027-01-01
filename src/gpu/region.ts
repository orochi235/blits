/** One voice's packed values for this frame, and what owns the region they sit in. */
export interface Entry {
  readonly owner: object;
  readonly values: Float32Array;
}

/** Where each voice's values sit this frame, and the byte ranges written since the last. */
export interface Placement {
  /** Each entry's offset in f32s, in entry order. */
  readonly offsets: readonly number[];
  /** `[start, end)` in bytes, sorted, ranges that touch merged. */
  readonly changed: readonly (readonly [number, number])[];
}

interface Held {
  readonly values: Float32Array;
  readonly offset: number;
}

/**
 * The frame's voices' packed values in one array, each in a region that keeps its offset while its
 * values are unchanged, so the GPU's copy needs writing only where a voice came or changed.
 */
export class Regions {
  private held = new Map<object, Held>();
  private store = new Float32Array(16);
  private end = 0;

  /** The values, as far as `length`. */
  get data(): Float32Array {
    return this.store;
  }

  /** How many f32s of `data` are in use. */
  get length(): number {
    return this.end;
  }

  clear(): void {
    this.held.clear();
    if (this.store.length > 16) this.store = new Float32Array(16);
    this.end = 0;
  }

  /** Places this frame's entries; past `cap` f32s, all of them afresh, holes dropped. */
  frame(entries: readonly Entry[], cap = Number.POSITIVE_INFINITY): Placement {
    const live = entries.reduce((n, e) => n + e.values.length, 0);
    // Holes left by departed or resized voices are dropped once they outweigh the live values.
    if (this.end > 2 * live + 64) return this.compact(entries, live);
    const next = new Map<object, Held>();
    const offsets: number[] = [];
    const changed: [number, number, Float32Array][] = [];
    let end = this.end;
    for (const e of entries) {
      const had = this.held.get(e.owner);
      let offset: number;
      if (had === undefined || had.values !== e.values) {
        if (had !== undefined && had.values.length >= e.values.length) offset = had.offset;
        else {
          offset = end;
          end += e.values.length;
          if (end > cap) return this.compact(entries, live);
        }
        changed.push([offset, offset + e.values.length, e.values]);
        next.set(e.owner, { values: e.values, offset });
        offsets.push(offset);
        continue;
      }
      next.set(e.owner, had);
      offsets.push(had.offset);
    }
    if (end > cap) return this.compact(entries, live);
    if (end > this.store.length) {
      const bigger = new Float32Array(capacity(end));
      bigger.set(this.store);
      this.store = bigger;
    }
    for (const [offset, , values] of changed) this.store.set(values, offset);
    this.held = next;
    this.end = end;
    return { offsets, changed: merged(changed) };
  }

  /** Lays every entry end to end afresh, all of it changed. */
  private compact(entries: readonly Entry[], live: number): Placement {
    if (this.store.length < live || this.store.length > 2 * live + 64)
      this.store = new Float32Array(capacity(live));
    this.held = new Map();
    let end = 0;
    const offsets = entries.map((e) => {
      const offset = end;
      end += e.values.length;
      this.store.set(e.values, offset);
      this.held.set(e.owner, { values: e.values, offset });
      return offset;
    });
    this.end = end;
    return { offsets, changed: merged([[0, end]]) };
  }
}

function capacity(length: number): number {
  return 2 ** Math.ceil(Math.log2(Math.max(16, length)));
}

/**
 * Adds `[from, to)` to `out`, sorted ranges whose last starts at or before `from`: joined to the
 * last where they touch or overlap.
 */
export function join(out: [number, number][], from: number, to: number): void {
  const last = out[out.length - 1];
  if (last !== undefined && last[1] >= from) last[1] = Math.max(last[1], to);
  else out.push([from, to]);
}

/** Ranges in f32s as sorted byte ranges, the empty ones dropped and touching ones joined. */
function merged(ranges: (readonly [number, number, ...unknown[]])[]): [number, number][] {
  const out: [number, number][] = [];
  for (const [a, b] of ranges.filter(([a, b]) => b > a).sort((x, y) => x[0] - y[0]))
    join(out, a * 4, b * 4);
  return out;
}
