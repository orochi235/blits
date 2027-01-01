import { Store } from '../../history/seek/store.js';
import { beforeRoleBand } from '../../history/tape/outstanding.js';
import type { Mixer } from '../../mix/mixer.js';
import { absent } from '../../subject/numbers.js';
import type { Subject } from '../../subject/subject.js';
import type { Voice } from '../voice.js';
import { stub } from './chain.js';

/** The fewest entries a sync's share of a sweep looks at. */
const FLOOR = 64;
/** The share of a sweep's entries a sync looks at, at least, so one ends within 256 syncs. */
const SHARE = 1 / 256;

/**
 * Where a mix is in going over its chains for voices it has let go of. A chain is linked afresh only
 * when its subject is read, so one the host keeps and stops reading would hold its last voices for
 * as long as it lives. A sweep covers what stood as it began: anything linked since holds only voices
 * still here, or let go of since, which asks for another.
 */
export class IdleSweep<I> {
  /** Whether a voice was let go of since the sweep under way began, or since the last one ended. */
  again = false;
  /** How many entries each sync looks at; 0 while no sweep is under way. */
  share = 0;
  /** One past the next subject number to look at, going down. */
  at = 0;
  /** One past the next of the heads `pull` remembers to look at, going down. */
  pulled = 0;
  /** The subjects held by value, where no lanes number them, and how many are left to look at. */
  values: Iterator<[I, unknown]> | null = null;
  left = 0;
}

/** Goes over the next share of the chains, where a voice was let go of since they were last gone over. */
export function sweepIdle<I, O>(mix: Mixer<I, O>): void {
  const sweep = mix.idleSweep;
  if (sweep.share === 0) {
    if (!sweep.again || mix.projecting) return;
    sweep.again = false;
    if (mix.chained === 0 && mix.pulledHeads.length === 0) return;
    sweep.at = numbering(mix)?.size ?? 0;
    sweep.pulled = mix.pulledHeads.length;
    // Counted now: a `Map`'s iterator goes on to keys added since, and a host adding them faster than
    // a share would keep the sweep from ever ending.
    sweep.left = mix.lanes === null ? mix.chains.countById : 0;
    sweep.values = sweep.left > 0 ? mix.chains.valuesById() : null;
    sweep.share = Math.max(FLOOR, Math.ceil((sweep.at + sweep.pulled + sweep.left) * SHARE));
  }
  let budget = sweep.share;
  // A subject given another number meanwhile was just read, so its chain holds only voices still here.
  const numbers = numbering(mix);
  for (; sweep.at > 0 && budget > 0; budget--) {
    const subject = numbers?.subject(--sweep.at) ?? absent;
    if (subject !== absent) letGoIn(mix, subject);
  }
  const heads = mix.pulledHeads;
  for (; sweep.pulled > 0 && budget > 0; budget--) {
    const n = --sweep.pulled;
    const head = heads[n];
    // One detached from its chain by a relink, which no chain leads to.
    if (head !== undefined && head.version !== mix.version && letGo(mix, head))
      heads[n] = undefined;
  }
  for (; sweep.left > 0 && budget > 0; budget--) {
    const next = sweep.values?.next();
    sweep.left--;
    if (next === undefined || next.done) sweep.left = 0;
    else letGoIn(mix, next.value[0]);
  }
  if (sweep.at > 0 || sweep.pulled > 0 || sweep.left > 0) return;
  sweep.values = null;
  sweep.share = 0;
}

/**
 * Whether the mix has let go of the voice a record is of, and a frame's reads have gone by since the
 * voice ended. A subject read each frame is linked without the voice by then: taking its chain apart
 * just before that read cost `swap` 5% (2026-12-30). One that ended too lately asks for another sweep.
 */
function letGo<I, O>(mix: Mixer<I, O>, held: Subject<unknown>): boolean {
  const voice = held.voice as Voice<I, O> | null;
  if (voice === null || voice.ref.voice !== null) return false;
  // Infinity where a seek undid its end.
  const { doneSeq } = voice;
  if (doneSeq === Number.POSITIVE_INFINITY || doneSeq < mix.transport.seq - 1) return true;
  mix.idleSweep.again = true;
  return false;
}

/** Begins a sweep afresh at the next sync, as a seek does: the chains it keeps hold voices from before it. */
export function resweep<I, O>(mix: Mixer<I, O>): void {
  const sweep = mix.idleSweep;
  sweep.share = 0;
  sweep.values = null;
  sweep.again = true;
}

/**
 * Lets go of every chain, where no lanes number the subjects, taking each apart first: a voice still
 * here keeps its record, whose `next` would hold the voices after it from before the seek.
 */
export function unchain<I, O>(mix: Mixer<I, O>): void {
  const { chains } = mix;
  const cut = (head: Subject<unknown> | undefined) => {
    for (let at = head ?? null; at !== null; ) {
      const next: Subject<unknown> | null = at.next;
      at.next = null;
      at = next;
    }
  };
  for (const [, head] of chains.valuesById()) cut(head);
  for (const subject of mix.unnumbered ?? []) cut(chains.get(subject));
  mix.chains = new Store();
  mix.chained = 0;
}

/** The numbers of the mix's subjects: all of them on lanes, and without, those that are objects. */
function numbering<I, O>(mix: Mixer<I, O>) {
  return mix.lanes !== null ? mix.lanes.numbers : mix.unnumbered?.numbering;
}

/** Takes the records of voices the mix has let go of out of a subject's chain. */
function letGoIn<I, O>(mix: Mixer<I, O>, subject: I): void {
  const was = mix.chains.get(subject);
  // A stub holds none, and a chain linked since the last change holds only voices still here.
  if (was === undefined || was.voice === null || mix.linking.includes(was)) return;
  // A chain a seek kept for its number alone is read by nothing.
  const sought = was.slot >= 0 && mix.lanes?.sought(was.slot) === true;
  if (!sought && was.version === mix.version) return;
  let first: Subject<unknown> | null = null;
  let last: Subject<unknown> | null = null;
  for (let at: Subject<unknown> | null = was; at !== null; ) {
    const next: Subject<unknown> | null = at.next;
    if (sought || letGo(mix, at)) {
      // Cleared, as `pull` may still remember the head.
      at.voice = null;
      at.next = null;
    } else {
      if (last === null) first = at;
      else last.next = at;
      last = at;
    }
    at = next;
  }
  if (last !== null) last.next = null;
  if (first === was) return;
  // As `relink` hands a chain to another first record.
  const head = first ?? stub();
  head.version = was.version;
  if (sought && was.roles !== null) beforeRoleBand(mix, subject, was.roles);
  head.roles = sought ? null : was.roles;
  was.roles = null;
  mix.probes?.move(was, head);
  head.slot = was.slot;
  was.slot = -1;
  mix.chains.set(subject, head);
}
