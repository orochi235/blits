import type { MarkName, Query } from '../../types.js';
import {
  customMarkNames,
  markNeeds,
  markOf,
  ownMark,
  type PlacementRelation,
  voiceMarks,
} from '../marks/marks.js';
import type { Mixer } from '../mix/mixer.js';
import { departedMark, departedMatches } from '../voice/gone/departed.js';
import { none, type Voice } from '../voice/voice.js';
import type { Cued, Target } from './anchor.js';
import { type CueLayer, cueLayer, matchesQuery } from './cue-layer.js';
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
import { rankBy } from './span-plan.js';
import { hostTime } from './transport/drive.js';
import { markAt } from './transport/pace.js';

/** The accumulated timing relations along a path back to the cue being checked. */
interface Path {
  readonly delta: number;
  readonly unknown: boolean;
  readonly upper: boolean;
  readonly lower: boolean;
  readonly strict: boolean;
}

function followed(path: Path, relation: PlacementRelation): Path {
  return {
    delta: path.delta + (relation.delta ?? 0),
    unknown: path.unknown || relation.delta === undefined,
    upper: path.upper || relation.bound === 'upper',
    lower: path.lower || relation.bound === 'lower',
    strict: path.strict || relation.strict === true,
  };
}

/** Whether no way on from here can contradict: a bound with no known distance, or bounds both ways. */
function moot(path: Path): boolean {
  return (path.upper && path.lower) || (path.unknown && (path.upper || path.lower));
}

/** What of a path decides whether it contradicts, however it goes on. */
function keyOf(mark: MarkName, path: Path): string {
  const delta = path.unknown ? '?' : path.delta;
  return `${path.upper ? 'u' : path.lower ? 'l' : '-'}${path.strict ? 's' : '-'}${delta}|${mark}`;
}

function contradicts(path: Path): boolean {
  if (!path.upper && !path.lower) return true;
  if (moot(path)) return false;
  const delta = path.upper ? path.delta : -path.delta;
  return delta < -1e-9 || (path.strict && Math.abs(delta) <= 1e-9);
}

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

/** Whether a placement names a mark to follow, rather than a time. */
function follows<I, O>({ anchor, earliest }: Cued<I, O>): boolean {
  const named = (a: number | Target | undefined) => a !== undefined && typeof a !== 'number';
  return (
    named(earliest) ||
    (anchor !== undefined &&
      (named(anchor.start) || named(anchor.in) || named(anchor.out) || named(anchor.end)))
  );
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
  // With none that follows another, a voice waits only on its owner and on those ahead of it.
  if (
    !follows(spec) &&
    !pending.some(follows) &&
    !mix.transport.members.some((m) => (m.cued as Voice<I, O>[]).some((v) => follows(v.spec)))
  )
    return;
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
  // Whether an asker's query can name a voice, before any resolver picks by time among those it names.
  const names = (asker: Waiting<I, O>, q: Query, v: Waiting<I, O>): boolean =>
    v !== asker &&
    (q.score !== undefined || v.mix === asker.mix) &&
    matchesQuery(
      q,
      v.spec,
      v.writes,
      q.score ?? asker.spec.score,
      q.score !== undefined,
      v.owner?.id ?? -1,
      asker.owner?.id ?? -1,
    );
  const byVoice = new Map(voices.filter((p) => p.voice !== null).map((p) => [p.voice, p]));
  // Marks of the owners holding the cue are read from it, so what follows one of those follows it too.
  const read = [self];
  for (let v = owner; v?.holding != null && v.fitting === null; v = v.owner) {
    const holder = byVoice.get(v);
    if (holder !== undefined) read.push(holder);
  }
  const reads = (asker: Waiting<I, O>, a: number | Target | undefined): boolean => {
    if (a === undefined || typeof a === 'number') return false;
    if (a.form === 'all' || a.form === 'any') return a.members.some((m) => reads(asker, m));
    const q = typeof a.query === 'string' ? { name: a.query } : a.query;
    return read.some((v) => names(asker, q, v));
  };
  // With no way back in, no loop reaches the cue, and only its own marks need following.
  const ranked = owner?.fitting != null && owner.fitting.claim.order !== 'together';
  const reached = voices.some((p) => {
    if (ranked && p.owner === owner && (p.voice === null || p.voice.state === 'pending')) {
      const by = rankBy(spec, p.spec);
      if (by < 0 || (by === 0 && self.id < p.id)) return true;
    }
    const { anchor, earliest } = p.spec;
    return (
      reads(p, earliest) ||
      (anchor !== undefined &&
        (reads(p, anchor.start) ||
          reads(p, anchor.in) ||
          reads(p, anchor.out) ||
          reads(p, anchor.end)))
    );
  });
  /** How deep on the way here each mark being followed is. */
  const active = new Map<Waiting<I, O>, Map<MarkName, number>>();
  let depth = 0;
  /** The least depth at which the walk since was cut off by a mark already being followed. */
  let cut = Infinity;
  // Voices in a queue each wait on all those ahead, so there are far more ways through than marks.
  const answered = new Map<Waiting<I, O>, Map<string, boolean>>();
  let root: MarkName = 'start';
  const waits = (p: Waiting<I, O>, mark: MarkName, route: Path): boolean => {
    if (p === self) {
      if (mark === root) return contradicts(route);
    } else if (!reached) return false;
    return markWaits(p, mark, route);
  };
  const markWaits = (p: Waiting<I, O>, mark: MarkName, route: Path): boolean => {
    if (moot(route)) return false;
    let known = answered.get(p);
    if (known === undefined) {
      known = new Map();
      answered.set(p, known);
    }
    const key = keyOf(mark, route);
    const answer = known.get(key);
    if (answer !== undefined) return answer;
    let reading = active.get(p);
    if (reading === undefined) {
      reading = new Map();
      active.set(p, reading);
    }
    // A loop that does not pass through the voice being cued is not this cue's to refuse.
    const above = reading.get(mark);
    if (above !== undefined) {
      cut = Math.min(cut, above);
      return false;
    }
    const at = depth++;
    const outer = cut;
    cut = Infinity;
    reading.set(mark, at);
    const found = needsWait(p, mark, route);
    reading.delete(mark);
    depth--;
    // A no that a mark further up cut short can be a yes by another way, so it is not kept.
    if (found || cut >= at) known.set(key, found);
    cut = Math.min(outer, cut >= at ? Infinity : cut);
    return found;
  };
  const needsWait = (p: Waiting<I, O>, mark: MarkName, route: Path): boolean => {
    for (const need of markNeeds(p.mix, p, mark)) {
      const path = followed(route, need);
      if (need.from === 'anchor') {
        if (anchorWaits(p, need.target, need.path, path)) return true;
      } else if (need.from === 'same') {
        if (waits(p, need.mark, path)) return true;
      } else if (need.from === 'owner') {
        const owner = byVoice.get(p.owner);
        if (owner !== undefined && waits(owner, need.mark, path)) return true;
      } else if (need.from === 'layer') {
        for (const token of need.layers) {
          const layer = voices.find((v) => (v.spec as CueLayer)[cueLayer] === token);
          if (layer !== undefined) {
            if (ownMark(layer.spec.marks, need.mark) === undefined) continue;
            if (waits(layer, need.mark, path)) return true;
            break;
          }
          if (
            Array.from(p.mix.departed.all).some(
              (d) => d[cueLayer] === token && ownMark(d.marks, need.mark) !== undefined,
            )
          )
            break;
        }
      } else if (need.from === 'children') {
        if (voices.some((child) => child.owner === p.voice && waits(child, need.mark, path)))
          return true;
      } else {
        if (
          voices.some((earlier) => {
            if (
              earlier.owner !== p.owner ||
              (earlier.voice !== null && earlier.voice.state !== 'pending')
            )
              return false;
            const by = rankBy(earlier.spec, p.spec);
            return (by < 0 || (by === 0 && earlier.id < p.id)) && waits(earlier, need.mark, path);
          })
        )
          return true;
      }
    }
    return false;
  };
  const anchorWaits = (asker: Waiting<I, O>, a: Target, path: string, route: Path): boolean => {
    if (a.form === 'all' || a.form === 'any') {
      const branch = (m: Target, i: number) =>
        anchorWaits(asker, m, `${path}.${i}`, followed(route, {}));
      return a.form === 'all' ? a.members.some(branch) : a.members.every(branch);
    }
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
            prior === undefined && asker.voice !== null ? nextFrom(asker.voice) : startsAt(asker),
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
      .filter((v) => names(asker, q, v))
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
      matchesQuery(q, spec, self.writes, score, anywhere, owner?.id ?? -1, owner?.id ?? -1) &&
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
      return !hostWins && waits(v, mark, followed(route, { delta: a.shift }));
    }
    // A resolver picking by time takes whichever is known, so one candidate free of the cue frees it.
    if (kept || gone || announcesTo(asker, q, cutoff, announcement).length > 0) return false;
    return met.every((v) => waits(v, mark, followed(route, {})));
  };
  const initial: Path = { delta: 0, unknown: false, upper: false, lower: false, strict: false };
  for (const mark of [...voiceMarks, ...customMarkNames(spec)]) {
    root = mark;
    answered.clear();
    if (markWaits(self, mark, initial)) refuse();
  }
}
