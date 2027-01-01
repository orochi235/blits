import { isReference } from '../../history/seek/store.js';
import { insertById } from '../../history/sorted.js';
import { beforeRoleBand } from '../../history/tape/outstanding.js';
import type { Lanes } from '../../lanes/lanes.js';
import type { Mixer } from '../../mix/mixer.js';
import { askIn } from '../../mix/refuse.js';
import { roleKey } from '../../mix/signals/blend.js';
import type { Subject } from '../../subject/subject.js';
import type { Voice } from '../voice.js';
import type { Share } from './everyone.js';
import { wholeRecord } from './record.js';
import { unreached } from './unreached.js';

/** The first record of a subject no live voice reaches, so a probe of it still makes one lookup. */
export function stub(): Subject<unknown> {
  return wholeRecord(null, false, undefined);
}

/**
 * The first of this subject's records, linked through every live voice that reaches it. A voice
 * is asked once, through the record it keeps for the subject anyway; a pending one is linked when
 * it goes live, since `target` is asked on first sight, and sight only comes once a voice plays
 * or freezes before.
 */
export function chain<I, O>(this: Mixer<I, O>, subject: I): Subject<unknown> {
  const was = this.chains.get(subject);
  return was !== undefined && was.version === this.version ? was : this.relink(subject, was);
}

// Apart from `chain`, which stays small enough for V8 to inline where a probe links.
export function relink<I, O>(
  this: Mixer<I, O>,
  subject: I,
  was: Subject<unknown> | undefined,
): Subject<unknown> {
  const lanes = this.lanes;
  if (was !== undefined && this.linking.length > 0 && this.linking.includes(was)) {
    this.linkLent++;
    return was;
  }
  const prior = was;
  const lent = this.linkLent;
  if (was === undefined) {
    // Publish the slot before any reach or state callback can probe this subject again.
    was = this.linkSpare ?? stub();
    this.linkSpare = null;
    was.slot = lanes?.number(subject) ?? -1;
    this.chains.set(subject, was);
    this.chained++;
    if (was.slot >= 0) this.places?.number(subject, was.slot);
    else if (!this.projecting && isReference(subject)) this.numberUnlaned(subject);
  }
  const slot = was.slot;
  const version = this.version;
  const relinks = this.relinks;
  // A chain a seek kept for its number alone links afresh, as a subject first seen does.
  const sought = prior !== undefined && slot >= 0 && lanes?.sought(slot) === true;
  const published = sought ? stub() : was;
  if (sought) {
    published.slot = slot;
    this.chains.set(subject, published);
    this.probes?.move(was, published);
  }
  let first: Subject<unknown> | null | undefined;
  const linking = this.linking;
  const top = this.linkTop;
  linking.push(published);
  try {
    // Where only voices over every subject changed, update those alone.
    first =
      prior === undefined || sought
        ? undefined
        : this.steps.patch(was.voice === null ? null : was, was.version, this, subject, slot);
    if (first === undefined) first = linkAll(this, subject, slot, prior ?? null);
  } catch (e) {
    // A callback threw partway: let go of what this link had gathered, as `linkAll` would have.
    for (let i = top; i < this.linkTop; i++) {
      this.linkHeld[i] = null;
      this.linkVoices[i] = null;
    }
    if (sought) {
      this.probes?.move(published, was);
      this.chains.set(subject, was);
    }
    throw e;
  } finally {
    linking.pop();
    this.linkTop = top;
  }
  if (sought) lanes?.renew(slot, subject);
  const head = first ?? (published.voice === null ? published : stub());
  if (sought && head !== published) this.probes?.move(published, head);
  head.version = version === this.version && relinks === this.relinks ? version : Number.NaN;
  const bands = was?.roles;
  if (!sought && bands !== undefined && bands !== null && bands.size > 0) {
    const live = new Set(this.cued.filter((voice) => voice.state !== 'done').map(roleKey));
    for (const key of bands.keys())
      if (!live.has(key)) {
        beforeRoleBand(this, subject, bands);
        bands.delete(key);
      }
  }
  if (was !== undefined && was !== head) {
    if (!sought) head.roles = was.roles;
    else if (was.roles !== null) beforeRoleBand(this, subject, was.roles);
    was.roles = null;
    this.probes?.move(was, head);
    was.slot = -1;
    // Untouched since `stub` made it, unless a callback was handed it.
    if (prior === undefined && this.linkLent === lent) this.linkSpare = was;
  }
  head.slot = slot;
  if (was !== head) this.chains.set(subject, head);
  return head;
}

/**
 * The subject's chain as last linked; undefined where it has none, as for a chain a seek kept only
 * for its number and not linked since, whose records are those from before the seek.
 */
export function headOf<I, O>(mix: Mixer<I, O>, subject: I): Subject<unknown> | undefined {
  const head = mix.chains.get(subject);
  return head !== undefined && head.slot >= 0 && mix.lanes?.sought(head.slot) === true
    ? undefined
    : head;
}

/** The number lanes give a subject by its chain as last linked, or -1 where it has none. */
export function slotOf<I, O>(mix: Mixer<I, O>, subject: I): number {
  return headOf(mix, subject)?.slot ?? -1;
}

/**
 * A subject's chain linked afresh through every voice that reaches it, in voice order; `was` is its
 * chain as last linked, whose records each voice's store is asked whether it still holds.
 */
function linkAll<I, O>(
  mix: Mixer<I, O>,
  subject: I,
  slot: number,
  was: Subject<unknown> | null,
): Subject<unknown> | null {
  const linked = mix.linkHeld;
  const voices = mix.linkVoices;
  const base = mix.linkTop;
  let old = was;
  const named = mix.naming === 0 ? undefined : mix.named.get(subject);
  let j = 0;
  const general = mix.general;
  for (let i = 0; i <= general.length; i++) {
    const voice = i < general.length ? (general[i] as Voice<I, O>) : null;
    // The voices naming the subject that come before this one, then this one.
    for (;;) {
      const mine = named !== undefined && j < named.length ? (named[j] as Voice<I, O>) : null;
      const next = mine !== null && (voice === null || mine.id < voice.id) ? mine : voice;
      if (next === null) break;
      if (next === mine) j++;
      while (
        old !== null &&
        (old.voice as Voice<I, O> | null)?.id !== undefined &&
        (old.voice as Voice<I, O>).id < next.id
      ) {
        old = old.next;
      }
      // Taken before linking, which writes over `next`.
      const guess = old !== null && old.voice === next ? old : null;
      if (guess !== null) old = guess.next;
      const held = mix.linkable(next, subject, slot, guess);
      if (held !== null) {
        const at = mix.linkTop++;
        linked[at] = held;
        voices[at] = next;
      }
      if (next === voice) break;
    }
  }
  // No callback can fail after this point. Replace the chain only once all its records are known.
  while (was !== null) {
    const detached = was;
    was = was.next;
    detached.next = null;
  }
  const end = mix.linkTop;
  const first = end > base ? (linked[base] as Subject<unknown>) : null;
  for (let i = base; i < end; i++) {
    const held = linked[i] as Subject<unknown>;
    held.voice = voices[i] as Voice<I, O>;
    held.next = i + 1 < end ? (linked[i + 1] as Subject<unknown>) : null;
    linked[i] = null;
    voices[i] = null;
  }
  mix.linkTop = base;
  return first;
}

/** A voice's record for a subject where its chain links it: the voice plays or freezes, and reaches it. */
export function linkable<I, O>(
  this: Mixer<I, O>,
  voice: Voice<I, O>,
  subject: I,
  slot: number,
  guess: Subject<unknown> | null = null,
): Subject<unknown> | null {
  if (!voice.linked) return null;
  // A voice sharing one record is in no chain: a fold takes it from `sharers` at its place.
  if (voice.sharing && (this.share as Share).everyoneOf(this, voice) !== null) {
    // A projection numbers no subject, and keeps nothing by subject.
    if (slot >= 0) (this.share as Share).sight(voice, slot, (this.lanes as Lanes<I, O>).cap);
    return null;
  }
  const held = this.held(voice, subject, slot, guess);
  return held.reaches ? held : null;
}

/** Whether a voice reaches a subject by what its spec says: the subjects it names, or its `target`. */
export function aims<I, O>(this: Mixer<I, O>, voice: Voice<I, O>, subject: I): boolean {
  if (voice.parted?.has(subject)) return false;
  const held = voice.subjects.get(subject) as Subject<unknown> | undefined;
  if (held !== undefined) return held.reaches;
  return !unreached(voice, slotOf(this, subject)) && aimsAt(this, voice, subject, this.sampled);
}

/** As `aims` at mix time `now`, counting a subject as faded out only by frame `seq`. */
export function aimsAt<I, O>(
  mix: Mixer<I, O>,
  voice: Voice<I, O>,
  subject: I,
  now: number,
  seq = Number.POSITIVE_INFINITY,
): boolean {
  // A read back to before a subject left still finds it reached.
  const left = voice.parted?.get(subject);
  if (left !== undefined && !(now < left.at) && left.seq <= seq) return false;
  if (voice.named !== null) return voice.named.has(subject);
  if (!voice.spec.target) return true;
  const a = voice.asked;
  if (a !== null) {
    const r = a.reaches(subject);
    if (r !== undefined) return r;
  }
  return askIn(mix, voice.spec.target, subject);
}

/**
 * The record a voice has of a subject now, as a seek or a read back to mix time `now` and frame
 * `seq` takes it: none where it says only that the voice does not reach a subject it reached
 * then, before the subject faded out of it. The subject had no record then, and is met afresh.
 */
export function heldAt<I, O>(
  voice: Voice<I, O>,
  subject: I,
  held: Subject<unknown> | undefined,
  now: number,
  seq: number,
): Subject<unknown> | undefined {
  if (held === undefined || held.reaches) return held;
  if (held.metSeq >= 0) return held.metSeq <= seq ? held : undefined;
  const left = voice.parted?.get(subject);
  return left !== undefined && !(now < left.at) && left.seq <= seq ? held : undefined;
}

/**
 * A voice joined or left the list, or started or stopped waiting: the chains it is linked into
 * are relinked, every subject's for a voice over all of them and only its own for one naming
 * its subjects, and lanes take it on or off.
 */
export function changed<I, O>(mix: Mixer<I, O>, voice: Voice<I, O>): void {
  // An owner is in no chain and on no lane; what it changes in its children, a fill reads afresh.
  if (voice.holding !== null) {
    mix.lanes?.refill();
    return;
  }
  mix.lanes?.touch(voice);
  if (voice.named === null) {
    mix.steps.push(voice, ++mix.version, voice.state === 'done');
    return;
  }
  // A mix that never linked a chain, as the gpu engine's need not, has none to make stale.
  if (mix.chained > 0)
    for (const subject of voice.named.list) {
      const head = headOf(mix, subject);
      if (head !== undefined) unlink(mix, head);
    }
  mix.relinks++;
}

/**
 * Makes one subject's chain stale, to be linked again at its next read, and counts it in `relinks`,
 * which its number is stamped with for `pull`.
 */
export function unlink<I, O>(mix: Mixer<I, O>, head: Subject<unknown>): void {
  head.version = Number.NaN;
  const at = ++mix.relinks;
  if (head.slot >= 0 && mix.lanes !== null) mix.lanes.unlinked[head.slot] = at;
}

/** Files a voice under each subject it names, or among the voices that name none. */
export function index<I, O>(mix: Mixer<I, O>, voice: Voice<I, O>): void {
  if (voice.holding !== null) return;
  if (voice.named === null) {
    mix.general.push(voice);
    if (voice.sharing) insertById(mix.sharers, voice);
    return;
  }
  mix.naming++;
  mix.named.file(voice);
}

export function unindex<I, O>(mix: Mixer<I, O>, voice: Voice<I, O>): void {
  mix.naming--;
  mix.named.unfile(voice);
}
