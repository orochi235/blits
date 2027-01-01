import type { Mark, MarkName } from '../../types.js';
import type { Mixer } from '../mix/mixer.js';
import { passEdgeAt } from '../mix/turn-exit.js';
import type { Cued, Target } from '../time/anchor.js';
import { elapsedWith, fadeMsFor, passesOf, rateWith, spanOf } from '../time/clock.js';
import { type CueLayer, cueLayer, cueLayerMarks, cueLayersOf } from '../time/cue-layer.js';
import {
  crossing,
  forwardMark,
  nextBackward,
  nextForward,
  openedAt,
  originOf,
  past,
} from '../time/map.js';

import { clockAt, elapsedAt, ownerReadingAt } from '../time/origin.js';
import { turnedBack } from '../time/owner.js';
import { endLengthOf, startOf } from '../time/place.js';
import { climbedBy } from '../time/stalls.js';
import { markedStart } from '../time/started.js';
import { inPass, type Listed } from '../time/transport/book-items.js';
import type { Transport } from '../time/transport/transport.js';
import { type Departed, departedMark } from '../voice/gone/departed.js';
import { none, type Voice } from '../voice/voice.js';
import { arcLeavesBeforeFade, arcMark, leavesAt, partEnd, partStop } from './arcs.js';
import { courseOf, readStage } from './course.js';

/** A voice's marks, in the order `marks` lists those at one time. */
export const voiceMarks = ['start', 'in', 'coast', 'out', 'end'] as const satisfies readonly Mark[];

/** The custom marks a voice defines, including those inherited by a layered cue’s boundary. */
export function customMarksOf<I, O>(voice: Voice<I, O>): readonly string[] {
  return customMarkNames(voice.spec);
}

export function customMarkNames<I, O>(spec: Cued<I, O>): readonly string[] {
  return (
    (spec as CueLayer)[cueLayerMarks] ?? (spec.marks === undefined ? none : Object.keys(spec.marks))
  );
}

export function ownMark(
  marks: Readonly<Partial<Record<MarkName, number>>> | undefined,
  mark: MarkName,
): number | undefined {
  return marks !== undefined && Object.hasOwn(marks, mark) ? marks[mark] : undefined;
}

/** Refuses marks placed inside a voice under one of its own five names, or that it could never reach. */
export function checkMarks(marks: Readonly<Record<string, number>>, duration: number): void {
  for (const name of Object.keys(marks)) {
    if ((voiceMarks as readonly string[]).includes(name))
      throw new Error(
        `blits: ${name} is one of a voice's own marks; a mark placed inside it needs another name`,
      );
    const at = marks[name] as number;
    if (!inPass(at, duration))
      throw new RangeError(
        duration > 0
          ? `blits: mark ${name} is voice ms into a pass, 0 up to ${duration}, not ${at}`
          : `blits: mark ${name} is voice ms, 0 or more, not ${at}`,
      );
  }
}

/** What answers for a mix clock: a transport, or a mix on one. */
type Clocked = Pick<Transport, 'pace' | 'offset'>;

/** The host timestamp the mix clock reads mix time `t` at; Infinity where it never will. */
export function hostOf(clock: Transport, t: number): number {
  return clock.hostTimestamp(clock.pace === null ? t : clock.pace.timeOf(t));
}

/** What the mix clock reads at host time `u`, by the clock in force then. */
export function readingAt(clock: Clocked, u: number): number {
  return clock.pace === null ? u : clock.pace.reading(u);
}

/** A voice's mark at a host timestamp, as `marks` lists it. */
export function listedVoice<I, O>(
  mix: Mixer<I, O>,
  voice: Voice<I, O>,
  mark: MarkName,
  timestamp: number,
): Listed {
  return {
    timestamp,
    mark,
    voice: voice.id,
    score: voice.spec.score,
    name: voice.spec.name,
    tags: voice.spec.tags ?? none,
    track: voice.spec.track,
    mix: mix.name,
    order: voice.id,
  };
}

/** How one mark constrains another while both placements are still open. */
export interface PlacementRelation {
  readonly delta?: number;
  readonly bound?: 'upper' | 'lower';
  readonly strict?: boolean;
}

type MarkNeed =
  | (PlacementRelation & { from: 'same' | 'owner' | 'children' | 'earlier'; mark: MarkName })
  | (PlacementRelation & { from: 'anchor'; target: Target; path: string })
  | (PlacementRelation & { from: 'layer'; layers: readonly object[]; mark: MarkName });

interface PlacementVoice<I, O> {
  readonly voice: Voice<I, O> | null;
  readonly spec: Cued<I, O>;
  readonly owner: Voice<I, O> | null;
  readonly startFixed: boolean;
  readonly outFixed: boolean;
}

/**
 * The prerequisites and bounds of the marks read below. A prerequisite must answer before the
 * mark exists. A bound can move or cut a mark that already has a time.
 */
export function* markNeeds<I, O>(
  mix: Mixer<I, O>,
  { voice, spec, owner, startFixed, outFixed }: PlacementVoice<I, O>,
  mark: MarkName,
): Generator<MarkNeed> {
  if (voice?.state === 'done') return;
  const anchor = spec.anchor;
  const fadeIn = fadeMsFor(mix, voice?.fade.in ?? spec.fade?.in ?? 0);
  const fadeOut = fadeMsFor(mix, voice?.fade.out ?? spec.fade?.out ?? 0);
  const holds = voice != null && voice.holding !== null && voice.fitting === null;
  if (mark === 'start') {
    if (owner !== null && (voice === null || voice.state === 'pending'))
      yield { from: 'owner', mark: 'start' };
    const start = anchor?.start ?? anchor?.in;
    if (!startFixed && start !== undefined && typeof start !== 'number')
      yield {
        from: 'anchor',
        target: start,
        path: 'start',
        delta: owner !== null ? undefined : anchor?.start === undefined ? -fadeIn : 0,
      };
    if (owner?.fitting != null && (voice === null || voice.state === 'pending')) {
      if (spec.earliest !== undefined && typeof spec.earliest !== 'number')
        yield { from: 'anchor', target: spec.earliest, path: 'earliest' };
      if (owner.fitting.claim.order !== 'together') yield { from: 'earlier', mark: 'start' };
    }
    return;
  }
  if (mark === 'out') {
    if (outFixed) return;
    const length = endLengthOf(anchor);
    if (length !== undefined) {
      yield {
        from: 'same',
        mark: 'start',
        delta: owner === null ? Math.max(0, length - fadeOut) : undefined,
      };
      return;
    }
    if (anchor?.out !== undefined) {
      // An out can be published with no start. Once known, the start can clamp its time.
      yield { from: 'same', mark: 'start', bound: 'lower', delta: 0 };
      if (owner !== null && (voice === null || voice.state === 'pending'))
        yield { from: 'owner', mark: 'start' };
    } else yield { from: 'same', mark: 'start' };
    const out = anchor?.out ?? anchor?.end;
    if (out !== undefined && typeof out !== 'number')
      yield {
        from: 'anchor',
        target: out,
        path: 'out',
        delta: owner !== null ? undefined : anchor?.out === undefined ? -fadeOut : 0,
      };
    else if (out === undefined && holds) yield { from: 'children', mark: 'end' };
    return;
  }
  if (mark === 'end') {
    if (!outFixed)
      yield {
        from: 'same',
        mark: 'out',
        delta:
          anchor?.end === undefined
            ? holds && anchor?.out === undefined
              ? 0
              : fadeOut
            : undefined,
      };
    return;
  }
  if (mark === 'in') {
    yield {
      from: 'same',
      mark: 'start',
      delta: voice?.arc != null || voice?.stalls != null ? undefined : fadeIn,
    };
    // A zero fade can still be reached at the start when the out is clamped to it.
    yield { from: 'same', mark: 'out', bound: 'upper', delta: fadeIn > 0 ? 0 : undefined };
    return;
  }
  const rate = spec.rate ?? 1;
  const duration = voice?.duration ?? spec.patch.duration;
  const passes = voice?.passes ?? passesOf(spec.loop);
  const seek = spec.seek ?? 0;
  const plain =
    owner === null &&
    rate > 0 &&
    spec.stagger === undefined &&
    spec.remap === undefined &&
    (voice === null || (voice.stints === null && voice.ramp === null));
  if (mark === 'coast') {
    yield { from: 'same', mark: 'start' };
    if (holds) yield { from: 'children', mark: 'coast' };
    // With a positive fixed pass the start clamp alone cannot make its coast visible.
    const delayed = !holds && plain && (voice?.span ?? spanOf(duration, passes)) > seek;
    yield { from: 'same', mark: 'out', bound: 'upper', delta: delayed ? 0 : undefined };
    return;
  }
  if ((spec as CueLayer)[cueLayerMarks]?.includes(mark)) {
    const layers = cueLayersOf(anchor?.end);
    if (layers !== undefined) {
      yield { from: 'layer', layers, mark, delta: 0 };
      return;
    }
  }
  const inner = ownMark(spec.marks, mark);
  if (inner !== undefined) {
    const elapsed = plain ? passMark(duration, passes, false, seek, inner) : undefined;
    const offset = elapsed === undefined ? undefined : (elapsed - seek) / rate;
    yield { from: 'same', mark: 'start', delta: offset };
    yield {
      from: 'same',
      mark: 'end',
      bound: 'upper',
      strict: true,
      delta: offset !== undefined && offset >= fadeOut ? 0 : undefined,
    };
  }
}

/**
 * When a voice reaches a mark, mix time, or undefined while nothing has fixed it. With `uncut`, an owner's
 * leaving takes nothing it holds, as for how long an owner would play on; with a span there, its end and
 * those of the spans over it take nothing, as for a fit of that span, which decides them.
 */
export function markOf<I, O>(
  mix: Mixer<I, O>,
  voice: Voice<I, O>,
  mark: MarkName,
  uncut: Uncut<I, O> = false,
): number | undefined {
  // An enter its arc is to hold plays on through a fade set to begin in it.
  const { stopsAt } = voice;
  if (partStop(mix, voice) !== stopsAt) {
    voice.stopsAt = Number.POSITIVE_INFINITY;
    try {
      return markOf(mix, voice, mark, uncut);
    } finally {
      voice.stopsAt = stopsAt;
    }
  }
  // A mark is known only while every clock above it is fixed.
  let start = Number.isFinite(voice.start) ? markedStart(voice) : voice.start;
  const release = voice.part === 2 ? voice.owner?.released : null;
  if (release?.back && Number.isFinite(voice.start))
    start = forwardMark(voice.owner as Voice<I, O>, voice.start, release.at);
  if (!Number.isFinite(start)) {
    if (mark !== 'out' && mark !== 'end') return undefined;
    return unplacedMark(mix, voice, mark, uncut);
  }
  if (voice.part >= 0) {
    const opened = mark === 'start' ? start : Math.min(start, openedAt(voice));
    if (opened > partEnd(mix, voice)) return undefined;
  }
  if ((mark === 'start' || mark === 'in') && canceledStart(mix, voice, start, uncut))
    return undefined;
  if (mark === 'start') return start;
  if (voice.state === 'done' && mark === 'end')
    return Math.min(sinceOpened(voice, start, voice.doneAt), limitOf(mix, voice, uncut));
  if (
    voice.arc !== null &&
    (mark === 'in' || mark === 'coast' || mark === 'out' || mark === 'end')
  ) {
    const at = arcMark(mix, voice, start, mark as 'in' | 'coast' | 'out' | 'end') ?? Infinity;
    const taken = limitOf(mix, voice, uncut);
    if (mark === 'end') return finite(Math.min(at, taken));
    return at <= taken ? finite(at) : undefined;
  }
  // A cue's boundary reads its layers in mix time.
  const layers = cueLayersOf(voice.spec.anchor?.end);
  if (layers !== undefined) {
    if (mark !== 'end') return layerMark(mix, layers, mark);
    return finite(
      Math.min(layerMark(mix, layers, mark, uncut) ?? Infinity, limitOf(mix, voice, uncut)),
    );
  }
  if (mark === 'in') return inOf(mix, voice, start);
  if (mark === 'coast') return coastOf(mix, voice, start);
  if (mark !== 'out' && mark !== 'end') return insideOf(mix, voice, start, mark);
  const out = voice.out;
  let outAt: number | undefined;
  // An owner leaves with its last child, and a span where its fit ends, over no fade of its own.
  let leaves = false;
  // A fade set for after a voice runs out never begins if the voice leaves at that edge.
  const natural =
    voice.holding === null && out === null
      ? projectedExit(voice, start, mix.sampled, true)
      : undefined;
  const set =
    Number.isFinite(voice.outAt) &&
    !(natural === undefined ? outrunsFade(mix, voice) : natural < voice.outAt);
  if (out !== null) outAt = sinceOpened(voice, start, out.at);
  else if (set && (voice.state !== 'done' || voice.outAt <= voice.doneAt)) outAt = voice.outAt;
  else if (voice.holding !== null) {
    outAt = ownerEnd(mix, voice, start, uncut);
    leaves = true;
  } else {
    const t = natural ?? (freezesAtExit(voice) ? Infinity : voice.endsAt(mix.sampled));
    if (Number.isFinite(t)) outAt = Math.max(start, t);
  }
  const part = limitOf(mix, voice, uncut);
  const done = voice.state === 'done' ? sinceOpened(voice, start, voice.doneAt) : Infinity;
  if (mark === 'out') {
    return finite(Math.min(outAt ?? Infinity, done, part));
  }
  const limit = (t = Infinity) => finite(Math.min(t, part));
  if (out !== null)
    return limit(
      sinceOpened(voice, start, out.at + (out.rest ? (out.deadline ?? Infinity) : out.over)),
    );
  if (leaves) return limit(outAt);
  return limit(outAt === undefined ? undefined : outAt + fadeOutMs(mix, voice, set));
}

/**
 * When a voice that began at `start` left or faded, `at`: a seek of an owner past both dates that by the
 * clock it lands on, which can come before the voice opened.
 */
function sinceOpened<I, O>(voice: Voice<I, O>, start: number, at: number): number {
  if (!(at < start) || !Number.isFinite(voice.begunSeq)) return at;
  return Math.max(at, Math.min(start, openedAt(voice)));
}

/** Whether a fade or a departure takes a voice out before it can begin. */
function canceledStart<I, O>(
  mix: Mixer<I, O>,
  voice: Voice<I, O>,
  start: number,
  uncut: Uncut<I, O>,
): boolean {
  if (Number.isFinite(voice.begunSeq)) return false;
  if (voice.state === 'done') return true;
  const { out, outAt } = voice;
  const at = out?.at ?? outAt;
  if (at < start) {
    const over =
      out === null ? fadeOutMs(mix, voice, true) : out.rest ? (out.deadline ?? Infinity) : out.over;
    if (at + over <= start) return true;
  }
  if (voice.owner === null) return false;
  const taken = limitOf(mix, voice, uncut, Infinity);
  return taken < start || (taken === start && uncut !== true && fadesOutAt(mix, voice, start));
}

/**
 * Whether an owner's fade is over at `t`, which takes what it holds before any of it can begin there.
 * A span or an arc that plays to its end at `t` begins what it holds there first.
 */
function fadesOutAt<I, O>(mix: Mixer<I, O>, voice: Voice<I, O>, t: number): boolean {
  for (let owner = voice.owner; owner !== null; owner = owner.owner) {
    const { out, outAt } = owner;
    if (out !== null) {
      if (!out.ran && !out.rest && out.at + out.over === t) return true;
    } else if (
      Number.isFinite(outAt) &&
      !outrunsFade(mix, owner) &&
      outAt + fadeOutMs(mix, owner, true) === t
    )
      return true;
  }
  return false;
}

/**
 * The `out` or `end` of a voice nothing has placed. Its fade waits for no start, so both are known from
 * when one is begun or set; one canceled with none left when it was canceled.
 */
function unplacedMark<I, O>(
  mix: Mixer<I, O>,
  voice: Voice<I, O>,
  mark: MarkName,
  uncut: Uncut<I, O>,
): number | undefined {
  const { out, outAt } = voice;
  let at = Number.POSITIVE_INFINITY;
  if (out !== null)
    at = mark === 'out' ? out.at : out.at + (out.rest ? (out.deadline ?? Infinity) : out.over);
  else if (Number.isFinite(outAt))
    at = mark === 'out' ? outAt : outAt + fadeOutMs(mix, voice, true);
  if (voice.state === 'done') at = Math.min(at, voice.doneAt);
  // With none, its owner leaving takes nothing that has a place.
  return at === Infinity ? undefined : finite(Math.min(at, limitOf(mix, voice, uncut, Infinity)));
}

const finite = (t: number): number | undefined => (Number.isFinite(t) ? t : undefined);

/** What `markOf` leaves uncut: nothing, all an owner takes, or what the fit of a span decides. */
type Uncut<I, O> = boolean | Voice<I, O>;

/** Whether `owner` is `span`, or holds it at any depth. */
function isOver<I, O>(owner: Voice<I, O>, span: Voice<I, O>): boolean {
  for (let v: Voice<I, O> | null = span; v !== null; v = v.owner) if (v === owner) return true;
  return false;
}

/**
 * The mix time by which something above a voice takes it out: its arc's next part, or an owner that has
 * left, is fading or set to fade, or is a span or an arc. Infinity for none. No mark of the voice falls after it.
 */
function limitOf<I, O>(
  mix: Mixer<I, O>,
  voice: Voice<I, O>,
  uncut: Uncut<I, O> = false,
  part = voice.part >= 0 ? partEnd(mix, voice) : Number.POSITIVE_INFINITY,
): number {
  if (uncut === true) return part;
  for (let owner = voice.owner; owner !== null; owner = owner.owner) {
    // Any other leaves with its last child, so its end is read from theirs.
    if (
      owner.state !== 'done' &&
      owner.out === null &&
      !(Number.isFinite(owner.outAt) && !outrunsFade(mix, owner)) &&
      (owner.fitting === null || (uncut !== false && isOver(owner, uncut))) &&
      owner.arc === null
    )
      continue;
    // An owner's end is no later than those above it.
    const end = markOf(mix, owner, 'end', uncut);
    if (end !== undefined) return Math.min(part, end);
  }
  return part;
}

/**
 * When the last layer is in, coasts or begins to fade out, undefined while any of them has no such
 * time, or when the first layer defining a custom mark reaches it.
 */
export function layerMark<I, O>(
  mix: Mixer<I, O>,
  layers: readonly object[],
  mark: MarkName,
  uncut: Uncut<I, O> = false,
  take?: (at: number, voice: Voice<I, O> | undefined, departed: Departed | undefined) => void,
): number | undefined {
  const every = (voiceMarks as readonly string[]).includes(mark);
  let last = -Infinity;
  for (const token of layers) {
    const matches = (v: Voice<I, O>) => (v.spec as CueLayer)[cueLayer] === token;
    const layer = mix.cued.find(matches) ?? mix.gone.find(matches);
    let departed: Departed | undefined;
    if (layer === undefined)
      for (const v of mix.departed.all)
        if (v[cueLayer] === token) {
          departed = v;
          break;
        }
    const at =
      layer === undefined
        ? departed && departedMark(departed, mark)
        : markOf(mix, layer, mark, uncut);
    if (!every) {
      const marks = layer?.spec.marks ?? departed?.marks;
      if (ownMark(marks, mark) !== undefined) {
        if (at !== undefined) take?.(at, layer, departed);
        return at;
      }
    } else {
      if (at === undefined) return undefined;
      if (at >= last) take?.(at, layer, departed);
      last = Math.max(last, at);
    }
  }
  return every ? last : undefined;
}

/**
 * Whether a voice runs out before the fade set for its `outAt` begins, without freezing at its exit, so it
 * leaves there and the fade never begins.
 */
export function outrunsFade<I, O>(mix: Mixer<I, O>, voice: Voice<I, O>): boolean {
  if (voice.arc !== null) return arcLeavesBeforeFade(mix, voice);
  if (voice.holding !== null)
    return (ownerEnd(mix, voice, startOf(voice), true) ?? Infinity) < voice.outAt;
  return !freezesAtExit(voice) && voice.endsAt(mix.sampled) < voice.outAt;
}

/**
 * How long a voice's fade out ahead lasts: with `set`, the one its `outAt` begins, over the length
 * given with it; else the voice's own, which its end begins.
 */
export function fadeOutMs<I, O>(mix: Mixer<I, O>, voice: Voice<I, O>, set: boolean): number {
  const own = !set || Number.isNaN(voice.outOver);
  return fadeMsFor(mix, own ? (voice.fade.out ?? 0) : voice.outOver);
}

/** The next pass edge along a turning clock chain, or undefined for an ordinary forecast. */
function projectedExit<I, O>(
  voice: Voice<I, O>,
  start: number,
  now: number,
  fade: boolean,
): number | undefined {
  let turn: Voice<I, O> | null = voice;
  while (turn !== null && !turn.turns) turn = turn.owner;
  if (turn === null) return undefined;
  const previous = voice.endsAt(now);
  if (previous <= now && (!fade || !freezesAtExit(voice))) return previous;
  const from = Math.max(start, now);
  const forward = fade && voice.freezesAfter ? Infinity : passEdgeAt(voice, false, from);
  const backward = fade && voice.freezesBefore ? Infinity : passEdgeAt(voice, true, from);
  return Math.min(forward, backward);
}

/** Whether a voice freezes at the edge its passes run out at, the way its clock runs now. */
export function backsAtExit<I, O>(voice: Voice<I, O>): boolean {
  const back = voice.turns ? (voice.ramp?.from ?? voice.rate) < 0 : voice.backs;
  return back !== turnedBack(voice);
}

export function freezesAtExit<I, O>(voice: Voice<I, O>): boolean {
  return backsAtExit(voice) ? voice.freezesBefore : voice.freezesAfter;
}

/** When the fade in finishes, counting the time its climb stood still. */
export function fullIn<I, O>(mix: Mixer<I, O>, voice: Voice<I, O>, start: number): number {
  return climbedBy(voice.stalls, start, fadeMsFor(mix, voice.fade.in ?? 0));
}

/** When a voice's fade in is over, mix time; none where it leaves or begins to fade out first. */
function inOf<I, O>(mix: Mixer<I, O>, voice: Voice<I, O>, start: number): number | undefined {
  const t = fullIn(mix, voice, start);
  const cut = Math.min(
    markOf(mix, voice, 'out') ?? Infinity,
    voice.state === 'done' ? sinceOpened(voice, start, voice.doneAt) : Infinity,
    limitOf(mix, voice),
  );
  return cut < t ? undefined : t;
}

/** Voice ms within which a mark placed inside a voice counts as reached where the voice starts. */
const REACHED = 1e-9;

/**
 * When a voice reaches a mark it placed inside itself, mix time: `at` into the first pass that
 * reaches it running forward from where the voice starts, before it ends. One reached stays where it
 * fell as the clock runs back. None for a mark it does not place.
 */
function insideOf<I, O>(
  mix: Mixer<I, O>,
  voice: Voice<I, O>,
  start: number,
  name: string,
): number | undefined {
  const mark = ownMark(voice.spec.marks, name);
  if (mark === undefined) return undefined;
  const { from, opened, startedBack } = markStart(voice, start);
  const elapsed = markElapsed(voice, from, mark);
  if (elapsed === undefined) return undefined;
  const crossed =
    startedBack || voice.beginless
      ? forwardMark(voice, elapsed, opened)
      : originOf(voice, elapsed, true);
  const t =
    crossed === Infinity && !startedBack && voice.backs && !backsAtExit(voice)
      ? voice.reaches(elapsed)
      : crossed;
  if (!Number.isFinite(t)) return undefined;
  const end = markOf(mix, voice, 'end');
  if (t >= Math.min(end ?? Infinity, limitOf(mix, voice))) return undefined;
  // An owner turned around comes to its start again, after the marks it already played.
  return Math.max(Math.min(start, openedAt(voice)), t);
}

/**
 * Where a voice reads its first mark pass from. A clock that opened backward takes its first
 * forward pass from the lowest elapsed time before it first ran forward through its owners.
 */
export function markStart<I, O>(
  voice: Voice<I, O>,
  start: number,
): { from: number; opened: number; startedBack: boolean } {
  const opened = Math.min(start, openedAt(voice));
  let way = 1;
  for (let v: Voice<I, O> | null = voice; v !== null; v = v.owner) {
    const local = v.owner === null ? opened : ownerReadingAt(v.owner, opened, true);
    const first = clockAt(v, local, opened, true);
    way *= Math.sign(rateWith(first, local));
  }
  // An owner that turned comes to the start again later, so what it read is taken where it opened.
  const local = voice.owner === null ? opened : ownerReadingAt(voice.owner, opened, true);
  const initial = elapsedWith(clockAt(voice, local, opened, true), local);
  if (way > 0) return { from: initial, opened, startedBack: false };
  let low = Infinity;
  for (const stage of courseOf(voice).stages) {
    if (stage.to <= opened) continue;
    if (way === 0) {
      if (stage.way === 0) continue;
      if (stage.way > 0) break;
      way = stage.way;
    }
    const a = Math.max(opened, stage.from);
    low = Math.min(low, readStage(stage, a));
    if (stage.way > 0) break;
    if (Number.isFinite(stage.to)) low = Math.min(low, readStage(stage, stage.to));
  }
  return { from: Number.isFinite(low) ? low : initial, opened, startedBack: true };
}

/**
 * The elapsed time of the mark `at` into the first pass of a voice to reach it from `from`, where
 * `markStart` has it read from; undefined where no pass does.
 */
export function markElapsed<I, O>(
  voice: Voice<I, O>,
  from: number,
  at: number,
): number | undefined {
  return passMark(voice.duration, voice.passes, voice.beginless, from, at);
}

function passMark(
  d: number,
  passes: number,
  beginless: boolean,
  from: number,
  at: number,
): number | undefined {
  let pass = 0;
  // An endless pass has only the one, which a mark behind where the voice starts is already past.
  if (d > 0 && d < Number.POSITIVE_INFINITY) {
    pass = Math.ceil((from - at) / d - REACHED);
    if (!beginless) pass = Math.max(0, pass);
  } else if (at < from - REACHED) return undefined;
  if (pass >= passes) return undefined;
  return pass === 0 ? at : pass * d + at;
}

/**
 * When a voice's last pass ends, mix time: an owner's when its fit ends, or its last child's. None
 * for a voice that never ends its passes, or that leaves, begins to fade, or leaves its arc before
 * they end.
 */
function coastOf<I, O>(mix: Mixer<I, O>, voice: Voice<I, O>, start: number): number | undefined {
  if (voice.unplayed) return undefined;
  let t: number | undefined;
  if (voice.fitting !== null) t = voice.timeAt(voice.fitting.end);
  else if (voice.holding !== null) {
    const h = voice.holding;
    if (h.cutSeq !== Number.POSITIVE_INFINITY) return undefined;
    if (h.children.length === 0) t = voice.state === 'done' ? h.coast : undefined;
    else {
      t = lastChild(mix, h.children, 'coast');
      if (t !== undefined) t = Math.max(t, h.coast);
    }
  } else {
    const crossed = reachedCoast(mix, voice, start);
    if (crossed !== undefined) t = crossed.at;
    else {
      const back = backsAtExit(voice);
      const end = voice.edge(back);
      const reached = Number.isFinite(end)
        ? crossing(voice, end, -Infinity, mix.sampled, back ? -1 : 1, true)
        : -Infinity;
      t = Number.isFinite(reached)
        ? reached
        : (projectedExit(voice, start, mix.sampled, false) ?? voice.endsAt(mix.sampled));
    }
  }
  if (t === undefined || !Number.isFinite(t)) return undefined;
  t = Math.max(start, t);
  const left = voice.out?.at ?? (voice.state === 'done' ? voice.doneAt : undefined);
  const cut = left === undefined ? voice.outAt : sinceOpened(voice, start, left);
  return cut < t || limitOf(mix, voice) < t ? undefined : t;
}

/** The edge a leaf reached, while a seek has not put that crossing back ahead of it. */
export function reachedCoast<I, O>(
  mix: Mixer<I, O>,
  voice: Voice<I, O>,
  start: number,
): { at: number; back: boolean } | undefined {
  const { out } = voice;
  if (out?.ran) return { at: out.at, back: out.back === true };
  if (!voice.passed) return undefined;
  const from = Math.min(start, openedAt(voice));
  const end = voice.edge(false);
  const beginning = voice.edge(true);
  const forward = Number.isFinite(end)
    ? movesOn(voice, end, nextForward(voice, end, from, mix.sampled), mix.sampled, false)
    : Infinity;
  const backward = Number.isFinite(beginning)
    ? movesOn(
        voice,
        beginning,
        nextBackward(voice, beginning, from, mix.sampled),
        mix.sampled,
        true,
      )
    : Infinity;
  const at = Math.min(forward, backward);
  return Number.isFinite(at) ? { at, back: backward < forward } : undefined;
}

/**
 * When a clock that got to the edge `elapsed` at `at` went on past it, by `to`: later than `at` where it
 * was stopped right on the edge, and `at` while it stands there or once it has turned back from there.
 */
function movesOn<I, O>(
  voice: Voice<I, O>,
  elapsed: number,
  at: number,
  to: number,
  back: boolean,
): number {
  let t = at;
  while (past(t) < to && elapsedAt(voice, past(t)) === elapsed) {
    const from = past(t);
    const on = (back ? nextBackward : nextForward)(voice, elapsed, from, to);
    if (on === Infinity) return t;
    const turned = (back ? nextForward : nextBackward)(voice, elapsed, from, on);
    if (turned < on) return t;
    t = on;
  }
  return t;
}

/** Where an owner's own clock would finish what it holds, before an owner fade cuts it. */
export function ownerEnd<I, O>(
  mix: Mixer<I, O>,
  voice: Voice<I, O>,
  start: number,
  uncut: Uncut<I, O>,
): number | undefined {
  if (voice.arc !== null) return finite(leavesAt(mix, voice, voice.hold));
  if (uncut === true && voice.out?.ownerEnd !== undefined) return finite(voice.out.ownerEnd);
  const end =
    voice.fitting !== null
      ? finite(voice.timeAt(voice.fitting.end))
      : lastChild(mix, voice.holding?.children ?? [], 'end', uncut);
  return end === undefined ? undefined : Math.max(start, end);
}

/** The latest of the children's `mark`; undefined for none, or while one has not fixed it. */
function lastChild<I, O>(
  mix: Mixer<I, O>,
  children: readonly Voice<I, O>[],
  mark: Mark,
  uncut: Uncut<I, O> = false,
): number | undefined {
  if (children.length === 0) return undefined;
  let t = Number.NEGATIVE_INFINITY;
  for (const child of children) {
    const c = markOf(mix, child, mark, uncut);
    if (c === undefined) return undefined;
    if (c > t) t = c;
  }
  return t;
}
