import type { MarkName } from '../../types.js';
import type { Mixer } from '../mix/mixer.js';
import { cueLayersOf } from '../time/cue-layer.js';
import {
  atWrite,
  headed,
  type Jump,
  jumpOver,
  lastSeek,
  localOnto,
  ownerReads,
  readingBefore,
  readingOnto,
} from '../time/map.js';
import { elapsedAt, ownerReadingAt } from '../time/origin.js';
import type { MarkClock } from '../time/pick.js';
import { outTarget } from '../time/place.js';
import { departedMark, departedReading } from '../voice/gone/departed.js';
import type { Ramp, Voice } from '../voice/voice.js';
import {
  backsAtExit,
  fadeOutMs,
  fullIn,
  layerMark,
  markElapsed,
  markOf,
  markStart,
  outrunsFade,
  ownMark,
  reachedCoast,
} from './marks.js';

/**
 * What dates a mark, come to at mix time `at`: a reading of its voice's own clock, or `local`, one of its
 * owner's. `date` is the mark's own where it falls a fade's length from that. Either can come before the
 * voice opened, which `markOf` then dates it by.
 */
interface Basis {
  readonly at: number;
  readonly date?: number;
  readonly elapsed?: number;
  readonly local?: number;
  readonly back?: boolean;
}

/**
 * How `mark` of a voice that has begun, dated `t`, reads for its siblings. A seek of an owner that passes
 * over a mark dates it where the clock it lands on would have read it, so that is the clock to read it on.
 */
export function playedReading<I, O>(
  mix: Mixer<I, O>,
  voice: Voice<I, O>,
  mark: MarkName,
  t: number | undefined,
): MarkClock {
  const owner = voice.owner as Voice<I, O>;
  if (t === undefined) return 'played';
  if (mark === 'start') return voice.start;
  if (mark === 'end' && voice.doneAt === t && voice.doneReading !== undefined)
    return voice.doneReading;
  const saved = voice.out?.readings;
  if (saved !== undefined) {
    if (mark === 'out' && saved.at === t) return saved.out;
    if (mark === 'end' && saved.endAt === t) return saved.end;
  }
  const from = atWrite(owner, t);
  if (!soughtSince(owner, from)) return 'played';
  const layers = mark === 'end' ? undefined : cueLayersOf(voice.spec.anchor?.end);
  if (layers !== undefined) {
    let latest = -Infinity;
    let read: MarkClock = 'played';
    const at = layerMark(mix, layers, mark, false, (at, layer, departed) => {
      const candidate =
        layer !== undefined
          ? playedReading(mix, layer, mark, at)
          : departed === undefined
            ? 'played'
            : departedReading(departed, mark);
      if (
        at > latest ||
        (at === latest &&
          typeof candidate === 'number' &&
          (typeof read !== 'number' || (candidate - read) * headed(owner, at, false) > 0))
      ) {
        latest = at;
        read = candidate;
      }
    });
    return at === undefined ? 'played' : read;
  }
  const by = voice.state === 'done' ? voice.decidedAt : Number.POSITIVE_INFINITY;
  const basis = basisOf(mix, voice, mark, t);
  if (basis === null) return readingBefore(owner, from);
  if (basis === undefined) {
    // It left in a frame since the seek its date comes before, so it had yet to leave when that was made.
    // `t` can be held to where it opened, so it is read from the date it left at.
    const left = Math.min(t, voice.doneAt);
    const jump = voice.state === 'done' ? lastSeek(owner, left, by) : undefined;
    return jump === undefined ? readingBefore(owner, from) : readingOnto(owner, left, jump);
  }
  const { elapsed, local, back = false, date = basis.at } = basis;
  const at = atWrite(owner, basis.at);
  let jump: Jump | undefined;
  if (local !== undefined) {
    const way = headed(owner, at, false);
    jump = jumpOver(owner, ownerReads(owner, local, way < 0), at, by, way);
  } else {
    const edge = elapsed as number;
    // A reading at the edge can come from a seek that landed right on it.
    const through = reads(voice, edge, at) ? Math.min(at, by) : by;
    jump = jumpOver(voice, edge, at, through, back ? -1 : 1);
  }
  if (jump === undefined || t > jump.since) return readingBefore(owner, from);
  const read = local ?? localOnto(voice, elapsed as number, jump);
  if (!Number.isFinite(read)) return readingBefore(owner, from);
  return basis.at === date
    ? read
    : read + readingOnto(owner, date, jump) - readingOnto(owner, basis.at, jump);
}

/** Keeps the readings while the writes and placement that dated a fade are still current. */
export function rememberFade<I, O>(
  mix: Mixer<I, O>,
  voice: Voice<I, O>,
  ramp: Ramp,
  after: boolean,
): void {
  const owner = voice.owner;
  if (owner === null || ramp.waking || ramp.rest) return;
  const { at } = ramp;
  const endAt = at + ramp.over;
  const read = (mark: 'out' | 'end', time: number) => {
    const value = after ? 'played' : playedReading(mix, voice, mark, time);
    return typeof value === 'number' ? value : ownerReadingAt(owner, time);
  };
  const out = read('out', at);
  const end = read('end', endAt);
  if (Number.isFinite(out) && Number.isFinite(end)) ramp.readings = { at, endAt, out, end };
}

/** Carries the reading of an owner's last child across the owner's own clock at a seek. */
export function lastChildReading<I, O>(
  owner: Voice<I, O>,
  t: number,
  local: number | undefined,
): number | undefined {
  if (owner.owner === null || local === undefined) return undefined;
  const at = atWrite(owner.owner, t);
  if (!soughtSince(owner.owner, at)) return undefined;
  const way = headed(owner, at, false);
  const elapsed = ownerReads(owner, local, way < 0);
  const jump = jumpOver(owner, elapsed, at, Infinity, way);
  return jump === undefined ? undefined : localOnto(owner, elapsed, jump);
}

/** What dates `mark`, at `t`; null for a mix time given outright, undefined where nothing here says. */
function basisOf<I, O>(
  mix: Mixer<I, O>,
  voice: Voice<I, O>,
  mark: MarkName,
  t: number,
): Basis | null | undefined {
  const start = markOf(mix, voice, 'start');
  if (start === undefined) return undefined;
  const inner = ownMark(voice.spec.marks, mark);
  if (inner !== undefined) {
    const elapsed = markElapsed(voice, markStart(voice, start).from, inner);
    return elapsed === undefined ? undefined : { at: t, elapsed };
  }
  const { arc } = voice;
  if (mark === 'in' && (arc === null || t === fullIn(mix, voice, start)))
    return { at: start, date: t, local: voice.start };
  if (mark === 'out' || mark === 'end') {
    const out = voice.out;
    if (out?.authored === true || voice.outSet) return null;
    if (Number.isFinite(voice.outAt) && !outrunsFade(mix, voice)) {
      const anchor = voice.spec.anchor;
      const local = anchor === undefined ? undefined : outTarget(mix, voice, anchor, false).time;
      if (local == null || !Number.isFinite(local)) return undefined;
      const over = out?.over ?? fadeOutMs(mix, voice, true);
      const faded = voice.outAt + over;
      // An anchored end is what was placed, and its fade begins short of it.
      return {
        at: anchor?.out === undefined ? faded : voice.outAt,
        date: mark === 'end' ? faded : voice.outAt,
        local,
      };
    }
    // Its passes ran out, and its own fade began there.
    if (mark === 'end' && out !== null) {
      const ended = naturalEnd(mix, voice, 'end', out.at);
      return ended && { ...ended, date: out.at + out.over };
    }
  }
  return naturalEnd(mix, voice, mark, t);
}

/** What dates a voice coming to the end of its passes, or of what it holds, at `t`; for an arc, to `mark`. */
function naturalEnd<I, O>(
  mix: Mixer<I, O>,
  voice: Voice<I, O>,
  mark: MarkName,
  t: number,
): Basis | undefined {
  const { arc } = voice;
  if (arc !== null) {
    const held = arc.enter + voice.hold;
    return { at: t, elapsed: mark === 'in' ? arc.enter : mark === 'end' ? held + arc.exit : held };
  }
  if (voice.fitting !== null) return { at: t, elapsed: voice.fitting.end };
  if (voice.holding !== null) {
    const of = mark === 'coast' ? 'coast' : 'end';
    let last = Number.NEGATIVE_INFINITY;
    let read = Number.NEGATIVE_INFINITY;
    // Several a seek passed over can share a date, and the owner leaves with the furthest.
    const take = (at: number | undefined, by: () => MarkClock) => {
      if (at === undefined || at < last) return;
      const local = by();
      if (typeof local !== 'number') return;
      read = at > last ? local : Math.max(read, local);
      last = at;
    };
    for (const child of voice.holding.children) {
      const at = markOf(mix, child, of);
      take(at, () => playedReading(mix, child, of, at));
    }
    for (const d of mix.departed.all)
      if (d.clock?.id === voice.id)
        take(departedMark(d, of), () => {
          const by = departedReading(d, of);
          return typeof by === 'number' ? by : ownerReadingAt(voice, d.marks[of] as number);
        });
    return Number.isFinite(read) ? { at: t, elapsed: ownerReads(voice, read, false) } : undefined;
  }
  let back = backsAtExit(voice);
  if (voice.out?.ran) back = voice.out.back === true;
  else if (voice.passed) {
    const start = markOf(mix, voice, 'start');
    if (start !== undefined) back = reachedCoast(mix, voice, start)?.back ?? back;
  }
  const elapsed = voice.edge(back);
  return Number.isFinite(elapsed) ? { at: t, elapsed, back } : undefined;
}

/** Whether a seek of `owner`, or of one above it, was made at mix time `at` or since. */
function soughtSince<I, O>(owner: Voice<I, O>, at: number): boolean {
  for (let o: Voice<I, O> | null = owner; o !== null; o = o.owner)
    if ((o.stints?.at(-1)?.soughtBy ?? Number.NEGATIVE_INFINITY) >= at) return true;
  return false;
}

/** Whether a voice's clock read `elapsed` at mix time `at` as it ran. */
function reads<I, O>(voice: Voice<I, O>, elapsed: number, at: number): boolean {
  return Math.abs(elapsedAt(voice, at) - elapsed) <= 1e-6 * Math.max(1, Math.abs(elapsed));
}
