import { watched } from '@msb235/blits';
import { rng } from '@stress/rng';
import { type Build, buildEnd, type Deck, inEntrance } from './build';

const RECENT = 5;
const MAX_ERRORS = 40;
const MIN_GAP = 60;
const GAP_SPREAD = 60;
/** A second press while the first build is still playing, in frames after the first. */
const MID_MIN = 3;
const MID_SPREAD = 12;

export interface Target {
  build: Build;
  recent: string[];
}

/**
 * A presenter stepping through the deck. NEXT (70%), BACK (15%), a jump to a seeded slide (5%), and
 * NEXT pressed again mid-build (10%); each is a `seek` to the target build's start mark. A press
 * that another cuts short is superseded and never settles. A press whose seek throws or lands
 * elsewhere is an error, and counts as no action. While a debugger holds the mix the script stands
 * still, since each seek would wait and they would all land together once it is freed.
 */
export function presenter(seed: number, d: Deck) {
  const r = rng(seed ^ 0x9e3779b9);
  const last = d.builds.length - 1;
  const slides = (d.builds[last] as Build).slide + 1;
  const entry = watched()
    .entries()
    .find((e) => Object.is(e.mix, d.m));
  const recent: string[] = [];
  const errors = new Map<string, string>();
  let at = 0;
  let next = 20 + r.int(MIN_GAP);
  let second = -1;
  /** Playback starts on the first build, so it is the target until a press; it is not a press itself. */
  const opening: Target = { build: d.builds[0] as Build, recent: [] };
  let pending: Target | undefined = opening;
  let latest: Target | undefined = opening;
  let seeks = 0;
  let backs = 0;
  let jumps = 0;
  let mids = 0;
  let superseded = 0;

  const log = (f: number, what: string) => {
    recent.push(`f${f} ${what}`);
    if (recent.length > RECENT) recent.shift();
  };

  /** Seeks to a build's start, and returns whether the mix landed there. */
  function go(f: number, to: number, what: string): boolean {
    const b = d.builds[to] as Build;
    log(
      f,
      `${what} → slide ${b.slide} build ${b.build} (mix ${d.m.now.toFixed(1)} → ${b.start.toFixed(1)})`,
    );
    const miss = (key: string, how: string) => {
      if (errors.size >= MAX_ERRORS || errors.has(`${to}: ${key}`)) return;
      errors.set(
        `${to}: ${key}`,
        `${what} to slide ${b.slide} build ${b.build} ${how}; recent: ${recent.join('; ')}`,
      );
    };
    const from = d.m.now;
    const forget = () => {
      if (pending && pending !== opening) superseded++;
      pending = undefined;
      latest = undefined;
    };
    try {
      d.m.seek(b.start);
    } catch (e) {
      if (d.m.now !== from) forget();
      miss(String(e), `threw ${String(e)}`);
      return false;
    }
    if (d.m.now !== b.start) {
      miss('landed', `landed at mix ${d.m.now}, not ${b.start}`);
      forget();
      return false;
    }
    seeks++;
    if (pending && pending !== opening) superseded++;
    at = to;
    pending = { build: b, recent: recent.slice() };
    latest = pending;
    return true;
  }

  const press = (f: number) => go(f, at >= last ? 0 : at + 1, at >= last ? 'wrap' : 'next');

  /** Makes frame `f`'s presses, before its sync. */
  function act(f: number): void {
    if (entry?.held) {
      next++;
      if (second >= 0) second++;
      return;
    }
    if (f === second) {
      if (latest && inEntrance(latest.build, d.m.now) && press(f)) mids++;
      second = -1;
    }
    if (f !== next) return;
    next = f + MIN_GAP + r.int(GAP_SPREAD);
    const roll = r.next();
    if (roll < 0.7) press(f);
    else if (roll < 0.85) {
      if (at > 0) {
        if (go(f, at - 1, 'back')) backs++;
      } else press(f);
    } else if (roll < 0.9) {
      const s = r.int(slides);
      const to = d.builds.findIndex((b) => b.slide === s);
      if (go(f, to, `jump to slide ${s}`)) jumps++;
    } else {
      const landed = press(f);
      // Drawn either way, so a miss leaves the rest of the script as it was.
      const after = f + MID_MIN + r.int(MID_SPREAD);
      if (landed) second = after;
    }
  }

  /** The target whose entrance has played out, handed over once. */
  function settled(): Target | undefined {
    if (!pending || d.m.now < buildEnd(pending.build)) return undefined;
    const t = pending;
    pending = undefined;
    return t;
  }

  return {
    act,
    settled,
    /** The build last sought to, or the opening one, settled or not; unset after a seek that missed. */
    latest: () => latest,
    recent: () => recent.slice(),
    errors: () => [...errors.values()],
    stats: () => ({ seeks, backs, jumps, mids, superseded, slide: (d.builds[at] as Build).slide }),
  };
}
