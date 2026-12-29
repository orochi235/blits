import { type Handle, keys, kit, type Mix, mix, mul, sum } from '@msb235/blits';
import { rng } from '@stress/rng';
import { createHistory as tape } from '@weasel-js/history';

export interface Pose {
  x: number;
  opacity: number;
}
export interface Elem {
  i: number;
}

export const FRAME_MS = 1000 / 60;
export const SLIDES = 40;
export const SLIDE_MS = 4000;
export const HISTORY_MS = 600_000;
/** The furthest an entrance carries a card, in the pose's own units. */
export const MAX_X = 240;
const MIN_BUILDS = 2;
const MAX_BUILDS = 6;

const BUILD = kit<Pose>({ x: sum(), opacity: mul() });

export interface Build {
  slide: number;
  build: number;
  /** Its element's index, which is also its place in `deck.handles`. */
  i: number;
  ms: number;
  /** Scheduled mix time its start mark should match. */
  start: number;
}

/** The mix time a build's voice ends at, with the rest of its slide's. */
export function slideEnd(b: Build): number {
  return (b.slide + 1) * SLIDE_MS;
}

/** The mix time a build's entrance has played out at. */
export function buildEnd(b: Build): number {
  return b.start + b.ms;
}

/** Whether the build is playing its entrance at this mix time. */
export function inEntrance(b: Build, now: number): boolean {
  return b.start <= now && now < buildEnd(b);
}

export interface Deck {
  m: Mix<Elem, Pose>;
  builds: Build[];
  elems: Elem[];
  handles: Handle<Elem>[];
  markIssue?: { kind: 'fail'; what: string };
  x: Float64Array;
  opacity: Float64Array;
}

/** Plays its entrance in `ms`, then holds the finished pose until `rest` ms in, where the voice ends. */
function patch(seed: number, i: number, ms: number, rest: number) {
  const r = rng(seed * 7919 + i);
  const x1 = 40 + r.next() * (MAX_X - 40);
  const built = ms / rest;
  return keys<Elem, Pose>(
    rest,
    [
      { at: 0, delta: { x: 0, opacity: 0 } },
      { at: built, delta: { x: x1, opacity: 1 }, ease: 'ease-in-out' },
      { at: 1, delta: { x: x1, opacity: 1 } },
    ],
    {},
  );
}

export function build(seed: number, size: number, lanes: boolean | undefined): Deck {
  const slides = Math.max(2, Math.round(size * SLIDES));
  const m = mix<Elem, Pose>(BUILD, {
    name: 'deck',
    lanes,
    // The order to wrap can come after the last slide has already ended.
    history: { ms: Math.max(HISTORY_MS, (slides + 1) * SLIDE_MS), tape },
  });
  try {
    return fill(m, seed, slides);
  } catch (e) {
    m.close();
    throw e;
  }
}

/**
 * Slides are owners laid end to end on the mix clock. A slide's builds each start where the one
 * before has built, by anchor rather than a span's queue, and hold their finished pose until the
 * slide's length is up, where they all end together and their `done` resolves.
 */
function fill(m: Mix<Elem, Pose>, seed: number, slides: number): Deck {
  const builds: Build[] = [];
  const elems: Elem[] = [];
  const handles: Handle<Elem>[] = [];
  for (let s = 0; s < slides; s++) {
    const r = rng(seed * 104729 + s);
    const count = MIN_BUILDS + r.int(MAX_BUILDS - MIN_BUILDS + 1);
    const slide = m.owns({ name: `slide${s}`, start: s * SLIDE_MS });
    let at = s * SLIDE_MS;
    for (let k = 0; k < count; k++) {
      const i = elems.length;
      const offset = at - s * SLIDE_MS;
      const ms = 300 + r.int(300);
      const elem: Elem = { i };
      elems.push(elem);
      builds.push({ slide: s, build: k, i, ms, start: at });
      handles.push(
        m.cue({
          owner: slide,
          patch: patch(seed, i, ms, SLIDE_MS - offset),
          subjects: [elem],
          loop: false,
          marks: { built: ms },
          name: `s${s}b${k}`,
          ...(k === 0
            ? { start: 0 }
            : { anchor: { start: { of: `s${s}b${k - 1}`, mark: 'built' } } }),
        }),
      );
      at += ms;
    }
  }
  m.sync(0);
  const markIssue = checkStartMarks(m, builds, handles);
  return {
    m,
    builds,
    elems,
    handles,
    ...(markIssue ? { markIssue } : {}),
    x: new Float64Array(elems.length),
    opacity: new Float64Array(elems.length),
  };
}

/** Every build must be listed with exactly one `start` mark on the whole clock, at its scheduled time. */
function checkStartMarks(
  m: Mix<Elem, Pose>,
  builds: Build[],
  handles: Handle<Elem>[],
): Deck['markIssue'] {
  const byName = new Map<string, ReturnType<typeof m.marks>>();
  for (const k of m.marks(-Infinity, Infinity)) {
    if (k.mark !== 'start' || !k.name) continue;
    const marks = byName.get(k.name);
    if (marks) marks.push(k);
    else byName.set(k.name, [k]);
  }
  for (const b of builds) {
    const marks = byName.get(`s${b.slide}b${b.build}`) ?? [];
    const mark = marks[0];
    const at = `slide ${b.slide} build ${b.build}`;
    const voice = handles[b.i]?.id;
    if (marks.length === 1 && mark?.timestamp === b.start) {
      if (mark.voice === voice) continue;
      return {
        kind: 'fail',
        what: `start mark for ${at} belongs to voice ${mark.voice}, expected ${voice}`,
      };
    }
    const times = marks.map((k) => k.timestamp);
    const what =
      times.length === 0
        ? `missing start mark for ${at}, expected at ${b.start}`
        : times.length === 1
          ? `start mark for ${at} is at ${times[0]}, expected ${b.start}`
          : `${times.length} start marks for ${at}, at ${times.join(', ')}, expected one at ${b.start}`;
    return { kind: 'fail', what };
  }
  return undefined;
}

/** Writes every element's pose into `out`: all `x`, then all `opacity`. */
export function readInto(d: Deck, out: Float64Array): void {
  d.m.pull(d.elems, { x: d.x, opacity: d.opacity });
  out.set(d.x, 0);
  out.set(d.opacity, d.elems.length);
}

/** Names the build and channel a position in `readInto`'s output belongs to. */
export function where(d: Deck, k: number): string {
  const n = d.elems.length;
  const b = d.builds[k % n] as Build;
  return `slide ${b.slide} build ${b.build} ${k < n ? 'x' : 'opacity'}`;
}
