import { ownTimeFor } from '../../values/motion/easing/remap.js';
import type { Voice } from '../voice/voice.js';
import { elapsedWith } from './clock.js';
import { LIMIT, MOST } from './limits.js';
import { localOrigin, type Past } from './origin.js';

/** A stretch of elapsed time, its ends included. */
type Zone = [from: number, to: number];

/** The most a past clock read before it was left. */
function peakOf(p: Past): number {
  const r = p.ramp;
  const end = Math.max(p.anchorElapsed, elapsedWith(p, p.until));
  if (r === null || !(r.from > 0 && r.to < 0)) return end;
  const turn = p.anchorNow + (r.over * r.from) / (r.from - r.to);
  return turn <= p.until ? Math.max(end, elapsedWith(p, turn)) : end;
}

/** The least it read. */
function lowOf(p: Past): number {
  const r = p.ramp;
  const end = Math.min(p.anchorElapsed, elapsedWith(p, p.until));
  if (r === null || !(r.from < 0 && r.to > 0)) return end;
  const turn = p.anchorNow + (r.over * r.from) / (r.from - r.to);
  return turn <= p.until ? Math.min(end, elapsedWith(p, turn)) : end;
}

/**
 * How far clocks that answer for every elapsed time up to `most` do so with `p` after them. One
 * ramping from backward to forward never read what lies below where it turned.
 */
function reachedBy(p: Past, most: number): number {
  const r = p.ramp;
  if (r !== null && r.from < 0 && r.to > 0) {
    const turn = p.anchorNow + (r.over * r.from) / (r.from - r.to);
    if (elapsedWith(p, Math.min(turn, p.until)) > most) return most;
  }
  return Math.max(most, peakOf(p));
}

/**
 * The elapsed times the clocks so far answer for: up to `most` for a record that counts from the
 * voice's first reading, and up to `since` for a stateful one, since the last rebuild and seek back.
 */
class Reach {
  most = Number.NEGATIVE_INFINITY;
  since = Number.NEGATIVE_INFINITY;

  readonly rebuilds: number;

  constructor(rebuilds: number) {
    this.rebuilds = rebuilds;
  }

  /** How far in `p` answers for a stateful record. */
  current(p: Past): number {
    return p.rebuilds === this.rebuilds ? Math.min(peakOf(p), p.cut ?? Infinity) : -Infinity;
  }

  /** Counts `p` in, and whether it answers for a time none before it did. */
  add(p: Past): boolean {
    const current = this.current(p);
    const further = peakOf(p) > this.most || current > this.since;
    this.most = reachedBy(p, this.most);
    if (current > this.since) this.since = Math.min(current, reachedBy(p, this.since));
    return further;
  }
}

/**
 * What a voice keeps of the first `count` of its past clocks as it lets go of them, with what it
 * kept of those before: the ones an origin can lie on. A clock answers for any elapsed time up to
 * the most it read, entered past it or not, so only one that read more than those before it is kept.
 * Past `MOST`, neighbors are joined, so a voice whose rate is written every frame keeps no more the
 * longer it plays: docs/decisions.md says what that gives up.
 */
export function trimmed<I, O>(voice: Voice<I, O>, past: readonly Past[], count: number): Past[] {
  // A record is rebuilt at a seek, so only the latest rebuild among these can still be asked for.
  const rebuilds = (past[count] as Past).rebuilds;
  const all = [...(voice.originPrefix ?? [])];
  const first = all.length;
  for (let i = 0; i < count; i++) {
    const p = past[i] as Past;
    all.push(p.n === undefined ? { ...p, n: i } : p);
  }
  let low = Infinity;
  for (let i = count; i < past.length; i++) low = Math.min(low, lowOf(past[i] as Past));
  const ends: Ends = { zone: endsOf(voice), low, rebuilds };
  const ending = endings(all, ends);
  const kept: Past[] = [];
  const reach = new Reach(rebuilds);
  for (let j = 0; j < all.length; j++) {
    const p = all[j] as Past;
    if (reach.add(p) || ending[j]) kept.push(p);
    const i = j - first;
    if (i < 0) continue;
    if (p.leftAt !== undefined)
      for (let k = 0; k < kept.length; k++) {
        const q = kept[k] as Past;
        if (q.rebuilds === rebuilds && q.leftAt === undefined) kept[k] = { ...q, leftAt: p.leftAt };
      }
    const to = p.landed ?? (p.sought ? (past[i + 1] as Past).anchorElapsed : Infinity);
    if (p.rebuilds !== rebuilds || !(to < reach.since)) continue;
    for (let k = 0; k < kept.length; k++) {
      const q = kept[k] as Past;
      if (q.rebuilds === rebuilds && (q.cut ?? peakOf(q)) > to) kept[k] = { ...q, cut: to };
    }
    reach.since = to;
  }
  if (kept.length <= MOST) return kept;
  const fine = joined(kept, MOST, zonesOf(voice, kept[0] as Past), ends);
  return fine.length <= LIMIT ? fine : joined(fine, LIMIT, [], { ...ends, zone: null });
}

/** What `endings` looks for: in `zone`, below the least read since, on the clocks of one rebuild. */
interface Ends {
  zone: Zone | null;
  low: number;
  rebuilds: number;
}

/** The elapsed times a voice freezes its subjects after, where it does. */
function endsOf<I, O>(voice: Voice<I, O>): Zone | null {
  const { span, soonest, latest } = voice;
  if (!voice.freezesAfter || !Number.isFinite(span)) return null;
  return [span + Math.min(0, soonest), span + latest];
}

/** Which clocks are the last to have been short of a time in the zone, so where it was last reached. */
function endings(all: readonly Past[], { zone, low, rebuilds }: Ends): boolean[] {
  const out: boolean[] = new Array(all.length).fill(false);
  if (zone === null) return out;
  let least = low;
  for (let i = all.length - 1; i >= 0 && least > zone[0]; i--) {
    const p = all[i] as Past;
    if (p.rebuilds !== rebuilds) break;
    const from = lowOf(p);
    if (from >= least) continue;
    out[i] = from <= zone[1];
    least = from;
  }
  return out;
}

/**
 * `clocks` with neighbors joined, the shortest pairs first, until no more than `most` are left: a
 * joined pair runs straight from where the first began to where the second ended, so an origin on it
 * is off by less than the pair lasted. One answering for a time in `zones` is left as it is.
 */
function joined(clocks: Past[], most: number, zones: readonly Zone[], ends: Ends): Past[] {
  const { rebuilds } = ends;
  let all = clocks;
  while (all.length > most) {
    const fixed = dated(all, zones, rebuilds);
    const ending = endings(all, ends);
    const lasts: number[] = [];
    for (let i = 0; i + 1 < all.length; i++) {
      const p = all[i] as Past;
      const q = all[i + 1] as Past;
      const turns = q.rebuilds === rebuilds && p.rebuilds !== rebuilds;
      lasts.push(
        turns || fixed[i] || fixed[i + 1] || ending[i] || ending[i + 1]
          ? Infinity
          : q.until - p.anchorNow,
      );
    }
    let over = all.length - most;
    const longest = [...lasts].sort((a, b) => a - b)[Math.min(over, lasts.length) - 1] as number;
    const out: Past[] = [];
    for (let i = 0; i < all.length; i++) {
      const p = all[i] as Past;
      const last = lasts[i] ?? Infinity;
      if (over > 0 && last < Infinity && last <= longest) {
        out.push(join(p, all[++i] as Past));
        over--;
      } else out.push(p);
    }
    if (out.length === all.length) break;
    all = out;
  }
  return all;
}

/** Which clocks answer for a time in `zones`: as the first of all, or the first since a seek back. */
function dated(all: readonly Past[], zones: readonly Zone[], rebuilds: number): boolean[] {
  const reach = new Reach(rebuilds);
  return all.map((p) => {
    const { most, since } = reach;
    reach.add(p);
    return within(zones, most, peakOf(p)) || within(zones, since, reach.current(p));
  });
}

function join(p: Past, q: Past): Past {
  const over = q.until - p.anchorNow;
  const peak = Math.max(peakOf(p), peakOf(q));
  const out: Past = { ...q, n: p.n as number };
  if (over > 0 && peak > p.anchorElapsed) {
    out.anchorNow = p.anchorNow;
    out.anchorElapsed = p.anchorElapsed;
    out.rate = (peak - p.anchorElapsed) / over;
    out.ramp = null;
  }
  if (p.leftAt !== undefined) out.leftAt = p.leftAt;
  if (p.cut !== undefined) out.cut = Math.min(p.cut, q.cut ?? Infinity);
  return out;
}

/** Whether any of `zones`, in order and apart, meets the times after `from` up to `to`. */
function within(zones: readonly Zone[], from: number, to: number): boolean {
  if (!(to > from)) return false;
  let lo = 0;
  let hi = zones.length;
  while (lo < hi) {
    const mid = (lo + hi) >> 1;
    if ((zones[mid] as Zone)[1] <= from) lo = mid + 1;
    else hi = mid;
  }
  return lo < zones.length && (zones[lo] as Zone)[0] <= to;
}

/**
 * The elapsed times a voice's records and marks are dated at, which a later read must date the same:
 * its subjects' delays, where they freeze, its marks, and its children's own. In order and apart.
 */
function zonesOf<I, O>(voice: Voice<I, O>, first: Past): Zone[] {
  const all = zonesIn(voice, first.anchorElapsed).sort((a, b) => a[0] - b[0]);
  const out: Zone[] = [];
  for (const z of all) {
    const last = out[out.length - 1];
    if (last !== undefined && z[0] <= last[1]) last[1] = Math.max(last[1], z[1]);
    else out.push(z);
  }
  return out;
}

function zonesIn<I, O>(voice: Voice<I, O>, entered: number): Zone[] {
  const { soonest, latest, duration, arc } = voice;
  const zones: Zone[] = [[Math.min(0, soonest), latest]];
  const ends = endsOf(voice);
  if (ends !== null) zones.push(ends);
  const marks = voice.spec.marks;
  if (marks !== undefined) {
    // The first pass to hold a mark may be a later one, where the voice was cued with a seek.
    const passes =
      duration > 0 && duration < Infinity ? Math.ceil(Math.max(0, entered) / duration) : 0;
    for (const at of Object.values(marks) as number[])
      for (let pass = Math.max(0, passes - 1); pass <= passes; pass++)
        zones.push([pass * duration + at || at, pass * duration + at || at]);
  }
  if (arc !== null)
    for (const at of [arc.enter, arc.enter + voice.hold, arc.enter + voice.hold + arc.exit])
      if (Number.isFinite(at)) zones.push([at, at]);
  for (const child of voice.holding?.children ?? []) {
    const oldest = child.originPrefix?.[0] ?? child.clocks?.[0] ?? child;
    for (const [from, to] of zonesIn(child, oldest.anchorElapsed)) {
      const a = localOrigin(child, from, true);
      if (a === Infinity) continue;
      const b = localOrigin(child, to, true);
      // A child standing still short of it dates nothing more until its clock moves.
      const until = b === Infinity ? child.anchorNow : b;
      zones.push([
        ownTimeFor(voice, Math.min(a, child.start)),
        ownTimeFor(voice, Math.max(a, until, child.start)),
      ]);
    }
  }
  return zones;
}
