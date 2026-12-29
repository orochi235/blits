import type { MarkName, Query } from '../../types.js';
import { markOf } from '../marks/marks.js';
import type { Mixer } from '../mix/mixer.js';
import { departedMark, departedMatches } from '../voice/gone/departed.js';
import { none, type Voice } from '../voice/voice.js';
import { writesChannel } from '../voice/writes.js';
import type { Cued, Target } from './anchor.js';
import { matchesCueLayer } from './cue-layer.js';
import { mixTime } from './map.js';
import { nowSoFar } from './now.js';
import { meetsNext } from './pick.js';
import {
  hears,
  mixAt,
  nextAnnouncement,
  nextCutoff,
  nextFrom,
  nextSource,
  priorNext,
} from './resolve.js';
import { hostTime } from './transport/drive.js';
import { markAt } from './transport/pace.js';

/** A side of a placement: its start (`start` or `in`) or its out (`out` or `end`). */
type Side = 'start' | 'out';

/** What a placement check knows of a voice, cued or about to be. */
interface Waiting<I, O> {
  id: number;
  /** The voice itself; null for the one being cued. */
  voice: Voice<I, O> | null;
  spec: Cued<I, O>;
  owner: Voice<I, O> | null;
  mix: Mixer<I, O>;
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
    mix,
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
          mix: m as unknown as Mixer<I, O>,
          writes: v.patch.writes,
          startFixed: v.state !== 'pending' || !v.placing,
          outFixed: v.state === 'fading' || v.state === 'done' || v.outSet,
        });
  // As `timeOf` reads them: a query naming no score looks only in the asker's own mix.
  const forgotten = (
    q: Query,
    score: string | undefined,
    anywhere: boolean,
    mark: MarkName,
    cutoff: number | undefined,
  ) => {
    for (const m of anywhere ? mix.transport.members : [mix])
      for (const d of m.departed.all) {
        if (!departedMatches(d, q, score, anywhere, owner?.id ?? -1)) continue;
        if (cutoff === undefined) return true;
        const at = departedMark(d, mark);
        if (at !== undefined && meetsNext(at, Math.max(cutoff, m.departed.nextFrom))) return true;
      }
    return false;
  };
  const announcesTo = (
    asker: Waiting<I, O>,
    q: Query,
    cutoff: number | undefined,
    retained?: ReturnType<typeof nextAnnouncement>,
  ) => {
    const m = asker.mix;
    return m.announced.filter(
      (a) =>
        hears(
          a,
          q,
          q.score ?? asker.spec.score,
          q.score !== undefined,
          asker.owner === null,
          m.slot,
        ) &&
        m.clock.keeps(a) &&
        (cutoff === undefined ||
          nextSource(retained, a.order, a.slot, true) ||
          Number.isNaN(a.at) ||
          meetsNext(markAt(m.pace, a, m.u), cutoff)),
    );
  };
  // Where a waiting voice's `next` looks from before it has picked: a start already past.
  const startsAt = (p: Waiting<I, O>): number | undefined => {
    if (p.voice !== null) return;
    const at = p.spec.start ?? p.spec.anchor?.start;
    if (typeof at !== 'number') return undefined;
    return p.owner === null ? mixAt(p.mix, hostTime(p.mix.clock, at)) : mixTime(p.owner, at);
  };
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
      if (b !== undefined && typeof b !== 'number' && anchorWaits(p, b, side)) return true;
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
  const anchorWaits = (asker: Waiting<I, O>, a: Target, path: string): boolean => {
    if (a.form === 'all') return a.members.some((m, i) => anchorWaits(asker, m, `${path}.${i}`));
    if (a.form === 'any') return a.members.every((m, i) => anchorWaits(asker, m, `${path}.${i}`));
    const { mark, query } = a;
    const q = typeof query === 'string' ? { name: query } : query;
    const score = q.score ?? asker.spec.score;
    const anywhere = q.score !== undefined;
    const resolver = q.resolver ?? 'last';
    const prior = resolver === 'next' ? priorNext(asker.voice, path) : undefined;
    const cutoff =
      resolver === 'next'
        ? nextCutoff(
            nowSoFar(asker.mix),
            prior,
            prior === undefined && asker.voice !== null
              ? nextFrom(asker.voice, path)
              : startsAt(asker),
          )
        : undefined;
    const announcement = nextAnnouncement(prior);
    const kept =
      announcement !== undefined &&
      asker.mix.clock.keeps(announcement) &&
      !asker.mix.announced.some((a) => a.order === announcement.order);
    const gone =
      typeof prior === 'object' &&
      'from' in prior &&
      prior.order !== undefined &&
      !prior.announced &&
      !voices.some((v) => nextSource(prior, v.id, v.mix.slot, false));
    const met = voices
      .filter(
        (v) =>
          v !== asker &&
          matchesCueLayer(q, v.spec) &&
          v.spec.score === score &&
          (anywhere || (v.owner === asker.owner && v.mix === asker.mix)) &&
          (q.name === undefined || v.spec.name === q.name) &&
          (q.tag === undefined || (v.spec.tags ?? none).includes(q.tag)) &&
          (q.writes === undefined || writesChannel(v.writes, q.writes)),
      )
      .filter((v) => {
        if (cutoff === undefined || v.voice === null || nextSource(prior, v.id, v.mix.slot, false))
          return true;
        const at = markOf(v.mix, v.voice, mark);
        return at === undefined ? v.voice.state !== 'done' : meetsNext(at, cutoff);
      });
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
      !kept &&
      !gone &&
      !forgotten(q, score, anywhere, mark, cutoff) &&
      announcesTo(asker, q, cutoff, announcement).length === 0
    )
      return true;
    if (met.length === 0) return false;
    if (resolver === 'first' || resolver === 'last') {
      const v = met.reduce((p, v) => ((resolver === 'last' ? v.id > p.id : v.id < p.id) ? v : p));
      const hostWins = announcesTo(asker, q, cutoff).some((a) =>
        resolver === 'last' ? a.order > v.id : a.order < v.id,
      );
      return !hostWins && waits(v, sideOf(v, mark));
    }
    // A resolver picking by time takes whichever is known, so one candidate free of the cue frees it.
    if (kept || gone || announcesTo(asker, q, cutoff, announcement).length > 0) return false;
    return met.every((v) => waits(v, sideOf(v, mark)));
  };
  for (const side of ['start', 'out'] as const) {
    from = side;
    done.start.clear();
    done.out.clear();
    if (sideWaits(self, side)) refuse();
  }
}
