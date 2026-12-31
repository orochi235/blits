import { Store } from '../../history/seek/store.js';
import type { Mixer } from '../../mix/mixer.js';
import { absent } from '../../subject/numbers.js';
import type { Subject } from '../../subject/subject.js';
import type { Voice } from '../voice.js';
import { stub } from './chain.js';

/** The fewest subjects a sync's share of a sweep looks at. */
const FLOOR = 64;
/** The share of the mix's subjects a sync looks at, at least, so a sweep ends within 256 syncs. */
const SHARE = 1 / 256;

/**
 * Where a mix is in going over its chains for voices it has let go of. A chain is linked afresh only
 * when its subject is read, so one the host keeps and stops reading would hold its last voices for
 * as long as it lives.
 */
export class IdleSweep<I> {
  /** Whether a voice was let go of since the sweep under way began, or since the last one ended. */
  again = false;
  /** One past the next number to look at, going down; -1 while no sweep is under way. */
  at = -1;
  /** The rest of the subjects held by value, where no lanes number them. */
  values: Iterator<[I, unknown]> | null = null;
}

/** Goes over the next share of the chains, where a voice was let go of since they were last gone over. */
export function sweepIdle<I, O>(mix: Mixer<I, O>): void {
  const sweep = mix.idleSweep;
  if (sweep.at < 0) {
    if (!sweep.again || mix.projecting) return;
    sweep.again = false;
    if (mix.chained === 0) return;
    sweep.at = numbering(mix)?.size ?? 0;
    sweep.values = mix.lanes === null ? mix.chains.valuesById() : null;
  }
  // A subject given another number meanwhile was just read, so its chain holds only voices still here.
  const numbers = numbering(mix);
  let budget = Math.max(FLOOR, Math.ceil(mix.chained * SHARE));
  if (numbers !== undefined)
    for (; sweep.at > 0 && budget > 0; budget--) {
      const subject = numbers.subject(--sweep.at);
      if (subject !== absent) letGoIn(mix, subject);
    }
  else sweep.at = 0;
  if (sweep.at > 0) return;
  for (; sweep.values !== null && budget > 0; budget--) {
    const next = sweep.values.next();
    if (next.done) sweep.values = null;
    else letGoIn(mix, next.value[0]);
  }
  if (sweep.values === null) sweep.at = -1;
}

/** Begins a sweep afresh at the next sync, as a seek does: the chains it keeps hold voices from before it. */
export function resweep<I, O>(mix: Mixer<I, O>): void {
  const sweep = mix.idleSweep;
  sweep.at = -1;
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
    if (sought || (at.voice as Voice<I, O>).ref.voice === null) {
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
  head.roles = sought ? null : was.roles;
  was.roles = null;
  mix.probes?.move(was, head);
  head.slot = was.slot;
  was.slot = -1;
  mix.chains.set(subject, head);
}
