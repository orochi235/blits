import type { Anchor, MarkName, Placement, Query, VoiceSpec } from '../../types.js';
import type { Mixer } from '../mix/mixer.js';
import { departedMatches } from '../voice/gone/departed.js';
import { none, type Voice } from '../voice/voice.js';
import { matchesCueLayer } from './cue-layer.js';
import { hears } from './resolve.js';

/** A side of a placement: its start (`start` or `in`) or its out (`out` or `end`). */
type Side = 'start' | 'out';

/** What a placement check knows of a voice, cued or about to be. */
interface Placed<I, O> {
  id: number;
  /** The voice itself; null for the one being cued. */
  voice: Voice<I, O> | null;
  spec: VoiceSpec<I, O>;
  owner: Voice<I, O> | null;
  slot: number;
  writes: readonly unknown[];
  /** Whether no anchor moves its start any more, or its out. */
  startFixed: boolean;
  outFixed: boolean;
}

/**
 * Refuses a placement that names a mark twice on one side, or that waits on itself. `pending`
 * are voices about to be cued before this one, on the same owner, counted as if cued already.
 */
export function checkPlacement<I, O>(
  mix: Mixer<I, O>,
  spec: VoiceSpec<I, O>,
  anchor: Placement,
  owner: Voice<I, O> | null,
  pending: readonly VoiceSpec<I, O>[] = [],
): void {
  if (anchor.start !== undefined && anchor.in !== undefined)
    throw new Error('blits: a placement anchors start or in, not both');
  if (anchor.out !== undefined && anchor.end !== undefined)
    throw new Error('blits: a placement anchors out or end, not both');
  if (spec.start !== undefined && (anchor.start !== undefined || anchor.in !== undefined))
    throw new Error('blits: a voice takes start or an anchored start, not both');
  const offsets = (side: string, a: Anchor): void => {
    if (a.all !== undefined) for (const m of a.all) offsets(side, m);
    else if (a.any !== undefined) for (const m of a.any) offsets(side, m);
    else if (a.by !== undefined && !Number.isFinite(a.by))
      throw new RangeError(`blits: a placement's ${side} is offset by a finite ms, not ${a.by}`);
  };
  for (const side of ['start', 'in', 'out', 'end'] as const) {
    const a = anchor[side];
    if (Number.isNaN(a))
      throw new RangeError(`blits: a placement's ${side} is a time in ms or an anchor, not NaN`);
    if (typeof a === 'object') offsets(side, a);
  }
  const placed = (s: VoiceSpec<I, O>, i: number): Placed<I, O> => ({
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
  const voices: Placed<I, O>[] = [self, ...pending.map(placed)];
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
  const announcesTo = (asker: Placed<I, O>, q: Query) =>
    mix.announced.filter((a) =>
      hears(
        a,
        q,
        q.score ?? asker.spec.score,
        q.score !== undefined,
        asker.owner === null,
        asker.slot,
      ),
    );
  const refuse = (): never => {
    throw new Error(`blits: ${spec.name ?? 'a voice'}'s placement waits on itself`);
  };
  // Whether placing `p`'s side waits on the side of the voice being cued that `from` names, so it
  // can never be placed. A join of all waits where any member does; a join of any, or a query
  // picking by time among several voices, only where every one does.
  let from: Side = 'start';
  const done = { start: new Map<Placed<I, O>, boolean>(), out: new Map<Placed<I, O>, boolean>() };
  const waits = (p: Placed<I, O>, side: Side): boolean => {
    if (p === self && side === from) return true;
    const known = done[side].get(p);
    if (known !== undefined) return known;
    // A loop that does not pass through the voice being cued is not this cue's to refuse.
    done[side].set(p, false);
    const w = sideWaits(p, side);
    done[side].set(p, w);
    return w;
  };
  const sideWaits = (p: Placed<I, O>, side: Side): boolean => {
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
  const holds = (p: Placed<I, O>): boolean =>
    p.voice !== null && p.voice.holding !== null && p.voice.fitting === null;
  // Where the marks a query asks for are fixed: a voice's start, in and inner marks by its start's
  // anchors, its out and end by its out's anchors and its start; its coast by its start's, or a
  // plain owner's by its children's.
  const sideOf = (v: Placed<I, O>, mark: MarkName): Side =>
    mark === 'out' || mark === 'end' || (mark === 'coast' && holds(v)) ? 'out' : 'start';
  const anchorWaits = (asker: Placed<I, O>, a: Anchor): boolean => {
    if (a.all !== undefined) return a.all.some((m) => anchorWaits(asker, m));
    if (a.any !== undefined) return a.any.length > 0 && a.any.every((m) => anchorWaits(asker, m));
    const given =
      a.of !== undefined
        ? a.of
        : a.after !== undefined
          ? a.after
          : a.with !== undefined
            ? a.with
            : a.before;
    const mark = a.of !== undefined ? a.mark : a.after !== undefined ? 'end' : 'start';
    const q = typeof given === 'string' ? { name: given } : given;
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
        (q.writes === undefined || (v.writes as readonly unknown[]).includes(q.writes)),
    );
    // Only a query it would answer itself, with no other voice or mark under it to follow, is a
    // voice waiting on itself. One that left and was forgotten still answers, as `timeOf` reads it.
    if (
      asker === self &&
      met.length === 0 &&
      q.name !== undefined &&
      q.name === spec.name &&
      (q.tag === undefined || (spec.tags ?? none).includes(q.tag)) &&
      (q.writes === undefined || (self.writes as readonly unknown[]).includes(q.writes)) &&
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
