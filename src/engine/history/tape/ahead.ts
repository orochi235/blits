import { recount } from '../../fold/roles/roster.js';
import { markOf, voiceMarks } from '../../marks/marks.js';
import { moveEach } from '../../mix/each.js';
import { Mixer } from '../../mix/mixer.js';
import { ownBlends } from '../../mix/signals/blend.js';
import type { Subject } from '../../subject/subject.js';
import { rewire } from '../../time/owner.js';
import { pin, place, repin } from '../../time/place.js';
import { markAt } from '../../time/transport/pace.js';
import { held, type Stamp } from '../../time/transport/stamps.js';
import { Transport } from '../../time/transport/transport.js';
import { slotOf } from '../../voice/records/chain.js';
import type { Share } from '../../voice/records/everyone.js';
import { originate } from '../../voice/records/held.js';
import { unreached } from '../../voice/records/unreached.js';
import type { Asked } from '../../voice/stagger/asked.js';
import type { Voice } from '../../voice/voice.js';
import { copyHeld, unread } from '../history.js';
import { Along, type Stand, Store } from '../seek/store.js';
import { hostAhead, nextStamp, replay, takeFramed } from './tape.js';

/** A live mix's copies at each known event a read ahead stopped at, and the subjects read there. */
export interface Stages {
  at: Mixer<unknown, unknown>[];
  /** How many of `at` each subject has been read at. */
  met: Store<unknown, number>;
}

/**
 * Moves a read ahead's copies to mix time `t`, making the calls the tape holds on the way as a seek
 * there makes them on the mixes. While a voice could carry state across it, it stops at each known
 * event: a call, and every mark of a voice or announced. At each stop the copies are kept for
 * subjects to be read there and copied on, so `copies` ends holding those at `t`. Answers the
 * transport they stand on, and puts the tape back where it stood.
 */
export function playAhead(
  transport: Transport,
  c: Transport,
  copies: Map<Mixer<unknown, unknown>, Mixer<unknown, unknown>>,
  t: number,
  earlier: Map<Mixer<unknown, unknown>, Stages>,
): Transport {
  const tape = transport.tape;
  const depth = tape?.undoDepth() ?? 0;
  takeFramed();
  try {
    for (;;) {
      const e = nextEvent(transport, c, t);
      if (!(e < t)) break;
      playTo(transport, c, copies, e);
      // Where a call there came before its frame's read, `e` was a frame of its mix.
      const frame = takeFramed();
      if (!carries(c) && !(frame.size > 0 && resting(c))) continue;
      // Placed now, as the next move would place them, while a target that has just left is here.
      for (const m of c.members) if (m.anchored > 0) place(m);
      const next = restage(c);
      for (const [mix, copy] of copies) {
        // A copy the tape dropped on the way stands where it was dropped; a stage would join it.
        if (copy.dropped) continue;
        const on = new Mixer<unknown, unknown>(copy.kit, { ...copy.opts, transport: next }, null);
        standIn(copy, on);
        copyAhead(copy, on);
        copy.stop = !frame.has(mix);
        const stages = earlier.get(mix);
        if (stages === undefined) earlier.set(mix, { at: [copy], met: new Store() });
        else stages.at.push(copy);
        copies.set(mix, on);
      }
      c = next;
    }
    playTo(transport, c, copies, t);
  } finally {
    // A call that throws partway has moved the tape already, so this asks the tape, not `playTo`.
    if (tape !== undefined && tape.undoDepth() !== depth) tape.goto(depth);
    // Let go of the live mixes the last calls named, which would otherwise wait for the next read.
    takeFramed();
  }
  return c;
}

/** Gives a projection's copy of `mix` what it takes of the mix before anything is copied into it. */
export function standIn<I, O>(mix: Mixer<I, O>, copy: Mixer<I, O>): void {
  copy.slot = mix.slot;
  copy.projecting = true;
  copy.holdsQuiet = mix.holdsQuiet;
  copy.share = mix.share;
  copy.places = mix.places;
}

/**
 * Whether a voice on a read ahead's copies could carry state from one known event to the next: a
 * patch that steps, or a weight given by a signal, which may keep state. Where none could, a read
 * crosses the events in one go, as fast as one with none.
 */
function carries(c: Transport): boolean {
  for (const m of c.members)
    for (const v of m.cued)
      if (v.state !== 'done' && (v.patch.step !== undefined || typeof v.spec.weight === 'function'))
        return true;
  return false;
}

/** Whether a voice on a read ahead's copies takes a subject out at its first resting frame. */
function resting(c: Transport): boolean {
  for (const m of c.members) for (const v of m.cued) if (v.out?.rest === true) return true;
  return false;
}

/**
 * The earliest known event a read ahead's copies have yet to reach before `t`, mix time: the next
 * call the tape holds, and while a voice could carry state across one, a mark of a voice or one
 * announced. Infinity where there is none.
 */
function nextEvent(transport: Transport, c: Transport, t: number): number {
  // Before the first sync the clock reads NaN, and every known event is still ahead.
  const now = Number.isNaN(c.now) ? Number.NEGATIVE_INFINITY : c.now;
  let e = Number.POSITIVE_INFINITY;
  const call = nextStamp(transport);
  if (call !== undefined) e = call.at;
  if (!carries(c)) return e < t ? e : Number.POSITIVE_INFINITY;
  // Play never reaches the mix time a jump passes over: an event there, a start pinned to host time
  // before the jump moves it, comes after the jump plays again.
  let reach = e;
  if (call?.jump === true) {
    const from = call.u - held(call.u);
    reach = Math.min(e, c.pace === null ? from : c.pace.reading(from));
  }
  const sooner = (at: number | undefined): void => {
    if (at !== undefined && at > now && at < e && at <= reach) e = at;
  };
  for (const m of c.members)
    for (const v of m.cued) {
      if (v.state === 'done') continue;
      for (const mark of voiceMarks) sooner(markOf(m, v, mark));
      const inner = v.spec.marks;
      if (inner !== undefined) for (const mark of Object.keys(inner)) sooner(markOf(m, v, mark));
    }
  for (const a of c.announced) sooner(markAt(c.pace, a, c.u));
  return e < t ? e : Number.POSITIVE_INFINITY;
}

/**
 * Makes the calls the tape holds up to mix time `to` on a read ahead's copies and moves them
 * there.
 */
function playTo(
  transport: Transport,
  c: Transport,
  copies: Map<Mixer<unknown, unknown>, Mixer<unknown, unknown>>,
  to: number,
): void {
  const due = (s: Stamp) => s.at <= to;
  const next = nextStamp(transport);
  const u = hostAhead(c, to);
  if (Number.isFinite(u)) c.u = u;
  if (next !== undefined && due(next)) {
    // A call may write what a copy shares with the voice it was copied from.
    for (const copy of c.members)
      for (const v of copy.cued) {
        if (v.parts !== null) v.parts = new Map(v.parts);
        if (v.parted !== null) v.parted = new Map(v.parted);
      }
    const last = replay(transport, due, c, {
      transport: () => c,
      mix: (of) => copies.get(of as unknown as Mixer<unknown, unknown>) as typeof of | undefined,
    });
    c.lag = 0;
    // A rate the calls set moves a start pinned to host time now, so the next stop is found there.
    for (const m of c.members) if (m.pins !== null && m.pins.size > 0) repin(m);
    const after = hostAhead(c, to);
    c.u = Math.max(last, Number.isFinite(after) ? after : c.u);
  }
  if (!Number.isFinite(hostAhead(c, to))) {
    // A clock that never reaches `to` jumps there a held step on, as a seek there does.
    const at = c.u + held(c.u);
    c.pace?.hold(c.u, at, c.seq + 1, to);
    c.u = at;
  }
  // A call played at `to` itself moved the copies there before it, as a sync does.
  if (!(c.now >= to)) moveEach(c.members, to);
}

/** A transport for a read ahead's copies to go on from where those on `c` stand. */
function restage(c: Transport): Transport {
  const next = new Transport(undefined, true);
  next.offset = c.offset;
  next.u = c.u;
  next.nextId = c.nextId;
  next.seq = c.seq;
  next.now = c.now;
  next.pace = c.pace === null ? null : c.pace.until(Number.POSITIVE_INFINITY);
  next.announced = c.announced.map((a) => ({ ...a }));
  // The retargets and pushes the tape made carry their times, so every stop shares one list.
  next.ahead = c.ahead;
  return next;
}

/**
 * A mix's copy for a read ahead: its voices as they stand, each subject carried from the live one,
 * or from the copy at the known event before.
 */
export function copyAhead<I, O>(mix: Mixer<I, O>, c: Mixer<I, O>): void {
  copyVoices(
    mix,
    c,
    mix.cued.filter((v) => v.state !== 'done'),
    (v) => {
      const link = new Link(
        mix as unknown as Mixer<unknown, unknown>,
        v as Voice<unknown, unknown>,
      );
      const store = new Along<I, Subject<unknown>>(
        link.line as Store<I, Stand<Subject<unknown>>>,
        link.at,
        (subject, before, known) => carry(link, subject, c, copy, before, known),
      );
      const copy: Voice<I, O> = v.copy(store, undefined, true);
      link.made = copy.made;
      link.shared = copy.sharing;
      links.set(copy, link);
      copy.asked = link as Asked<I>;
      return copy;
    },
    true,
  );
  c.waking = mix.waking;
  c.rolesAhead = (subject) => mix.chains.get(subject)?.roles;
  recount(c);
}

/**
 * Fills a projection's copy with a copy of each of `voices` that `each` makes, given the starts
 * pinned to host time where `pins` says, and links the copies' blends and owners among themselves.
 */
export function copyVoices<I, O>(
  mix: Mixer<I, O>,
  c: Mixer<I, O>,
  voices: readonly Voice<I, O>[],
  each: (v: Voice<I, O>) => Voice<I, O>,
  pins: boolean,
  seq?: number,
): void {
  mirror(mix, c);
  c.cued = voices.map((v) => {
    const copy = each(v);
    const at = pins ? mix.pins?.get(v) : undefined;
    if (at !== undefined) pin(c, copy, at);
    return copy;
  });
  ownBlends(c.cued);
  if (mix.owners !== null) rewire(c.cued, seq);
}

/** Gives a projection's copy what it reads of the live mix as it is, before its voices are copied. */
export function mirror<I, O>(mix: Mixer<I, O>, c: Mixer<I, O>): void {
  c.lastPoses = mix.lastPoses;
  c.wantsPose = mix.wantsPose;
  c.poseHost = mix;
  c.reducedNow = mix.reducedNow;
}

/** A voice's record of a subject, the one it shares among those it does not reach included. */
export function recordOf<I, O>(
  mix: Mixer<I, O>,
  voice: Voice<I, O>,
  subject: I,
): Subject<unknown> | undefined {
  // A voice sharing one record has that for every subject a chain has asked it about, pointed at
  // the subject for the caller to copy from.
  if (voice.sharing) {
    const slot = slotOf(mix, subject);
    const share = mix.share as Share;
    if (!share.sighted(voice, slot)) return undefined;
    const all = voice.everyone as Subject<unknown>;
    share.open(voice, all, slot);
    all.weight = share.weightAt(voice, slot);
    return all;
  }
  return standing(mix, voice, subject, voice.subjects.get(subject) as Subject<unknown> | undefined);
}

/** As `recordOf`, for a voice sharing no record whose store holds `held` for `subject`. */
function standing<I, O>(
  mix: Mixer<I, O>,
  voice: Voice<I, O>,
  subject: I,
  held: Subject<unknown> | undefined,
): Subject<unknown> | undefined {
  if (held !== undefined || voice.unreachedBits === null) return held;
  return unreached(voice, slotOf(mix, subject)) ? (voice.unreached as Subject<unknown>) : undefined;
}

/**
 * Where a read ahead's copy of a voice came from, and how it stood when it was made. It answers the
 * copy's `stagger` for a subject as the live voice will on replay, else from its record, so a
 * subject the copy meets afresh, as after a drop on the way, starts where the live mix meets it,
 * not from `stagger` asked again.
 */
class Link implements Asked<unknown> {
  /** The link of `voice`, where it is itself a copy at the stop before. */
  readonly up: Link | undefined;
  /** The voice in the live mix the copies descend from. */
  readonly live: Voice<unknown, unknown>;
  /** The copy's `made` and `sharing` as it was made. */
  made = 0;
  shared = false;
  /** Whether the copy has taken a record from `voice`. */
  filled = false;
  /** The store the copies descending from one live voice share, and this copy's place along it. */
  readonly line: Store<unknown, Stand<Subject<unknown>>>;
  readonly at: number;

  constructor(
    readonly mix: Mixer<unknown, unknown>,
    readonly voice: Voice<unknown, unknown>,
  ) {
    this.up = links.get(voice);
    this.live = this.up?.live ?? voice;
    this.line = this.up?.line ?? new Store();
    this.at = this.up === undefined ? 0 : this.up.at + 1;
  }

  delay(subject: unknown): number | undefined {
    const live = this.live;
    const h = live.subjects.get(subject) as Subject<unknown> | undefined;
    // A copy meets afresh a subject the live voice holds only once it has left on the way.
    const next = live.staggers?.next(subject, h?.reaches === true);
    if (next !== undefined) return next;
    if (h?.reaches) return h.delay;
    return live.asked?.delay(subject);
  }

  reaches(subject: unknown): boolean | undefined {
    return this.live.asked?.reaches(subject);
  }
}

/** Each read ahead copy's link, by the copy. */
const links = new WeakMap<object, Link>();

/**
 * Whether a read ahead's copy of a voice holds a record only where the copy it was made from does:
 * it has met no subject, taken no record, shares none, and reaches none it was asked about.
 */
function empty(voice: Voice<unknown, unknown>, link: Link): boolean {
  return (
    voice.made === link.made &&
    !link.filled &&
    !link.shared &&
    voice.unreached === null &&
    voice.unreachedBits === null
  );
}

/**
 * Whether a subject's record on a read ahead's copy at a stop can go on to the copy at the next
 * stop as it is: each stop reads a subject once, before the next carries it on, and nothing reads
 * the record there again. Not one a voice shares among subjects, or one the live mix holds.
 */
function handable<I, O>(mix: Mixer<I, O>, voice: Voice<I, O>, h: Subject<unknown>): boolean {
  return mix.projecting && h.reaches && !voice.sharing && h !== voice.unreached;
}

/** A record handed on as `copyHeld` would copy it, its place in the stop's chain let go. */
function handOn(h: Subject<unknown>): Subject<unknown> {
  h.restored = null;
  return unread(h);
}

/**
 * A projection ahead starts each subject from where the live mix holds it, its `since` worked out
 * again where it was still ahead, since the copy's clock may have moved it. Where `known`, `before`
 * is what the store of the voice copied from holds.
 */
function carry<I, O>(
  link: Link,
  subject: I,
  c: Mixer<I, O>,
  copy: Voice<I, O>,
  before: Subject<unknown> | undefined,
  known: boolean,
): Subject<unknown> | undefined {
  const mix = link.mix as unknown as Mixer<I, O>;
  const voice = link.voice as unknown as Voice<I, O>;
  // Faded out on the way, before the copy first asked for it: the record left with it.
  if (copy.parted?.has(subject)) return undefined;
  let live: Subject<unknown> | undefined;
  if (known && !voice.sharing) live = standing(mix, voice, subject, before);
  else {
    // A voice starting many stops on would otherwise ask every copy before it, one by one. Where
    // the first copy that may hold one has none, each copy after it has none, dropped or not.
    let from = link;
    while (from.up !== undefined && empty(from.voice, from.up)) from = from.up;
    if (from !== link && recordOf(from.mix, from.voice, subject as unknown) === undefined)
      return undefined;
    live = recordOf(mix, voice, subject);
  }
  if (live === undefined) return undefined;
  const h = handable(mix, voice, live) ? handOn(live) : copyHeld(voice, live);
  if (h.reaches && !(h.since <= mix.now)) originate(c, copy, h);
  h.from = h.stepped;
  link.filled = true;
  return h;
}
