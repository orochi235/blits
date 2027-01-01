import type {
  Channel,
  Doubt,
  Mix,
  ProbeOptions,
  Projection,
  TransportProjection,
} from '../../../types.js';
import type { Change } from '../../../values/motion/laws/stretch.js';
import { owned } from '../../fold/blank.js';
import { recount } from '../../fold/roles/roster.js';
import { copySample } from '../../mix/debug/clone.js';
import { copyHeld as copyKept } from '../../mix/held-poses.js';
import type { Mixer } from '../../mix/mixer.js';
import { readingEach } from '../../mix/refuse.js';
import { eachBall } from '../../mix/signals/around.js';
import { reading } from '../../mix/signals/reading.js';
import type { Subject } from '../../subject/subject.js';
import { sampleOf } from '../../time/grid.js';
import { unfixAhead } from '../../time/transport/announce.js';
import { motionWake, motionWakeAt, reachedMotionWake } from '../../time/transport/doze.js';
import { type Frame, Transport } from '../../time/transport/transport.js';
import { fadesThen } from '../../voice/fade.js';
import { heldAt } from '../../voice/records/chain.js';
import { freshOf, meet, origin, originate } from '../../voice/records/held.js';
import { cuedById } from '../../voice/stagger/strays.js';
import type { Controls, Voice } from '../../voice/voice.js';
import { bandsAt, controlsAt, copyHeld, lastWithin, restedBy } from '../history.js';
import { touchedFields } from '../host-touches.js';
import {
  begunEarly,
  type Cut,
  clockOf,
  cuedEarly,
  doneEarly,
  noteBegun,
  within,
} from '../seek/cut.js';
import { Store } from '../seek/store.js';
import { byId, sampledIndex } from '../sorted.js';
import { cover, coverFrame } from '../unpage.js';
import { playAhead, type Stages } from './ahead.js';
import { copyAhead, copyMix, copyVoices, recordOf } from './copy.js';
import { assessHostChanges, doubts, noteSavedSample } from './doubt.js';
import { bandView, outstand, type Settling } from './outstanding.js';
import { placeOn, projectionBranch } from './stagger-branches.js';
import { copyStanding, stands } from './standing.js';
import { hostAt } from './tape.js';
import { copyWakeClock } from './wakes.js';

/** Reads a detached mix where its voices stopped, without asking its former transport to seek. */
export function projectStopped<I, O>(mix: Mixer<I, O>, options?: ProbeOptions): Projection<I, O> {
  const dropped = mix as unknown as Mixer<unknown, unknown>;
  return projectAll(
    mix.clock,
    mix.now,
    dropped,
    undefined,
    options,
    options?.role === undefined ? undefined : 'engine',
  ).of<I, O, unknown>(mix);
}

/** Leaves out of a read ahead at `t` the motion changes its tape made in a sleep that ends later. */
function stillAsleep(stood: Transport, t: number): void {
  const wakes = (c: Change) => c.slept === undefined || reachedMotionWake(stood, c.slept, t);
  for (const bySubject of stood.ahead.values())
    for (const [subject, list] of bySubject)
      if (!(list as Change[]).every(wakes))
        bySubject.set(subject, (list as Change[]).filter(wakes));
  const runs = stood.aheadRuns;
  if (runs === null) return;
  let next: typeof runs | undefined;
  for (const [motion, bySubject] of runs) {
    let filtered: typeof bySubject | undefined;
    for (const [subject, run] of bySubject) {
      if (run.changes.every(wakes)) continue;
      filtered ??= new Map(bySubject);
      filtered.set(subject, { ...run, changes: run.changes.filter(wakes) });
    }
    if (filtered !== undefined) {
      next ??= new Map(runs);
      next.set(motion, filtered);
    }
  }
  if (next !== undefined) stood.aheadRuns = next;
}

/**
 * A copy of `mix` as a read at mix time `t` leaves it, once the recorded calls on the way there are
 * made on it; undefined where the mix is off its transport.
 */
export function standingAt<I, O>(mix: Mixer<I, O>, t: number): Mixer<I, O> | undefined {
  let on: Mixer<unknown, unknown> | undefined;
  projectAll(mix.transport, t, undefined, undefined, undefined, undefined, (copies) => {
    on = copies.get(mix as unknown as Mixer<unknown, unknown>);
  });
  return on as Mixer<I, O> | undefined;
}

/** The sample time a projected read uses after replaying any recorded calls ahead. */
export function projectedSample<I, O>(mix: Mixer<I, O>, at: number): number {
  if (Number.isFinite(at) && at > mix.now && !mix.dropped && mix.transport.callsAhead) {
    const copy = standingAt(mix, at);
    if (copy !== undefined) return sampleOf(copy, at);
  }
  return sampleOf(mix, at);
}

/**
 * Every mix on a transport read at mix time `t`, through copies of them on a transport of their
 * own, moved together so an anchor across mixes answers as it would live. Ahead, they stop at each
 * known event on the way, and a subject asked about is read at each before `t`. A `live` read at
 * the transport's own time reads it as it stands, never the frame as it stood before a drop: one
 * for the `host` still answers after a later drop, and one of the `engine`'s own is over by then.
 */
export function projectAll(
  transport: Transport,
  at: number | { readonly frame: number },
  stopped?: Mixer<unknown, unknown>,
  originals?: ReadonlyMap<Mixer<unknown, unknown>, Mixer<unknown, unknown>>,
  options?: ProbeOptions,
  live?: 'host' | 'engine',
  stand?: (copies: ReadonlyMap<Mixer<unknown, unknown>, Mixer<unknown, unknown>>) => void,
  transient = false,
): TransportProjection {
  const kept = transport.history !== undefined;
  let t: number;
  let numbered: Frame | undefined;
  if (typeof at === 'number') {
    if (!Number.isFinite(at))
      throw new RangeError(
        `blits: project was given ${at}; it takes a mix time as a finite number`,
      );
    t = at;
    // The current frame can still be read as it stood before a mix was dropped from it, except by a
    // live read, which sees what was cued since.
    if (
      live === undefined &&
      stopped === undefined &&
      kept &&
      t === transport.now &&
      transport.dropped.some((d) => d.at === t && d.seq === transport.seq)
    )
      numbered = coverFrame(transport, transport.seq, true);
  } else {
    if (!kept) throw new Error('blits: reading a frame back needs a mix made with history');
    numbered = coverFrame(transport, at.frame, true);
    t = numbered.at;
  }
  const ahead = numbered === undefined && (Number.isNaN(transport.now) || t >= transport.now);
  const pace = transport.pace;
  // Behind, the last frame at or before `t`, read as it showed when `t` is that frame's own time.
  let cut: Cut = { seq: transport.seq, strict: false, clock: clockOf(transport) };
  let u = ahead ? transport.u : hostAt(transport, t);
  if (!ahead && kept) {
    if (numbered === undefined) cover(transport, t, undefined, true);
    const frame = numbered ?? transport.frames.at(t);
    if (frame === undefined)
      throw new Error(`blits: ${t} is older than this mix's history reaches`);
    cut = { seq: frame.seq, strict: frame.at === t, clock: clockOf(transport) };
    if (frame.at === t) u = frame.u;
  } else if (!ahead) stands(transport, t);
  const c = new Transport(undefined, true);
  if (transport.tape !== undefined) copyWakeClock(transport, c);
  c.offset = transport.offset;
  // A dropped mix's stopped clock hears the mixes that were on with it, which are not copied.
  c.heard = transport.heard;
  c.stored = transport.stored;
  c.u = u;
  c.nextId = transport.nextId;
  // Numbered on from the live frames, so a frame the copies play is none a copied voice was cued in.
  c.seq = ahead ? transport.seq : cut.seq;
  c.now = ahead ? transport.now : t;
  c.projectedCall = placeOn(transport).k;
  if (ahead) c.branch = projectionBranch(transport);
  c.grids = transport.grids?.copy() ?? null;
  if (!ahead && kept) c.grids?.cut(cut.seq, true);
  c.past = transport.past ?? transport.frames;
  c.pace =
    pace === null || !within(cut, transport.pacedSeq)
      ? null
      : pace.until(ahead ? Number.POSITIVE_INFINITY : u);
  c.announced = (
    ahead ? transport.announced : transport.announced.filter((a) => within(cut, a.seq))
  ).map((a) => ({ ...a }));
  if (!ahead && kept) unfixAhead(c.announced, u);
  const copies = new Map<Mixer<unknown, unknown>, Mixer<unknown, unknown>>();
  // Read back, a mix dropped after the cut is on, as a seek there puts it back.
  let members = stopped === undefined ? transport.members : [stopped];
  if (!ahead && kept && transport.dropped.some((d) => !within(cut, d.seq)))
    members = [
      ...members,
      ...transport.dropped.filter((d) => !within(cut, d.seq)).map((d) => d.mix),
    ].sort((a, b) => a.slot - b.slot);
  const outlasting =
    !transient && live !== 'engine' && options === undefined && originals === undefined && stand === undefined;
  const bands = ahead && outlasting ? bandView(transport) : undefined;
  const copyIn = (mix: Mixer<unknown, unknown>): void => {
    const copy = copyMix(mix, c, undefined, stopped !== undefined);
    if (!ahead && kept) {
      copy.places = mix.places?.backTo(cut) ?? null;
      copy.grids?.cut(cut.seq, true);
    }
    copies.set(mix, copy);
    // Read back, the copy stands where the mix sampled at `t`, which a grid rounds.
    const sampled = sampleOf(copy, t);
    if (ahead) {
      // A grid can keep sampling this frame even while the transport moves to another time.
      const current = t === transport.now || copy.grids !== null || c.grids !== null;
      copyAhead(mix, copy, stopped === undefined, current, bands);
      copy.asleep = t !== transport.now && mix.asleep;
    } else if (kept) copyBack(mix, copy, sampled, cut);
    else copyStanding(mix, copy, sampled, cut);
  };
  // Copying a record runs its patch's `clone`, a read of the live mixes like any other of its callbacks.
  readingEach(members, () => {
    for (const mix of members) copyIn(mix);
  });
  if (originals !== undefined)
    for (const [original, source] of originals) {
      const copy = copies.get(source);
      if (copy !== undefined) copies.set(original, copy);
    }
  // A read at the mix's own time lands nothing, as a probe does not: what the host has done since
  // the last sync shows at the next one.
  let stood = c;
  let earlier: Map<Mixer<unknown, unknown>, Stages> | null = null;
  if (ahead && t !== transport.now) {
    const stages = new Map<Mixer<unknown, unknown>, Stages>();
    stood = readingEach(members, () => playAhead(transport, c, copies, t, stages));
    earlier = stages;
  }
  stillAsleep(stood, t);
  stand?.(copies);
  const back = !ahead && kept ? cut : null;
  const playedThrough = transport.callsAhead ? transport.left?.t : undefined;
  // Read ahead, a motion change made in a sleep counts from `t`, as the next sync, made then, would
  // count it.
  let retimed: Map<object, number> | null = null;
  if (ahead)
    for (const mix of transport.members)
      for (const d of mix.dozed ?? []) {
        const v = cuedById(copies.get(mix) ?? mix, d.id) ?? cuedById(mix, d.id);
        const slept = motionWake(mix, d.change);
        // Still asleep at `t` where the mix, played on to there, had yet to wake.
        if (slept !== undefined && !reachedMotionWake(stood, slept, t)) continue;
        const at = slept?.lands ?? (v === undefined ? undefined : motionWakeAt(d, v, t));
        if (at === undefined) continue;
        retimed ??= new Map();
        retimed.set(d.change, at);
      }
  const byStage = new Map<Transport, Map<object, Mixer<unknown, unknown>>>();
  if (earlier !== null)
    for (const [live, stages] of earlier)
      for (const copy of stages.at) {
        let stage = byStage.get(copy.transport);
        if (stage === undefined) {
          stage = new Map();
          byStage.set(copy.transport, stage);
        }
        stage.set(live, copy);
      }
  const fold = <I, O>(copy: Mixer<I, O>, subject: I, out?: O): O => {
    const outer = reading.mix;
    const kept = reading.kept;
    const spatial = reading.copies;
    const roles = reading.roleCopies;
    const runs = reading.aheadRuns;
    reading.mix = copy;
    reading.aheadRuns = copy.transport.aheadRuns;
    reading.copies = byStage.get(copy.transport) ?? copies;
    reading.roleCopies = live === 'engine' && options?.role !== undefined ? reading.copies : null;
    try {
      return options === undefined ? copy.fold(subject, out) : copy.probe(subject, out, options);
    } finally {
      reading.mix = outer;
      reading.kept = kept;
      reading.aheadRuns = runs;
      reading.copies = spatial;
      reading.roleCopies = roles;
    }
  };
  const firstRuns: NonNullable<typeof reading.traceRuns> = reading.traceRuns ?? new Map();
  const read = <T>(mix: Mixer<unknown, unknown>, f: () => T): T => {
    // A probe nested in another projection's read hands that read its own context back. Kept in
    // locals: a copy of `reading` was an object a probe, `back` 1000×3 120 kB a frame.
    const live = reading.live;
    const outerAhead = reading.ahead;
    const outerBack = reading.back;
    const outerRuns = reading.traceRuns;
    const outerRetimed = reading.retimed;
    reading.live = false;
    reading.traceRuns = firstRuns;
    reading.ahead = stood.ahead.size > 0 ? stood.ahead : null;
    reading.back = back;
    reading.retimed = retimed;
    mix.readDepth++;
    try {
      return f();
    } finally {
      mix.endRead();
      reading.live = live;
      reading.traceRuns = outerRuns;
      reading.ahead = outerAhead;
      reading.back = outerBack;
      reading.retimed = outerRetimed;
    }
  };
  function warm<I>(key: Mixer<unknown, unknown>, subject: I): void {
    const stages = earlier?.get(key);
    if (stages === undefined) return;
    // Count each stop as it is read, so a read that throws leaves the rest for a retry.
    for (let i = stages.met.get(subject) ?? 0; i < stages.at.length; i++) {
      const stage = stages.at[i];
      if (stage !== undefined && !stages.skipped?.has(stage)) {
        const pose = fold(stage, subject);
        if (playedThrough === undefined || stage.now > playedThrough)
          stage.keep(subject, pose, undefined);
      }
      stages.met.set(subject, i + 1);
    }
  }

  function dependsOnPlaces(
    live: Mixer<unknown, unknown>,
    source: Mixer<unknown, unknown>,
  ): boolean {
    const reads = (copy: Mixer<unknown, unknown>): boolean => {
      let found = false;
      for (const voice of copy.cued) {
        if (voice.state === 'done' || typeof voice.spec.weight !== 'function') continue;
        eachBall(voice.spec.weight, (_ball, input) => {
          if (input.mix === source) found = true;
        });
        if (found) return true;
      }
      return false;
    };
    const final = copies.get(live);
    return (final !== undefined && reads(final)) || (earlier?.get(live)?.at.some(reads) ?? false);
  }

  // Read by `probe` and `assess`, so it lasts as long as anything the host can ask.
  const settling: Settling & {
    answers: Map<Mixer<unknown, unknown>, Store<unknown, Settled>> | null;
    keep(mix: Mixer<unknown, unknown>, subject: unknown): void;
  } = {
    answers: null,
    settle(source, subject) {
      for (const live of copies.keys())
        if (live === source || dependsOnPlaces(live, source)) this.keep(live, subject);
    },
    keep(mix: Mixer<unknown, unknown>, subject: unknown) {
      const copy = copies.get(mix);
      let of = this.answers?.get(mix);
      if (copy === undefined || of?.get(subject) !== undefined) return;
      let answer: Settled;
      try {
        answer = read(mix, () => {
          warm(mix, subject);
          const pose = fold(copy, subject) as Record<string, unknown>;
          const kept = copy.names.map((name, i) => {
            const v = pose[name];
            return v === undefined ? undefined : owned(copy.channels[i] as Channel<unknown>, v);
          });
          return { kept, doubts: doubts(copy, subject, earlier !== null) };
        });
      } catch (threw) {
        // The host's to meet where it asks, not in its drop.
        answer = { threw };
      }
      if (of === undefined) {
        of = new Store();
        this.answers ??= new Map();
        this.answers.set(mix, of);
      }
      of.set(subject, answer);
    },
  };
  const projection: TransportProjection = {
    timestamp: t,
    of<I, O, H>(mix: Mix<I, O, H>): Projection<I, O> {
      const key = mix as unknown as Mixer<unknown, unknown>;
      const copy = copies.get(key) as Mixer<I, O> | undefined;
      if (copy === undefined)
        throw new Error('blits: that mix is not on this transport at the time read');
      return {
        timestamp: t,
        probe: (subject, out) => {
          const was = settling.answers?.get(key)?.get(subject);
          if (was !== undefined) return copyKept(copy, keptBy(was).kept, out ?? copy.pose());
          return read(key, () => {
            warm(key, subject);
            return fold(copy, subject, out);
          });
        },
        assess: (subject) => {
          const was = settling.answers?.get(key)?.get(subject);
          if (was !== undefined) return { ...keptBy(was).doubts } as { [K in keyof O]-?: Doubt };
          return read(key, () => {
            warm(key, subject);
            fold(copy, subject);
            return doubts(copy, subject, earlier !== null);
          });
        },
      };
    },
  };
  // Not the engine's own reads, each over before anything can be dropped.
  if (outlasting) outstand(transport, settling);
  return projection;
}

/** What a projection answered for a subject before a drop, its pose by channel, or what asking threw. */
type Settled =
  | { readonly kept: unknown[]; readonly doubts: Record<string, Doubt> }
  | { readonly threw: unknown };

function keptBy(was: Settled): Extract<Settled, { kept: unknown[] }> {
  if ('threw' in was) throw was.threw;
  return was;
}

/** A mix's copy for a read back to `t`, cut at `cut`: its voices then, from the controls and copies kept. */
function copyBack<I, O>(mix: Mixer<I, O>, c: Mixer<I, O>, t: number, cut: Cut): void {
  c.backward = true;
  const touched = assessHostChanges(mix, c, cut.seq);
  // Copied as the frame's first probe began, so its own frame shows it.
  const was = lastWithin(mix.hostLog, { seq: cut.seq, strict: false });
  const host = mix.opts.host;
  const then =
    was && typeof host === 'object' && host !== null
      ? Object.create(host, ownFields(was.fields))
      : undefined;
  if (was) c.hostThen = was;
  if (touched !== undefined && typeof host === 'object' && host !== null) {
    const scoped = new Store<I, object>();
    c.hostFor = (subject) => {
      const fields = touchedFields(touched, subject);
      if (fields === undefined) return then ?? host;
      let view = scoped.get(subject);
      if (view === undefined) {
        view = Object.create(then ?? host, ownFields(fields)) as object;
        scoped.set(subject, view);
      }
      return view;
    };
  }
  // Children adopted after the cut contribute neither an adoption nor a completion.
  const unadopted = new Map<number, { kids: number; played: number }>();
  const voices = byId(
    [...mix.cued, ...mix.gone].filter((v) => {
      if (within(cut, v.cuedSeq, cuedEarly(v))) return !within(cut, v.doneSeq, doneEarly(v));
      if (v.owner !== null && !v.cueBoundary) {
        const id = v.owner.id;
        let count = unadopted.get(id);
        if (count === undefined) {
          count = { kids: 0, played: 0 };
          unadopted.set(id, count);
        }
        count.kids++;
        if (v.passed) count.played++;
      }
      return false;
    }),
  );
  c.owesFit = false;
  // A child that played after the cut no longer counts toward its copied owner's completion.
  const unplayed = new Set<number>();
  // Not pinned again: the controls kept give each start where the mix's rate had moved it.
  copyVoices(
    mix,
    c,
    voices,
    (v) => {
      const log = v.log as Controls[];
      const copy: Voice<I, O> = v.copy(
        (subject) => recall(mix, v, subject, t, cut, c, copy),
        controlsAt(log, cut),
      );
      const fitting = copy.fitting;
      if (fitting?.owed !== undefined) {
        if (within(cut, fitting.owed.seq, false)) c.owesFit = true;
        else fitting.owed = undefined;
      }
      if (!begunEarly(v)) noteBegun(copy, false);
      if (copy.reopen(cut.seq - (cut.strict ? 1 : 0))) unplayed.add(copy.id);
      if (then !== undefined) copy.takeHost(then);
      // Its own, which a fade the copy plays out writes to, as they stood at the cut.
      fadesThen(copy, v.left?.after(cut) ?? [], cut);
      if (copy.parted !== null)
        for (const [subject, p] of copy.parted) {
          // A ramp that has ended since was still running at `t`.
          if (p.ramp === undefined || !(t < p.at)) continue;
          copy.parts ??= new Map();
          copy.parts.set(subject, p.ramp);
        }
      return copy;
    },
    false,
    cut,
  );
  for (const voice of c.cued) {
    if (unplayed.has(voice.id) && voice.owner?.holding) voice.owner.holding.played--;
    const count = unadopted.get(voice.id);
    if (count !== undefined && voice.holding !== null) {
      voice.holding.kids -= count.kids;
      voice.holding.played -= count.played;
    }
  }
  stateAt(c, t, cut);
  recount(c);
}

/** Recorded host fields as own properties, which a getter on the host they shadow cannot refuse. */
function ownFields(fields: Record<string, unknown>): PropertyDescriptorMap {
  const out: PropertyDescriptorMap = Object.create(null);
  for (const [k, value] of Object.entries(fields))
    out[k] = { value, writable: true, enumerable: true, configurable: true };
  return out;
}

/**
 * Sets each copied voice's state to what its clock and fade make it at `t`; with `cut`, the frames
 * up to which history says which had started.
 */
export function stateAt<I, O>(c: Mixer<I, O>, t: number, cut?: Cut): void {
  // A reversed owner's freeze decision reads the states of the children it holds.
  for (let i = c.cued.length - 1; i >= 0; i--) {
    const copy = c.cued[i] as Voice<I, O>;
    copy.state = copy.stateAt(t, cut);
    // One that began since had yet to, as a fade from before its start reads.
    if (cut !== undefined && !within(cut, copy.begunSeq, true))
      copy.begunSeq = Number.POSITIVE_INFINITY;
  }
}

/**
 * A projection back starts each subject from the latest copy kept at or before `t`, else from its
 * voice's start with fresh state, which is exact for a voice stepped at a fixed interval.
 */
export function recall<I, O>(
  mix: Mixer<I, O>,
  voice: Voice<I, O>,
  subject: I,
  t: number,
  cut: Cut,
  c?: Mixer<I, O>,
  copy?: Voice<I, O>,
): Subject<unknown> | undefined {
  const left = voice.left?.at(subject, cut);
  const live =
    left === undefined ? heldAt(voice, subject, recordOf(mix, voice, subject), t, cut.seq) : left;
  if (live == null) return undefined;
  const inputs = live.inputs;
  const replay =
    inputs !== undefined && (inputs[inputs.length - 1]?.seq ?? -1) > cut.seq
      ? inputs.filter((entry) => entry.seq <= cut.seq)
      : inputs;
  const snaps = live.snaps;
  const snap = snaps === undefined ? undefined : snaps[sampledIndex(snaps, t, cut.seq)];
  if (snap) {
    const h = copyHeld(voice, snap.held);
    h.seeks = snap.held.seeks;
    restedBy(h, live.restedAt, live.restedSeq, live.rests, t, cut.seq, cut.strict);
    bandsAt(h, live.bandLog, cut.seq);
    // A start still ahead when the copy was kept may have moved before `t`, with no copy between.
    if (c !== undefined && copy !== undefined && !(h.since <= snap.at)) origin(c, copy, h);
    h.from = h.stepped;
    if (copy !== undefined && snap.at === t && snap.seq === cut.seq && snap.held.delta !== null) {
      h.delta = copySample(snap.held.delta) as Record<string, unknown>;
      noteSavedSample(h, h.delta);
      const weighed = snap.held.deltaWeight;
      h.deltaWeight = weighed !== undefined && !Number.isNaN(weighed) ? weighed : snap.held.weight;
      h.steppedFrom = snap.held.steppedFrom ?? Number.NaN;
      if (!Number.isNaN(h.steppedFrom)) {
        // Older packs kept the sample origin without its frame. The snapshot dates it.
        const fromSeq = snap.held.steppedFromSeq ?? -1;
        h.steppedFromAt = fromSeq < 0 ? snap.at : snap.held.steppedFromAt;
        h.steppedFromSeq = fromSeq < 0 ? snap.seq : fromSeq;
      }
      h.probed = t;
      h.seeks = copy.seeks;
    }
    h.replay = replay;
    return h;
  }
  // Its origin by the controls the voice had then: a seek or an anchor has moved a waiting
  // voice's since.
  const h = freshOf(voice, subject, live.reaches);
  h.delay = live.delay;
  restedBy(h, live.restedAt, live.restedSeq, live.rests, t, cut.seq, cut.strict);
  bandsAt(h, live.bandLog, cut.seq);
  if (c === undefined || copy === undefined) {
    h.since = live.since;
    h.shown = live.shown;
  } else originate(c, copy, h);
  const fresh = meet(mix, voice, h, t);
  h.from = h.stepped;
  h.unknown = voice.spec.from === 'current' || fresh;
  h.replay = replay;
  return h;
}
