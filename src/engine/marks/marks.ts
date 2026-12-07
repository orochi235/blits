import type { Mark, MarkName } from '../../types.js';
import { defaults, type Mixer } from '../mix/mixer.js';
import { fadeMsFor } from '../time/clock.js';
import { turnedBack } from '../time/owner.js';
import { startOf } from '../time/place.js';
import { inPass, type Listed } from '../time/transport/book.js';
import type { Transport } from '../time/transport/transport.js';
import { none, type Voice } from '../voice/voice.js';
import { arcMark, partEnd } from './arcs.js';

/** A voice's marks, in the order `marks` lists those at one time. */
export const voiceMarks = ['start', 'in', 'coast', 'out', 'end'] as const satisfies readonly Mark[];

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
export function hostOf(clock: Clocked, t: number): number {
  return (clock.pace === null ? t : clock.pace.timeOf(t)) + clock.offset;
}

/** What the mix clock reads at host time `u`, by the clock in force then. */
export function readingAt(clock: Clocked, u: number): number {
  return clock.pace === null ? u : clock.pace.reading(u);
}

/** Every mark between two host timestamps, earliest first, with the order that tells each apart. */
export function listed<I, O>(mix: Mixer<I, O>, from: number, to: number): Listed[] {
  const out = marksOf(mix, from, to);
  for (const a of announcedMarks(mix.transport, from, to))
    if (a.score !== undefined || a.slot === mix.slot) out.push(a.listed);
  return sorted(out);
}

/** Every mark of every mix on a transport and every one announced on it, earliest first. */
export function listedAll(transport: Transport, from: number, to: number): Listed[] {
  const out: Listed[] = [];
  // One at a time: a spread of a mix's marks can pass the engine's limit on arguments.
  for (const m of transport.members) for (const k of marksOf(m, from, to)) out.push(k);
  // A mix's announcements leave with it; a read back to before its drop has it on again.
  for (const a of announcedMarks(transport, from, to))
    if (a.slot < 0 || transport.members.some((m) => m.slot === a.slot)) out.push(a.listed);
  return sorted(out);
}

function sorted(out: Listed[]): Listed[] {
  return out.sort((a, b) => a.timestamp - b.timestamp || a.order - b.order);
}

function announcedMarks(
  transport: Transport,
  from: number,
  to: number,
): { score: string | undefined; slot: number; listed: Listed }[] {
  const lo = from - transport.offset;
  const hi = to - transport.offset;
  const out: { score: string | undefined; slot: number; listed: Listed }[] = [];
  for (const a of transport.announced)
    if (a.at >= lo && a.at <= hi)
      out.push({
        score: a.score,
        slot: a.slot,
        listed: {
          timestamp: a.at + transport.offset,
          mark: undefined,
          voice: undefined,
          score: a.score,
          name: a.name,
          tags: a.tags,
          track: undefined,
          mix: a.mix,
          order: a.order,
        },
      });
  return out;
}

/**
 * The marks of `mix`'s voices between two host timestamps: searched in its mark index, at a cost
 * that grows with what lies between them, or found by visiting every voice where the index cannot
 * answer (a projection, a mix clock that can run back).
 */
function marksOf<I, O>(mix: Mixer<I, O>, from: number, to: number): Listed[] {
  const lo = from - mix.offset;
  const hi = to - mix.offset;
  if (mix.projecting || mix.walkAll) return visited(mix, lo, hi);
  const out: Listed[] = [];
  if (!mix.markIx.query(mix, lo, hi, out)) return visited(mix, lo, hi);
  if (defaults.checkMarks) checkIndexed(mix, out, visited(mix, lo, hi));
  return out;
}

/** Throws where the index and a visit to every voice disagree, for the suite. */
function checkIndexed<I, O>(mix: Mixer<I, O>, indexed: Listed[], all: Listed[]): void {
  const key = (m: Listed) => `${m.timestamp} ${m.voice} ${m.mark}`;
  const a = sorted([...indexed])
    .map(key)
    .join('\n');
  const b = sorted([...all])
    .map(key)
    .join('\n');
  if (a !== b)
    throw new Error(
      `blits: ${mix.name ?? 'a mix'}'s mark index answered\n${a}\nwhere its voices list\n${b}`,
    );
}

/** Every voice's marks in the window, by visiting each. */
function visited<I, O>(mix: Mixer<I, O>, lo: number, hi: number): Listed[] {
  const out: Listed[] = [];
  for (const voice of [...mix.cued, ...mix.gone]) {
    for (const mark of voiceMarks) listOne(mix, voice, mark, lo, hi, out);
    const inner = voice.spec.marks;
    if (inner !== undefined)
      for (const mark of Object.keys(inner)) listOne(mix, voice, mark, lo, hi, out);
  }
  return out;
}

function listOne<I, O>(
  mix: Mixer<I, O>,
  voice: Voice<I, O>,
  mark: MarkName,
  lo: number,
  hi: number,
  out: Listed[],
): void {
  const m = markOf(mix, voice, mark);
  const t = m === undefined ? m : hostOf(mix, m) - mix.offset;
  if (t === undefined || t < lo || t > hi || t === Number.POSITIVE_INFINITY) return;
  out.push({
    timestamp: t + mix.offset,
    mark,
    voice: voice.id,
    score: voice.spec.score,
    name: voice.spec.name,
    tags: voice.spec.tags ?? none,
    track: voice.spec.track,
    mix: mix.name,
    order: voice.id,
  });
}

/** When a voice reaches a mark, mix time, or undefined while nothing has fixed it. */
export function markOf<I, O>(
  mix: Mixer<I, O>,
  voice: Voice<I, O>,
  mark: MarkName,
): number | undefined {
  if (!Number.isFinite(voice.start)) return undefined;
  // A mark is known only while every clock above it is fixed.
  const start = startOf(voice);
  if (!Number.isFinite(start)) return undefined;
  if (mark === 'start') return start;
  if (voice.arc !== null && (mark === 'in' || mark === 'coast' || mark === 'out' || mark === 'end'))
    return arcMark(mix, voice, start, mark as 'in' | 'coast' | 'out' | 'end');
  if (mark === 'in') return inOf(mix, voice, start);
  if (mark === 'coast') return coastOf(mix, voice, start);
  if (mark !== 'out' && mark !== 'end') return insideOf(mix, voice, start, mark);
  const out = voice.out;
  let outAt: number | undefined;
  // An owner leaves with its last child, and a span where its fit ends, over no fade of its own.
  let leaves = false;
  // A fade set for after a voice that freezes neither way runs out never begins: it ends there.
  const set = Number.isFinite(voice.outAt) && !outrunsFade(voice);
  if (out !== null) outAt = out.at;
  else if (set) outAt = voice.outAt;
  else if (voice.fitting !== null) {
    const t = voice.timeAt(voice.fitting.end);
    if (Number.isFinite(t)) outAt = Math.max(start, t);
    leaves = true;
  } else if (voice.holding !== null) {
    const t = lastChild(mix, voice.holding.children, 'end');
    if (t !== undefined) {
      outAt = Math.max(start, t);
      leaves = true;
    }
  } else if (!(voice.backs ? voice.freezesBefore : voice.freezesAfter)) {
    const t = voice.endsAt();
    if (Number.isFinite(t)) outAt = Math.max(start, t);
  }
  if (mark === 'out') return voice.state === 'done' && outAt === undefined ? voice.doneAt : outAt;
  if (voice.state === 'done') return voice.doneAt;
  if (out !== null) {
    if (out.rest) return out.deadline === undefined ? undefined : out.at + out.deadline;
    return out.at + out.over;
  }
  if (leaves) return outAt;
  const over = !set || Number.isNaN(voice.outOver) ? (voice.fade.out ?? 0) : voice.outOver;
  return outAt === undefined ? undefined : outAt + fadeMsFor(mix, over);
}

/**
 * Whether a voice runs out before the fade set for its `outAt` begins, freezing neither way, so it
 * leaves at its end and the fade never begins.
 */
export function outrunsFade<I, O>(voice: Voice<I, O>): boolean {
  return !voice.freezesAfter && !voice.freezesBefore && voice.endsAt() < voice.outAt;
}

/** When a voice's fade in is over, mix time; none where it leaves or begins to fade out first. */
function inOf<I, O>(mix: Mixer<I, O>, voice: Voice<I, O>, start: number): number | undefined {
  const t = start + fadeMsFor(mix, voice.fade.in ?? 0);
  const cut =
    voice.out !== null
      ? voice.out.at
      : voice.state === 'done'
        ? voice.doneAt
        : Number.isFinite(voice.outAt) && !outrunsFade(voice)
          ? voice.outAt
          : Number.POSITIVE_INFINITY;
  return cut < t ? undefined : t;
}

/** Voice ms within which a mark placed inside a voice counts as reached where the voice starts. */
const REACHED = 1e-9;

/**
 * When a voice reaches a mark it placed inside itself, mix time: `at` into the first pass that
 * reaches it from where the voice starts, while its clock runs forward and before it ends. None for
 * a mark it does not place.
 */
function insideOf<I, O>(
  mix: Mixer<I, O>,
  voice: Voice<I, O>,
  start: number,
  name: string,
): number | undefined {
  const marks = voice.spec.marks;
  if (marks === undefined || !Object.hasOwn(marks, name)) return undefined;
  // Its clock runs back by its own rate, or by an odd number of owners running back.
  if (voice.backs !== (voice.owner !== null && turnedBack(voice))) return undefined;
  const at = marks[name] as number;
  const from = voice.elapsedAt(start);
  const d = voice.duration;
  let pass = 0;
  // An endless pass has only the one, which a mark behind where the voice starts is already past.
  if (d > 0 && d < Number.POSITIVE_INFINITY)
    pass = Math.max(0, Math.ceil((from - at) / d - REACHED));
  else if (at < from - REACHED) return undefined;
  if (pass >= voice.passes) return undefined;
  const t = voice.timeAt(pass === 0 ? at : pass * d + at);
  if (!Number.isFinite(t)) return undefined;
  const end = markOf(mix, voice, 'end');
  if ((end !== undefined && t >= end) || t >= partEnd(mix, voice)) return undefined;
  return Math.max(start, t);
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
  } else t = voice.endsAt();
  if (t === undefined || !Number.isFinite(t)) return undefined;
  t = Math.max(start, t);
  const cut =
    voice.out !== null ? voice.out.at : voice.state === 'done' ? voice.doneAt : voice.outAt;
  return cut < t || partEnd(mix, voice) < t ? undefined : t;
}

/** The latest of the children's `mark`; undefined for none, or while one has not fixed it. */
function lastChild<I, O>(
  mix: Mixer<I, O>,
  children: readonly Voice<I, O>[],
  mark: Mark,
): number | undefined {
  if (children.length === 0) return undefined;
  let t = Number.NEGATIVE_INFINITY;
  for (const child of children) {
    const c = markOf(mix, child, mark);
    if (c === undefined) return undefined;
    if (c > t) t = c;
  }
  return t;
}
