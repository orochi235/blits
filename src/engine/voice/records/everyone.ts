import type { Channel } from '../../../types.js';
import { numericOf } from '../../fold/channels.js';
import { detour } from '../../fold/roles/roster.js';
import { readTime } from '../../fold/weigh.js';
import { clearBit, hasBit, setBit } from '../../lanes/subjects/bits.js';
import { grown } from '../../lanes/subjects/grow.js';
import type { Mixer } from '../../mix/mixer.js';
import { absent } from '../../subject/numbers.js';
import type { Subject } from '../../subject/subject.js';
import type { Voice } from '../voice.js';
import { slotOf } from './chain.js';
import { blankOf, patchKeeps } from './held.js';

/**
 * Whether a voice can keep one record for every subject, decided when it is cued. A record holds
 * what a voice knows of one subject; where the voice is over every subject with no stagger, keeps
 * no state, weighs every subject alike and writes only channels with a rest, a subject's record
 * differs from another's only in the weight last given it and in what its patch was last called
 * for it. The voice keeps those by subject number (`weights`, and for a patch that is called,
 * `stamps` and `deltas`) and one record, `everyone`, that `open` points at a subject before a read
 * and `shut` takes back after. About 32 B a subject where a record and its place in the voice's
 * store took about 370 (bench/allocs.mjs on the `swap` row, 2026-10-09). It needs lanes for the
 * numbers. What only shows later (a subject faded out of it alone, a fade at rest, state kept
 * through `setting.keep`) turns it back with `unshare`, and so does playing `shareFrames` frames.
 */
export function shares<I, O>(mix: Mixer<I, O>, voice: Voice<I, O>): boolean {
  const spec = voice.spec;
  const patch = voice.patch;
  return (
    mix.lanes !== null &&
    !mix.projecting &&
    mix.opts.history === undefined &&
    voice.named === null &&
    spec.target === undefined &&
    spec.stagger === undefined &&
    spec.role === undefined &&
    spec.anchor === undefined &&
    spec.from !== 'current' &&
    typeof spec.weight !== 'function' &&
    !patchKeeps(patch) &&
    voice.motion === undefined &&
    voice.owner === null &&
    voice.holding === null &&
    voice.blend === null &&
    !voice.freezesBefore &&
    !voice.beginless &&
    voice.slots.every((s) => {
      const channel = mix.channels[s] as Channel<unknown>;
      return channel.rest !== undefined && numericOf(channel)?.op !== 'last';
    })
  );
}

/**
 * How many frames a voice plays sharing one record before it takes one a subject. Sharing saves a
 * voice cued and gone within a few frames a record per subject, but costs a read more than a record
 * of the subject's own: 0.13 ms a frame for one voice over 10,000 subjects (`glowbase`, teitou,
 * 2026-10-21), against about 2 MB allocated once to stop. Settable for bench/same.mjs.
 */
export let shareFrames = 60;

export function setShareFrames(n: number): void {
  shareFrames = n;
}

/**
 * Turns back each voice that has played `shareFrames` frames sharing one record. Not a keys voice,
 * whose record `open` never points at a subject, so it costs no read more.
 */
export function outgrow<I, O>(mix: Mixer<I, O>): void {
  const sharers = mix.sharers;
  for (let i = sharers.length - 1; i >= 0; i--) {
    const voice = sharers[i] as Voice<I, O>;
    if (voice.built !== null || voice.state === 'pending' || voice.state === 'done') continue;
    if (++voice.shared >= shareFrames) unshare(mix, voice);
  }
}

/**
 * A sharing voice's one record, made when a chain first asks; null where its origin is still
 * ahead, which a record of its own per subject follows as the clock moves, so it shares no more.
 */
export function everyoneOf<I, O>(mix: Mixer<I, O>, voice: Voice<I, O>): Subject<unknown> | null {
  if (voice.everyone !== null) return voice.everyone;
  const since = mix.sinceOf(voice, 0);
  if (!(since <= mix.sampled)) {
    unshare(mix, voice);
    return null;
  }
  const all = blankOf(mix, voice, true, since);
  all.stepped = since;
  voice.everyone = all;
  return all;
}

/** Whether a chain has asked a sharing voice about the subject numbered `slot`. */
export function sighted<I, O>(voice: Voice<I, O>, slot: number): boolean {
  return hasBit(voice.sighted, slot);
}

/** A chain asks a sharing voice about a subject: counted once, as a record of its own would be. */
export function sight<I, O>(voice: Voice<I, O>, slot: number, cap: number): void {
  const bits = voice.sighted;
  if (hasBit(bits, slot)) return;
  voice.sighted = setBit(bits, slot, (cap >>> 5) + 1);
  voice.seen++;
}

/** The weight a sharing voice last gave the subject numbered `slot`, 0 where it gave none. */
export function weightAt<I, O>(voice: Voice<I, O>, slot: number): number {
  const weights = voice.weights;
  return weights !== null && slot >= 0 && slot < weights.length ? (weights[slot] as number) : 0;
}

/** Keeps the weight a sharing voice gave the subject numbered `slot`. */
export function weighAt<I, O>(voice: Voice<I, O>, slot: number, w: number, cap: number): void {
  let weights = voice.weights;
  if (weights === null || slot >= weights.length) {
    if (w === 0) return;
    weights = grown(weights, Math.max(slot + 1, cap));
    voice.weights = weights;
  }
  weights[slot] = w;
}

/** Where a subject's timing numbers sit in `stamps`. */
// biome-ignore lint/suspicious/noConstEnum: inlined by tsc, which builds the package
const enum Stamp {
  SIZE = 5,
  PROBED = 0,
  SEEKS = 1,
  STEPPED = 2,
  DELTA_WEIGHT = 3,
  PROVISIONAL = 4,
}

/** A subject's CPU clock without borrowing or moving the voice's shared record. */
export function clockOf<I, O>(mix: Mixer<I, O>, voice: Voice<I, O>, subject: I) {
  const rec = voice.subjects.get(subject);
  if (rec !== undefined) {
    if (!rec.provisional && voice.bound === null) return rec;
    return {
      probed: readTime(mix, voice, rec, subject, mix.sampled),
      stepped: rec.stepped,
      reaches: rec.reaches,
    };
  }
  const stamps = voice.stamps;
  if (stamps === null) return undefined;
  const slot = slotOf(mix, subject);
  if (slot < 0 || slot * Stamp.SIZE >= stamps.length) return undefined;
  const at = slot * Stamp.SIZE;
  const probed = stamps[at + Stamp.PROBED] as number;
  if (Number.isNaN(probed)) return undefined;
  const stepped = stamps[at + Stamp.STEPPED] as number;
  const provisional = stamps[at + Stamp.PROVISIONAL] === 1;
  return {
    probed: readTime(
      mix,
      voice,
      { probed, stepped, provisional, delay: 0, rebuilt: -1 },
      subject,
      mix.sampled,
    ),
    stepped,
    reaches: true,
  };
}

/**
 * Points a sharing voice's record at the subject numbered `slot` before a read: it holds when the
 * voice's patch was last called for that subject and the delta it gave, as a record of the
 * subject's own would, so the patch is called once a frame for a subject however its probes fall
 * among other subjects'. A keys voice reads no subject, so its record needs no pointing.
 */
export function open<I, O>(voice: Voice<I, O>, rec: Subject<unknown>, slot: number): void {
  if (voice.built !== null) return;
  const stamps = voice.stamps;
  const o = slot * Stamp.SIZE;
  // A subject never read counts its `dt` from the voice's origin, not another subject's last call.
  rec.stepped = rec.since;
  if (stamps === null || slot < 0 || o >= stamps.length) {
    rec.probed = Number.NaN;
    rec.provisional = false;
    rec.seeks = 0;
    rec.delta = null;
    return;
  }
  const at = stamps[o + Stamp.PROBED] as number;
  rec.probed = at;
  rec.provisional = stamps[o + Stamp.PROVISIONAL] === 1;
  rec.seeks = stamps[o + Stamp.SEEKS] as number;
  rec.deltaWeight = stamps[o + Stamp.DELTA_WEIGHT] as number;
  if (!Number.isNaN(at)) rec.stepped = stamps[o + Stamp.STEPPED] as number;
  // A subject never read holds no delta, and its place in `deltas` may never have been written.
  rec.delta = Number.isNaN(at)
    ? null
    : ((voice.deltas as Subject<unknown>['delta'][])[slot] ?? null);
}

// The records reads have open now, innermost last, and beside each the number of the subject it is
// open on: callers give back in `finally`, so it is a stack as deep as reads nest. A WeakSet's add
// and delete cost `swap` a twelfth of its frame.
const borrowed: Subject<unknown>[] = [];
const borrowedSlots: number[] = [];

/** Shares the open record on the same subject and gives another subject its own record. */
export function borrow<I, O>(
  voice: Voice<I, O>,
  template: Subject<unknown>,
  slot: number,
): Subject<unknown> {
  let held = template;
  let opened = false;
  let busy = false;
  for (let i = borrowed.length - 1; i >= 0; i--) {
    const active = borrowed[i] as Subject<unknown>;
    if (active.voice !== voice) continue;
    busy = true;
    if (slot >= 0 && borrowedSlots[i] === slot) {
      held = active;
      opened = true;
      break;
    }
  }
  if (busy) {
    if (!opened) {
      held = { ...template, delta: null, kept: null };
      delete held.keepSpans;
    }
    voice.everyone = held;
  }
  borrowed.push(held);
  borrowedSlots.push(slot);
  if (!opened) open(voice, held, slot);
  return held;
}

export function giveBack<I, O>(
  voice: Voice<I, O>,
  template: Subject<unknown>,
  held: Subject<unknown>,
): void {
  const at = borrowed.lastIndexOf(held);
  if (at === borrowed.length - 1) {
    borrowed.pop();
    borrowedSlots.pop();
  } else if (at >= 0) {
    borrowed.splice(at, 1);
    borrowedSlots.splice(at, 1);
  }
  if (held !== template && voice.everyone === held) voice.everyone = template;
}

/** Takes back what a read left on a sharing voice's record for the subject numbered `slot`. */
export function shut<I, O>(
  voice: Voice<I, O>,
  rec: Subject<unknown>,
  slot: number,
  cap: number,
): void {
  if (voice.built !== null) return;
  let stamps = voice.stamps;
  const o = slot * Stamp.SIZE;
  if (stamps === null || o >= stamps.length) {
    if (Number.isNaN(rec.probed)) return;
    stamps = grown(stamps, Math.max(slot + 1, cap) * Stamp.SIZE, Number.NaN);
    voice.stamps = stamps;
    voice.deltas ??= [];
  }
  stamps[o + Stamp.PROBED] = rec.probed;
  stamps[o + Stamp.PROVISIONAL] = rec.provisional ? 1 : 0;
  stamps[o + Stamp.SEEKS] = rec.seeks;
  stamps[o + Stamp.STEPPED] = rec.stepped;
  stamps[o + Stamp.DELTA_WEIGHT] = rec.deltaWeight ?? Number.NaN;
  (voice.deltas as Subject<unknown>['delta'][])[slot] = rec.delta;
}

/** Makes stale what a sharing voice last read for the subject numbered `slot`, as `touch` asks. */
export function restamp<I, O>(voice: Voice<I, O>, slot: number): void {
  const stamps = voice.stamps;
  const o = slot * Stamp.SIZE;
  if (stamps !== null && slot >= 0 && o < stamps.length) stamps[o + Stamp.SEEKS] = -1;
  // A keys voice's one record holds its one delta.
  if (voice.built !== null && voice.everyone !== null) voice.everyone.seeks = -1;
}

/**
 * The subject numbered `from` is numbered `to` now, a number let go of: what the voice keeps for it
 * moves along, and `from` is left as `unsight` leaves it.
 */
export function resight<I, O>(voice: Voice<I, O>, from: number, to: number, cap: number): void {
  if (sighted(voice, from)) sight(voice, to, cap);
  const w = weightAt(voice, from);
  if (w !== 0 || (voice.weights !== null && to < voice.weights.length)) weighAt(voice, to, w, cap);
  let stamps = voice.stamps;
  const o = from * Stamp.SIZE;
  if (stamps !== null && o < stamps.length) {
    const t = to * Stamp.SIZE;
    if (t >= stamps.length) {
      stamps = grown(stamps, Math.max(to + 1, cap) * Stamp.SIZE, Number.NaN);
      voice.stamps = stamps;
    }
    stamps[t + Stamp.PROBED] = stamps[o + Stamp.PROBED] as number;
    stamps[t + Stamp.PROVISIONAL] = stamps[o + Stamp.PROVISIONAL] as number;
    stamps[t + Stamp.SEEKS] = stamps[o + Stamp.SEEKS] as number;
    stamps[t + Stamp.STEPPED] = stamps[o + Stamp.STEPPED] as number;
    stamps[t + Stamp.DELTA_WEIGHT] = stamps[o + Stamp.DELTA_WEIGHT] as number;
    const deltas = voice.deltas as Subject<unknown>['delta'][];
    deltas[to] = deltas[from] ?? null;
  }
  unsight(voice, from);
}

/** A subject's number was let go of: the next subject to take it is one the voice has not seen. */
export function unsight<I, O>(voice: Voice<I, O>, slot: number): void {
  if (sighted(voice, slot)) {
    clearBit(voice.sighted, slot);
    voice.seen--;
  }
  const weights = voice.weights;
  if (weights !== null && slot < weights.length) weights[slot] = 0;
  const stamps = voice.stamps;
  const o = slot * Stamp.SIZE;
  if (stamps !== null && o < stamps.length) {
    stamps[o + Stamp.PROBED] = Number.NaN;
    stamps[o + Stamp.PROVISIONAL] = 0;
    (voice.deltas as Subject<unknown>['delta'][])[slot] = null;
  }
}

/**
 * Turns a sharing voice back to a record per subject, each made as it is next asked for from what
 * the voice kept for the subject. With `kept`, a call just kept state on its one record, which is
 * open on `keeper`, the subject called for: that subject takes the record as its own. A lane's
 * positions take their own records now, since each held the one.
 */
export function unshare<I, O>(
  mix: Mixer<I, O>,
  voice: Voice<I, O>,
  kept = false,
  keeper?: I,
): void {
  if (!voice.sharing) return;
  voice.sharing = false;
  const all = voice.everyone;
  voice.everyone = null;
  const at = mix.sharers.indexOf(voice);
  if (at >= 0) mix.sharers.splice(at, 1);
  const slot = kept ? slotOf(mix, keeper as I) : -1;
  if (all !== null && kept) {
    adopt(voice, keeper as I, all, slot);
    // A read further out, of another subject, holds a record of its own open: that subject keeps it,
    // with whatever that read goes on to keep on it.
    const lanes = mix.lanes;
    for (let i = borrowed.length - 1; i >= 0; i--) {
      const rec = borrowed[i] as Subject<unknown>;
      const at = borrowedSlots[i] as number;
      if (rec === all || rec.voice !== voice || at < 0 || lanes === null) continue;
      const subject = lanes.subjectAt(at);
      if (subject !== absent && voice.subjects.get(subject) === undefined)
        adopt(voice, subject, rec, at);
    }
  } else if (voice.holder === all) voice.holder = null;
  mix.lanes?.rerecord(voice.id, (subject, s) => mix.held(voice, subject, s));
  // Every chain links it from here on.
  if (voice.state !== 'done') mix.steps.push(voice, ++mix.version);
  mix.unshared = true;
  detour(mix);
  mix.lanes?.refill();
}

/** A subject takes the record a sharing voice had open on it as its own. */
function adopt<I, O>(voice: Voice<I, O>, subject: I, rec: Subject<unknown>, slot: number): void {
  if (slot >= 0) unsight(voice, slot);
  voice.seen++;
  voice.subjects.set(subject, rec);
}

/** Whether the lane has sampled this subject's patch. */
export function probedSlot<I, O>(voice: Voice<I, O>, slot: number): boolean {
  const at = voice.stamps?.[slot * Stamp.SIZE + Stamp.PROBED];
  return at !== undefined && !Number.isNaN(at);
}

/** Whether the chain saw this subject or the lane already sampled it. */
export function hasSample<I, O>(voice: Voice<I, O>, slot: number): boolean {
  if (slot < 0) return false;
  return sighted(voice, slot) || probedSlot(voice, slot);
}

/** Gives a record just made for a subject a sharing voice had seen what the voice kept for it. */
export function inherit<I, O>(voice: Voice<I, O>, held: Subject<unknown>, slot: number): void {
  held.weight = weightAt(voice, slot);
  open(voice, held, slot);
  unsight(voice, slot);
}

/** What the general path calls on a sharing voice, reached through `Lanes`, so a lean bundle leaves it out. */
export const share = {
  shares,
  outgrow,
  everyoneOf,
  sighted,
  sight,
  weightAt,
  weighAt,
  open,
  borrow,
  giveBack,
  shut,
  restamp,
  unsight,
  unshare,
  inherit,
  hasSample,
};

export type Share = typeof share;
