import type { Anchor, Placement, Query, VoiceSpec } from '../../types.js';
import { warnOnce } from '../../warn.js';
import { noted } from '../history/history.js';
import type { Mixer } from '../mix/mixer.js';
import { departedMatches } from '../voice/gone/departed.js';
import { reorigin } from '../voice/records/held.js';
import { none, type Voice } from '../voice/voice.js';
import { fadeMsFor, same } from './clock.js';
import { mixTime, ownerReading } from './owner.js';
import { mixAt, resolve } from './resolve.js';
import { refloor } from './spans.js';

/** A voice's start as mix time. */
export function startOf<I, O>(voice: Voice<I, O>): number {
  return voice.owner === null ? voice.start : mixTime(voice.owner, voice.start);
}

export function pin<I, O>(mix: Mixer<I, O>, voice: Voice<I, O>, u: number): void {
  mix.pins ??= new Map();
  mix.pins.set(voice, u);
  voice.pinned = u;
}

/** Puts each pending voice's start, given in host time, where the mix's rate now puts it. */
export function repin<I, O>(mix: Mixer<I, O>): void {
  const pins = mix.pins as Map<Voice<I, O>, number>;
  for (const [voice, u] of pins) {
    if (voice.state !== 'pending') pins.delete(voice);
    else startAt(mix, voice, mixAt(mix, u));
  }
}

/** Moves a pending voice's start, its clock with it; false where it is already there. */
export function startAt<I, O>(mix: Mixer<I, O>, voice: Voice<I, O>, start: number): boolean {
  if (start === voice.start) return false;
  voice.start = start;
  voice.anchorNow = start;
  voice.clocks = null;
  // A clock moved outright, as a seek moves it: what a record computed at this mix time is stale.
  voice.seeks++;
  reorigin(mix, voice, mix.now);
  noted(mix, voice);
  return true;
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
    if ('all' in a) for (const m of a.all) offsets(side, m);
    else if ('any' in a) for (const m of a.any) offsets(side, m);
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
    spec: s,
    owner,
    slot: mix.slot,
    writes: s.patch?.writes ?? none,
  });
  const self = placed(spec, pending.length);
  const voices: Placed<I, O>[] = [self, ...pending.map(placed)];
  for (const m of mix.transport.members)
    for (const list of [m.gone, m.cued] as Voice<I, O>[][])
      for (const v of list)
        voices.push({
          id: v.id,
          spec: v.spec,
          owner: v.owner,
          slot: m.slot,
          writes: v.patch.writes,
        });
  const forgotten = (
    q: Query,
    score: string | undefined,
    anywhere: boolean,
    asker: Placed<I, O>,
  ) => {
    for (const m of mix.transport.members)
      for (const d of m.departed.all)
        if (departedMatches(d, q, score, anywhere, asker.owner?.id ?? -1)) return true;
    return false;
  };
  const refuse = (): never => {
    throw new Error(`blits: ${spec.name ?? 'a voice'}'s placement waits on itself`);
  };
  // Where the marks a query asks for are fixed: a voice's start, in, coast and inner marks by its
  // start's anchors, its out and end by its out's anchors and its start.
  const targets = (asker: Placed<I, O>, a: Anchor): Wait<I, O>[] => {
    if ('all' in a) return a.all.flatMap((m) => targets(asker, m));
    if ('any' in a) return a.any.flatMap((m) => targets(asker, m));
    const given = 'of' in a ? a.of : 'after' in a ? a.after : 'with' in a ? a.with : a.before;
    const mark = 'of' in a ? a.mark : 'after' in a ? 'end' : 'start';
    const q = typeof given === 'string' ? { name: given } : given;
    const score = q.score ?? asker.spec.score;
    const anywhere = q.score !== undefined;
    const met = voices.filter(
      (v) =>
        v !== asker &&
        v.spec.score === score &&
        (anywhere || (v.owner === asker.owner && v.slot === asker.slot)) &&
        (q.name === undefined || v.spec.name === q.name) &&
        (q.tag === undefined || (v.spec.tags ?? none).includes(q.tag)) &&
        (q.writes === undefined || (v.writes as readonly unknown[]).includes(q.writes)),
    );
    // Only its own name, with no other voice under it to follow, is a voice waiting on itself. One
    // that left and was forgotten still answers, as `timeOf` reads it.
    if (asker === self && met.length === 0 && q.name !== undefined && q.name === spec.name)
      if (score === spec.score && !forgotten(q, score, anywhere, asker)) refuse();
    const resolver = q.resolver ?? 'last';
    const picked =
      met.length > 1 && (resolver === 'first' || resolver === 'last')
        ? [met.reduce((p, v) => ((resolver === 'last' ? v.id > p.id : v.id < p.id) ? v : p))]
        : met;
    const side: Side = mark === 'out' || mark === 'end' ? 'out' : 'start';
    return picked.map((v) => ({ voice: v, side }));
  };
  const waitsOf = (p: Placed<I, O>, side: Side): Wait<I, O>[] => {
    const a = p.spec.anchor;
    const by = side === 'start' ? [a?.start, a?.in] : [a?.out, a?.end];
    const out: Wait<I, O>[] = side === 'out' ? [{ voice: p, side: 'start' }] : [];
    for (const b of by) if (b !== undefined && typeof b !== 'number') out.push(...targets(p, b));
    return out;
  };
  for (const from of ['start', 'out'] as const) {
    const seen = { start: new Set<Placed<I, O>>(), out: new Set<Placed<I, O>>() };
    const stack = waitsOf(self, from);
    while (stack.length > 0) {
      const { voice, side } = stack.pop() as Wait<I, O>;
      if (voice === self && side === from) refuse();
      if (seen[side].has(voice)) continue;
      seen[side].add(voice);
      stack.push(...waitsOf(voice, side));
    }
  }
}

/** A side of a placement: its start (`start` or `in`) or its out (`out` or `end`). */
type Side = 'start' | 'out';

/** What a placement check knows of a voice, cued or about to be. */
interface Placed<I, O> {
  id: number;
  spec: VoiceSpec<I, O>;
  owner: Voice<I, O> | null;
  slot: number;
  writes: readonly unknown[];
}

/** A side of a voice's placement that another waits on. */
interface Wait<I, O> {
  voice: Placed<I, O>;
  side: Side;
}

/**
 * Fixes every anchored voice's start and out from what its anchors answer now. A start is fixed
 * while the voice waits and an out until its fade begins; a target that has left keeps the time it
 * last gave. Repeated so a chain of anchors settles in one sync.
 */
export function place<I, O>(mix: Mixer<I, O>): void {
  for (let round = 0; round <= mix.cued.length; round++) {
    let moved = false;
    for (const voice of mix.cued) {
      const anchor = voice.spec.anchor;
      if (anchor === undefined || voice.state === 'done') continue;
      if (voice.placing && voice.state === 'pending') {
        const by = anchor.start ?? anchor.in;
        const t = by === undefined ? undefined : resolve(mix, by, voice);
        if (t !== undefined) {
          const o = voice.owner;
          const fadeIn = fadeMsFor(mix, voice.fade.in ?? 0);
          const start =
            anchor.start !== undefined
              ? t
              : o === null
                ? t - fadeIn
                : ownerReading(o, mixTime(o, t) - fadeIn);
          if (Number.isFinite(start) && startAt(mix, voice, start)) moved = true;
        }
      }
      if (voice.state !== 'fading' && !voice.outSet) {
        const by = anchor.out ?? anchor.end;
        const t = by === undefined ? undefined : resolve(mix, by, voice);
        if (t !== undefined) {
          const m = voice.owner === null ? t : mixTime(voice.owner, t);
          const start = startOf(voice);
          let at = anchor.out !== undefined ? m : m - fadeMsFor(mix, voice.fade.out ?? 0);
          let over = Number.NaN;
          // A fade out begins no earlier than its voice starts, and one that has to end by `m`
          // is shortened to; an end before the start leaves the voice an instant at its start.
          if (at < start && Number.isFinite(start)) {
            at = start;
            if (anchor.end !== undefined) {
              over = m > start ? m - start : 0;
              if (m < start && !mix.projecting)
                warnOnce(
                  voice,
                  `${voice.spec.name ?? `voice ${voice.id}`}'s placement ends before it starts, so it plays as an instant`,
                );
            }
          }
          if (at !== voice.outAt || !same(over, voice.outOver)) {
            voice.outAt = at;
            voice.outOver = over;
            noted(mix, voice);
            moved = true;
          }
        }
      }
    }
    if (!moved) break;
  }
  refloor(mix);
}
