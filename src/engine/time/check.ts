import type { MarkName, Query } from '../../types.js';
import type { Mixer } from '../mix/mixer.js';
import { departedMatches } from '../voice/gone/departed.js';
import { none, type Voice } from '../voice/voice.js';
import { writesChannel } from '../voice/writes.js';
import type { Cued, Target } from './anchor.js';
import { matchesCueLayer } from './cue-layer.js';
import { hears } from './resolve.js';

/** A side of a placement: its start (`start` or `in`) or its out (`out` or `end`). */
type Side = 'start' | 'out';

/** What a placement check knows of a voice, cued or about to be. */
interface Waiting<I, O> {
  id: number;
  /** The voice itself; null for the one being cued. */
  voice: Voice<I, O> | null;
  spec: Cued<I, O>;
  owner: Voice<I, O> | null;
  slot: number;
  writes: readonly unknown[];
  /** Whether no anchor moves its start any more, or its out. */
  startFixed: boolean;
  outFixed: boolean;
}

/**
 * Refuses a placement that waits on itself. `pending` are voices about to be cued before this one,
 * on the same owner, counted as if cued already.
 */
export function checkPlacement<I, O>(
  mix: Mixer<I, O>,
  spec: Cued<I, O>,
  owner: Voice<I, O> | null,
  pending: readonly Cued<I, O>[] = [],
): void {
  const placed = (s: Cued<I, O>, i: number): Waiting<I, O> => ({
    id: mix.nextId + i,
    voice: null,
    spec: s,
    owner,
    slot: mix.slot,
    writes: s.patch?.writes ?? none,
    startFixed: false,
    outFixed: false,
  });
  const self = placed(spec, pending.length);
  const voices: Waiting<I, O>[] = [self, ...pending.map(placed)];
  for (const m of mix.transport.members)
    for (const list of [m.gone, m.cued] as Voice<I, O>[][])
      for (const v of list)
        voices.push({
          id: v.id,
          voice: v,
          spec: v.spec,
          owner: v.owner,
          slot: m.slot,
          writes: v.patch.writes,
          startFixed: v.state !== 'pending' || !v.placing,
          outFixed: v.state === 'fading' || v.state === 'done' || v.outSet,
        });
  // As `timeOf` reads them: a query naming no score looks only in the asker's own mix.
  const forgotten = (q: Query, score: string | undefined, anywhere: boolean) => {
    for (const m of anywhere ? mix.transport.members : [mix])
      for (const d of m.departed.all)
        if (departedMatches(d, q, score, anywhere, owner?.id ?? -1)) return true;
    return false;
  };
  const announcesTo = (asker: Waiting<I, O>, q: Query) =>
    mix.announced.filter(
      (a) =>
        hears(
          a,
          q,
          q.score ?? asker.spec.score,
          q.score !== undefined,
          asker.owner === null,
          asker.slot,
        ) && mix.clock.keeps(a),
    );
  const refuse = (): never => {
    throw new Error(`blits: ${spec.name ?? 'a voice'}'s placement waits on itself`);
  };
  // Whether placing `p`'s side waits on the side of the voice being cued that `from` names, so it
  // can never be placed. A join of all waits where any member does; a join of any, or a query
  // picking by time among several voices, only where every one does.
  let from: Side = 'start';
  const done = { start: new Map<Waiting<I, O>, boolean>(), out: new Map<Waiting<I, O>, boolean>() };
  const waits = (p: Waiting<I, O>, side: Side): boolean => {
    if (p === self && side === from) return true;
    const known = done[side].get(p);
    if (known !== undefined) return known;
    // A loop that does not pass through the voice being cued is not this cue's to refuse.
    done[side].set(p, false);
    const w = sideWaits(p, side);
    done[side].set(p, w);
    return w;
  };
  const sideWaits = (p: Waiting<I, O>, side: Side): boolean => {
    if (side === 'start' ? p.startFixed : p.outFixed) return false;
    const a = p.spec.anchor;
    const by = side === 'start' ? [a?.start, a?.in] : [a?.out, a?.end];
    if (side === 'out' && waits(p, 'start')) return true;
    for (const b of by)
      if (b !== undefined && typeof b !== 'number' && anchorWaits(p, b)) return true;
    // A plain owner with no out of its own ends with its last child.
    if (side === 'out' && by.every((b) => b === undefined) && holds(p))
      for (const c of voices)
        if (c.owner !== null && c.owner === p.voice && waits(c, 'out')) return true;
    return false;
  };
  const holds = (p: Waiting<I, O>): boolean =>
    p.voice !== null && p.voice.holding !== null && p.voice.fitting === null;
  // Where the marks a query asks for are fixed: a voice's start, in and inner marks by its start's
  // anchors, its out and end by its out's anchors and its start; its coast by its start's, or a
  // plain owner's by its children's.
  const sideOf = (v: Waiting<I, O>, mark: MarkName): Side =>
    mark === 'out' || mark === 'end' || (mark === 'coast' && holds(v)) ? 'out' : 'start';
  const anchorWaits = (asker: Waiting<I, O>, a: Target): boolean => {
    if (a.form === 'all') return a.members.some((m) => anchorWaits(asker, m));
    if (a.form === 'any')
      return a.members.length > 0 && a.members.every((m) => anchorWaits(asker, m));
    const { mark, query } = a;
    const q = typeof query === 'string' ? { name: query } : query;
    const score = q.score ?? asker.spec.score;
    const anywhere = q.score !== undefined;
    const met = voices.filter(
      (v) =>
        v !== asker &&
        matchesCueLayer(q, v.spec) &&
        v.spec.score === score &&
        (anywhere || (v.owner === asker.owner && v.slot === asker.slot)) &&
        (q.name === undefined || v.spec.name === q.name) &&
        (q.tag === undefined || (v.spec.tags ?? none).includes(q.tag)) &&
        (q.writes === undefined || writesChannel(v.writes, q.writes)),
    );
    // Only a query it would answer itself, with no other voice or mark under it to follow, is a
    // voice waiting on itself. One that left and was forgotten still answers, as `timeOf` reads it.
    if (
      asker === self &&
      met.length === 0 &&
      q.name !== undefined &&
      q.name === spec.name &&
      (q.tag === undefined || (spec.tags ?? none).includes(q.tag)) &&
      (q.writes === undefined || writesChannel(self.writes, q.writes)) &&
      score === spec.score &&
      !forgotten(q, score, anywhere) &&
      announcesTo(asker, q).length === 0
    )
      return true;
    if (met.length === 0) return false;
    const resolver = q.resolver ?? 'last';
    if (resolver === 'first' || resolver === 'last') {
      const v = met.reduce((p, v) => ((resolver === 'last' ? v.id > p.id : v.id < p.id) ? v : p));
      const hostWins = announcesTo(asker, q).some((a) =>
        resolver === 'last' ? a.order > v.id : a.order < v.id,
      );
      return !hostWins && waits(v, sideOf(v, mark));
    }
    // A resolver picking by time takes whichever is known, so one candidate free of the cue frees it.
    if (announcesTo(asker, q).length > 0) return false;
    return met.every((v) => waits(v, sideOf(v, mark)));
  };
  for (const side of ['start', 'out'] as const) {
    from = side;
    done.start.clear();
    done.out.clear();
    if (sideWaits(self, side)) refuse();
  }
}
