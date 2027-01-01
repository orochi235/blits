import { refuse } from '../../refuse.js';
import type {
  Channel,
  FadeSpec,
  Kit,
  OwnerHandle,
  OwnerSpec,
  Patch,
  VoiceSpec,
} from '../../types.js';
import { coverageOf } from '../../values/color/coverage.js';
import { remapFor, remapLength } from '../../values/motion/easing/remap.js';
import { wavePlanOf } from '../../values/motion/easing/wave.js';
import { spaceOf } from '../../values/motion/laws/spaces.js';
import { motionOf } from '../../values/motion/motion.js';
import { builtFor } from '../../values/motion/patch.js';
import { checkFold } from '../fold/blank.js';
import { checkedCatchUp } from '../fold/catch-up.js';
import { compatibleKind, ownChannel } from '../fold/channels.js';
import { enlist } from '../fold/roles/roster.js';
import { axisWeights, turnsOf } from '../fold/vec/axes.js';
import { beforeRead, noteBegun, noteCue, replayWake } from '../history/seek/cut.js';
import { insertById } from '../history/sorted.js';
import { copyParked } from '../history/tape/copy.js';
import { standingCopies } from '../history/tape/placed.js';
import { record, taping, unplayable } from '../history/tape/tape.js';
import { calls } from '../lanes/qualify.js';
import { type Arc, stopOf } from '../marks/arcs.js';
import { checkMarks } from '../marks/marks.js';
import { scoredAdd } from '../marks/scored.js';
import { handle } from '../mix/hosts.js';
import type { Mixer } from '../mix/mixer.js';
import { type Blend, type BlendMember, ownBlend } from '../mix/signals/blend.js';
import { checkWithin, confine, listBall } from '../mix/signals/bound.js';
import { Named } from '../subject/named.js';
import { type Cued, readSpec } from '../time/anchor.js';
import { checkPlacement } from '../time/check.js';
import { rampTime } from '../time/clock.js';
import { boundsCue } from '../time/cue-layer.js';
import { defaultFit } from '../time/fit.js';
import { hasStarted } from '../time/origin.js';
import {
  adopt,
  Holding,
  heading,
  ownerBegun,
  ownerPatch,
  ownerReading,
  startsOn,
} from '../time/owner.js';
import { pinVoice, place } from '../time/place.js';
import { localNow, mixAt } from '../time/resolve.js';
import { dropTrial, rehearsing, takeTrial, trialFit, trialOwn } from '../time/span-plan.js';
import { checkChild, checkPatchChild, type Fitting, floorsMayMove, refit } from '../time/spans.js';
import { forgetStart, startedAt } from '../time/started.js';
import { lastOrder } from '../time/stints.js';
import { checkHits } from '../time/transport/book-items.js';
import { dozes, sleepOf } from '../time/transport/doze.js';
import { begunOffset, drivePoint, hostTime } from '../time/transport/drive.js';
import { schedule } from './due.js';
import { regain } from './gone/release.js';
import { finiteRate, plainWeight, VoiceHandle } from './handle.js';
import { unpark } from './phase.js';
import { changed } from './records/chain.js';
import { begin, openWaiting, patchKeeps } from './records/held.js';
import { checkLoans, checkReplaces, type Replacing, replace, replacing } from './replaces.js';
import { cuedById, motionOwner } from './stagger/strays.js';
import { type Controls, Voice } from './voice.js';

/** What a cue made of several voices, or of one the engine sets up, gives a voice as it is made. */
interface Setup<I, O> {
  fitting?: Fitting;
  blend?: NonNullable<Voice<I, O>['blend']>;
  /** What an arc's owner keeps. */
  arc?: Arc;
  /** Which part of its owner, an arc, it plays. */
  part?: number;
  /** Its `subjects` and their `stagger` answers, where they were asked before others were cued. */
  named?: Named<I> | null;
}

export function cue<I, O>(
  mix: Mixer<I, O>,
  given: VoiceSpec<I, O>,
  setup: { fitting?: Fitting } = {},
): VoiceHandle<I, O> {
  const spec = checkCue(mix, given);
  const owner = holderOf(mix, spec);
  return take(mix, owner, [make(mix, owner, spec, setup)])[0] as VoiceHandle<I, O>;
}

/** The voice a spec names as its owner, refused where that one could not hold it or place it. */
function holderOf<I, O>(mix: Mixer<I, O>, spec: Cued<I, O>): Voice<I, O> | null {
  const owner = spec.owner === undefined ? null : ownerOf(mix, spec.owner);
  if (owner?.arc) throw new Error('blits: an arc can own only the parts given to mix.arc');
  if (needsPlacementCheck(spec, owner)) checkPlacement(mix, spec, owner);
  return owner;
}

/** The spec an owner's voice is cued with. */
export function ownerVoice<I, O>(spec: OwnerSpec<I>): VoiceSpec<I, O> {
  if ((spec as { loop?: unknown }).loop !== undefined)
    throw new Error('blits: an owner does not loop: a pass would have to restart its children');
  return { ...spec, patch: ownerPatch as Patch<I, O, unknown> };
}

/**
 * Cues an arc's owner by `given` and its parts' voices, whose specs `checkCue` gave, together: every
 * callback is asked for them all before the mix takes any, so one that throws leaves no arc behind.
 */
export function cueParts<I, O>(
  mix: Mixer<I, O>,
  given: OwnerSpec<I>,
  arc: Arc,
  parts: readonly { spec: Cued<I, O>; part: number }[],
): OwnerHandle<I> {
  const spec = checkCue(mix, ownerVoice<I, O>(given));
  const parent = holderOf(mix, spec);
  const named = parts.map((p) => namedOf(mix, p.spec));
  const owner = make(mix, parent, spec, { arc });
  const held: OwnerHandle<I> = handle(mix, owner) as VoiceHandle<I, O> & OwnerHandle<I>;
  owner.handle = held;
  const voices = parts.map(({ spec, part }, i) =>
    make(mix, owner, { ...spec, owner: held }, { part, named: named[i] }),
  );
  take(mix, parent, [owner], voices);
  return held;
}

/**
 * Cues the members of a blend together, each spec checked as `cue` would and its subjects `named`:
 * every callback is asked for them all, and their span's fit about them all, before the mix takes
 * any, so one that throws leaves none playing.
 */
export function cueBlend<I, O>(
  mix: Mixer<I, O>,
  specs: readonly Cued<I, O>[],
  named: readonly (Named<I> | null)[],
  blends: readonly NonNullable<Voice<I, O>['blend']>[],
): VoiceHandle<I, O>[] {
  const first = specs[0];
  if (first === undefined) return [];
  const owner = first.owner === undefined ? null : ownerOf(mix, first.owner);
  const voices = specs.map((spec, i) =>
    make(mix, owner, spec, { blend: blends[i], named: named[i] }),
  );
  return take(mix, owner, voices);
}

/** Runs `fn` for a blend's member `i`; what it throws is thrown again with the member's index and its cause. */
export function asMember<T>(i: number, name: string | undefined, fn: () => T): T {
  try {
    return fn();
  } catch (cause) {
    const label = name === undefined ? '' : ` (${JSON.stringify(name)})`;
    const reason = cause instanceof Error ? cause.message : String(cause);
    throw Object.assign(new Error(`blits: blend member ${i}${label}: ${reason}`, { cause }), {
      member: i,
    });
  }
}

/** The subjects a spec names, its `stagger` asked for each; null for one that names none. */
export function namedOf<I, O>(mix: Mixer<I, O>, spec: Cued<I, O>): Named<I> | null {
  return spec.subjects ? new Named(spec.subjects, spec.stagger, mix.recent, mix) : null;
}

/** Makes a checked spec's voice, which `take` puts in the mix: until then nothing outside it knows. */
function make<I, O>(
  mix: Mixer<I, O>,
  owner: Voice<I, O> | null,
  spec: Cued<I, O>,
  setup: Setup<I, O>,
): Voice<I, O> {
  const patch = spec.patch;
  const anchor = spec.anchor;
  const anchored = anchorsStart(anchor);
  // A voice an owner holds is placed on the owner's clock: ms from when it starts.
  const local = owner === null ? mix.sampled : ownerReading(owner, mix.sampled);
  const start = cueStart(mix, spec, owner, local, anchored);
  // Asks where the cue put it, not what its spec gives: any anchor, a span's fit, a start ahead and
  // a mix dozing until its next sync all leave it short of its cue.
  // Arc parts were checked together against their owner’s opening reading.
  if (setup.part === undefined && spec.replaces !== undefined)
    checkReplaces(
      spec,
      anchor === undefined &&
        Number.isFinite(start) &&
        startsNow(mix, owner, start, firstCueTime(local, owner)),
    );
  const voice = new Voice<I, O>(
    mix.transport.takeId(),
    spec,
    patch,
    spec.fade ?? noFade,
    local,
    start,
    mix.slotOf,
    mix.channels,
    mix.opts.host,
    mix.send,
    owner,
    setup.named === undefined ? namedOf(mix, spec) : setup.named,
  );
  if (voice.state === 'live' && !startsAtCue(mix, voice, local)) voice.state = 'pending';
  voice.offset = begunOffset(mix.clock);
  voice.cuedOnDrive = drivePoint(mix.clock.drive);
  if (setup.fitting !== undefined) voice.fitting = setup.fitting;
  if (setup.part !== undefined) {
    voice.part = setup.part;
    voice.stopsAt = stopOf(owner as Voice<I, O>, voice);
  }
  if (setup.blend !== undefined) voice.blend = setup.blend;
  if (setup.arc !== undefined) {
    voice.arc = setup.arc;
    voice.hold = setup.arc.hold;
    if (setup.arc.blend > 0 && mix.reduced)
      voice.stilled = { list: [Number.NEGATIVE_INFINITY], n: 1 };
  }
  if (owner?.fitting) checkChild(spec, voice);
  if (owner === null) {
    const anchor = spec.anchor;
    const start = anchor?.start ?? anchor?.in;
    const out = anchor?.out ?? anchor?.end;
    if (typeof start === 'number') voice.hostStart = hostTime(mix.clock, start);
    if (typeof out === 'number') voice.hostOut = hostTime(mix.clock, out);
    if (spec.start !== undefined && voice.state === 'pending')
      voice.pinned = hostTime(mix.clock, spec.start);
  }
  confine(mix, voice);
  return voice;
}

/**
 * Puts voices just made under `owner` into the mix together, giving their handles, then `parts`, made
 * under one of them. The host is asked all it is asked for any of them first.
 */
function take<I, O>(
  mix: Mixer<I, O>,
  owner: Voice<I, O> | null,
  voices: readonly Voice<I, O>[],
  parts: readonly Voice<I, O>[] = [],
): VoiceHandle<I, O>[] {
  const transport = mix.transport;
  // Placing them reads marks, which ask `reduce`: asked once, before any joins the mix, so one that
  // throws leaves nothing behind. Hushed whole, so an onWake listener reads a blend or an arc made,
  // not its first voices.
  const reduced = mix.beginCall();
  try {
    // A span is cued alone.
    const span = voices.length === 1 && voices[0]?.fitting ? voices[0] : null;
    const own = span === null ? null : trialOwn(mix, span);
    const all = parts.length === 0 ? voices : [...voices, ...parts];
    const places = owner?.fitting != null || all.some((v) => v.spec.anchor !== undefined);
    const taking = replacing(mix, all);
    const rehearsed =
      !mix.projecting && ((places && floorsMayMove(mix, voices)) || replacementFits(taking));
    if (!rehearsed && owner?.fitting) trialFit(mix, owner, voices);
    if (taking !== undefined && !mix.projecting && !transport.replaying)
      checkLoans(mix, all, taking);
    if (rehearsed) rehearse(mix, voices, parts, taking, own);
    enter(mix, owner, voices, taking);
    const handles = voices.map((voice) => taken(mix, voice, own));
    const partHandles = parts.map((part) => {
      enterPart(mix, part, taking);
      return taken(mix, part, null);
    });
    if (taping(mix)) {
      // A host velocity callback may explicitly probe its live mix. A read ahead of an arc uses
      // the answers the original batch took before changing either of its donors.
      const loans =
        parts.length === 0 || taking === undefined
          ? undefined
          : all.map((voice) => taking.get(voice)?.lent);
      recordCue(mix, handles, partHandles, loans);
    }
    return handles;
  } finally {
    dropTrial();
    mix.endCall(reduced);
  }
}

/** Whether a takeover can refit a span that asks the host for its layout. */
function replacementFits<I, O>(
  taking: ReadonlyMap<Voice<I, O>, Replacing<I, O>> | undefined,
): boolean {
  if (taking === undefined) return false;
  for (const { going } of taking.values())
    for (const donor of going.keys())
      for (let owner = donor.owner; owner !== null; owner = owner.owner)
        if (owner.fitting !== null && owner.fitting.fit !== defaultFit) return true;
  return false;
}

/**
 * Plays a cue out on copies of the mixes, so every fit its placing asks, of any span in the mix, is
 * asked before the mix takes the cue. One that throws leaves nothing behind, and the cue then takes
 * the plans given here.
 */
function rehearse<I, O>(
  mix: Mixer<I, O>,
  voices: readonly Voice<I, O>[],
  parts: readonly Voice<I, O>[],
  taking: ReadonlyMap<Voice<I, O>, Replacing<I, O>> | undefined,
  own: ReturnType<typeof trialOwn> | null,
): void {
  const { copies } = standingCopies(mix.transport);
  const to = copies.get(mix as unknown as Mixer<unknown, unknown>) as unknown as Mixer<I, O>;
  const made = new Map<Voice<I, O>, Voice<I, O>>();
  const copied = (voice: Voice<I, O>): Voice<I, O> => {
    const copy = aheadOf(mix, to, voice);
    made.set(voice, copy);
    return copy;
  };
  const takingThere = (): Map<Voice<I, O>, Replacing<I, O>> | undefined => {
    if (taking === undefined) return undefined;
    const there = new Map<Voice<I, O>, Replacing<I, O>>();
    for (const [voice, one] of taking) {
      const copy = made.get(voice);
      if (copy === undefined) continue;
      const going = new Map<Voice<I, O>, I[]>();
      for (const [v, subjects] of one.going) {
        const leaving = made.get(v) ?? cuedById(to, v.id);
        if (leaving !== undefined) going.set(leaving, subjects);
      }
      there.set(copy, { ...one, going });
    }
    return there;
  };
  const reduced = to.holdReduced(mix.reduced);
  try {
    rehearsing(() => {
      const there = voices.map(copied);
      enter(to, there[0]?.owner ?? null, there, takingThere());
      if (own !== null) {
        takeTrial(own);
        refit(to, there[0] as Voice<I, O>);
      }
      for (const part of parts) enterPart(to, copied(part), takingThere());
    });
  } finally {
    to.freeReduced(reduced);
  }
}

/** Finishes the cue of a voice the mix has just taken, a span's by its trial fit `own`, giving its handle. */
function taken<I, O>(
  mix: Mixer<I, O>,
  voice: Voice<I, O>,
  own: ReturnType<typeof trialOwn> | null,
): VoiceHandle<I, O> {
  // What the voice sets outside itself, on a motion other mixes may play and on the GPU side, it
  // sets only once the mix has taken it.
  motionChannel(mix.kit, voice.patch, true);
  if (voice.named?.ordered != null) mix.delayed?.(voice);
  if (own !== null) {
    takeTrial(own);
    refit(mix, voice);
  }
  // An arc's owner has its handle already, which its parts' specs name.
  const h = (voice.handle ?? handle(mix, voice)) as VoiceHandle<I, O>;
  voice.handle = h;
  return h;
}

function anchorsStart(anchor: { start?: unknown; in?: unknown } | undefined): boolean {
  return anchor?.start !== undefined || anchor?.in !== undefined;
}

/** Where an unplaced cue first sits on its owner's clock (or the mix clock). */
export function cueStart<I, O>(
  mix: Mixer<I, O>,
  spec: { start?: number; anchor?: { start?: unknown; in?: unknown } },
  owner: Voice<I, O> | null,
  local: number,
  anchored = anchorsStart(spec.anchor),
): number {
  return anchored || owner?.fitting
    ? Number.POSITIVE_INFINITY
    : owner !== null
      ? (spec.start ?? (local > 0 ? local : 0))
      : spec.start !== undefined
        ? mixAt(mix, hostTime(mix.clock, spec.start))
        : Number.isNaN(mix.sampled)
          ? 0
          : dozes(mix)
            ? Number.POSITIVE_INFINITY
            : mix.sampled;
}

/**
 * Refuses a spec for what it decides by itself, before its owner or placement are looked at, and
 * gives it as the engine reads it, with its role set. A cue made of several voices asks it of each
 * before it cues any.
 */
export function checkCue<I, O>(
  mix: Mixer<I, O>,
  given: VoiceSpec<I, O>,
  blend = false,
): Cued<I, O> {
  const read = readSpec(given);
  if (read.patch !== ownerPatch && !boundsCue({ spec: read })) mix.checkEngine(read.patch);
  const spec = blend ? read : roleOf(mix, read);
  checkPatch(mix, spec);
  checkWithin(mix, spec);
  if (spec.fade?.in !== undefined) rampTime(spec.fade.in);
  if (spec.fade?.out !== undefined) rampTime(spec.fade.out);
  axisWeights(spec.axes, spec.patch.writes, mix.slotOf, mix.channels);
  return spec;
}

const noFade: FadeSpec = Object.freeze({});

// Apart from `cue`, whose body would otherwise make this closure's context on every call.
function recordCue<I, O>(
  mix: Mixer<I, O>,
  handles: readonly VoiceHandle<I, O>[],
  parts: readonly VoiceHandle<I, O>[],
  loans: readonly (Map<I, number[]> | undefined)[] | undefined,
): void {
  // By handle, so paging can replace the parked instances before the entire cue replays.
  const parked = (h: VoiceHandle<I, O>): Voice<I, O> => VoiceHandle.voiceOf(h) ?? lost(h);
  record(
    mix,
    'cue',
    (stage) => {
      const to = stage.mix(mix);
      if (to === undefined) return;
      const first = handles.map(parked);
      const rest = parts.map(parked);
      if (to === mix) recue(to, first, rest);
      else {
        const copies = first.map((voice) => aheadOf(mix, to, voice));
        const arc = copies[0];
        recue(
          to,
          copies,
          rest.map((voice) => aheadOf(mix, to, voice, arc)),
          loans,
        );
      }
    },
    false,
    undefined,
    undefined,
    (ahead) => {
      for (const h of handles) VoiceHandle.recorded(h, ahead);
      for (const h of parts) VoiceHandle.recorded(h, ahead);
    },
  );
}

/** Refuses a patch writing a channel `kit` lacks, or holds as another kind than it was written for. */
export function fitsKit<I, O, S, H>(patch: Patch<I, O, S, H>, kit: Kit<O>): void {
  for (const channel of patch.writes) {
    if (!Object.hasOwn(kit, channel))
      throw new Error(`blits: kit has no channel ${String(channel)}, which this patch writes`);
    const wanted = ownChannel(patch.kit, channel as keyof O) as Channel<unknown> | undefined;
    const here = kit[channel] as Channel<unknown>;
    checkFold(here, channel);
    sameKind(channel, wanted, here, 'patch');
  }
  // A copy's wave may carry another kit than the copy does, and it is the wave's that it swings by.
  const plan = wavePlanOf(patch);
  // A loop, as a closure here would cost every cue a scope, waves or none.
  if (plan !== undefined)
    for (let i = 0; i < plan.writes.length; i++) {
      const channel = plan.writes[i] as string;
      sameKind(channel, plan.channels[i], kit[channel as keyof O] as Channel<unknown>, 'wave');
    }
}

/** Refuses a channel of another kind than `what` was written for, or another object where it has none. */
function sameKind(
  channel: PropertyKey,
  wanted: Channel<unknown> | undefined,
  here: Channel<unknown>,
  what: string,
): void {
  if (wanted === undefined || wanted === here) return;
  const kind = compatibleKind(wanted);
  const current = compatibleKind(here);
  if (kind === undefined || kind !== current)
    throw new Error(
      `blits: channel ${String(channel)} is ${current ?? 'a custom channel'} in this kit, but the ${what} was written for ${kind ?? 'a custom channel'}`,
    );
}

/**
 * The spec with its `role` set from a tag the mix declares a role, where it carries one.
 */
export function roleOf<I, O, S extends Pick<VoiceSpec<I, O>, 'tags' | 'role'>>(
  mix: Mixer<I, O>,
  spec: S,
): S {
  const roles = mix.roleTags;
  const tags = spec.tags;
  if (roles === undefined || tags === undefined) return spec;
  let role = spec.role;
  for (const tag of tags) {
    if (!roles.includes(tag) || tag === role) continue;
    if (role !== undefined)
      throw new Error(`blits: a voice plays one role, not both ${role} and ${tag}`);
    role = tag;
  }
  return role === spec.role ? spec : { ...spec, role };
}

/**
 * Refuses a spec for what its patch decides: one the mix cannot play, or whose `from`, `hits` or
 * `marks` the patch does not fit. A blend asks it of every member before it cues any.
 */
export function checkPatch<I, O>(mix: Mixer<I, O>, spec: Cued<I, O>): void {
  const patch = spec.patch;
  waveWrites(patch);
  // A copy of a keys patch is built, and so checked, here rather than partway into the cue.
  playable(mix, spec);
  if (patch.form === 'keys' && patch.keys) builtFor(patch, mix.slotOf, mix.channels);
  if (spec.from === 'current' && patch.form !== 'keys')
    throw new Error("blits: from: 'current' needs a keys patch");
  const owner = patch === (ownerPatch as Patch<I, O, unknown>);
  if (spec.remap !== undefined && motionOf<I>(patch) !== undefined)
    throw new Error('blits: a motion runs by its own laws, not a phase, so it takes no remap');
  const pass =
    spec.remap === undefined || owner ? patch.duration : remapLength(spec.remap, patch.duration);
  if (spec.remap !== undefined && owner) remapFor(spec.remap, 0, true);
  if (spec.hits !== undefined) checkHits(spec.hits, pass);
  if (spec.marks !== undefined) checkMarks(spec.marks, pass);
}

/** Refuses a wave that does not declare every channel its plan writes. */
export function waveWrites<I, O, S, H>(patch: Patch<I, O, S, H>): void {
  for (const channel of wavePlanOf(patch)?.writes ?? [])
    if (!patch.writes.some((key) => String(key) === channel))
      throw new Error(`blits: the wave has depth for ${channel}; set the patch's writes to match`);
}

/** The fields a patch `reads` that `host` does not have. */
export function hostLacks<I, O, S, H>(patch: Patch<I, O, S, H>, host: unknown): readonly string[] {
  const { reads } = patch;
  if (reads === undefined) return NONE;
  if (host === undefined || host === null) return reads;
  // A primitive reads its wrapper's fields, as a string's `length`.
  const fields = Object(host) as object;
  return reads.filter((field) => !(field in fields));
}

const NONE: readonly string[] = [];

/** Refuses a spec whose patch the mix cannot play, or whose state its history cannot keep. */
export function playable<I, O>(mix: Mixer<I, O>, spec: Cued<I, O>): void {
  const patch = spec.patch;
  const loop = spec.loop;
  if (typeof loop === 'number' && !(Number.isInteger(loop) && loop >= 1))
    refuse('cue', 'loop', 'true, false or a whole number of passes', loop);
  if (spec.rate !== undefined) finiteRate(spec.rate);
  if (Number.isNaN(spec.start)) refuse('cue', 'start', 'a time in ms', spec.start);
  if (spec.seek !== undefined && !Number.isFinite(spec.seek))
    refuse('cue', 'seek', 'a finite number of ms', spec.seek);
  if (spec.stepMs !== undefined && !(spec.stepMs >= 0 && spec.stepMs < Number.POSITIVE_INFINITY))
    refuse('cue', 'stepMs', 'a finite number of ms, 0 or more', spec.stepMs);
  checkedCatchUp(spec.catchUp, mix.projecting || mix.opts.history !== undefined);
  if (typeof spec.weight === 'number') plainWeight(spec.weight);
  fitsKit(patch, mix.kit);
  motionChannel(mix.kit, patch, false);
  for (const field of hostLacks(patch, mix.opts.host))
    throw new Error(`blits: the patch reads host.${field}, which this mix's host lacks`);
  if (
    mix.transport.pager !== null &&
    patchKeeps(patch) &&
    (patch.pack === undefined || patch.unpack === undefined)
  )
    throw new Error(
      "blits: this mix's history has a store, which keeps a stateful patch's state as data; give the patch pack and unpack",
    );
  if (spec.as !== undefined && mix.transport.pager !== null && !mix.opts.history?.revive)
    throw new Error('blits: a voice cued with as needs history.revive to rebuild it from');
}

export function motionChannel<I, O, S, H>(
  kit: Kit<O>,
  patch: Patch<I, O, S, H>,
  apply: boolean,
  motion = motionOf<I>(patch),
): void {
  if (motion === undefined) return;
  const channel = patch.writes[0] as keyof O;
  const ch = kit[channel] as Channel<unknown>;
  const rest = ch.rest;
  const space = spaceOf(ch) ?? null;
  const turns = turnsOf(ch);
  const scalar = typeof rest === 'number';
  // One with no rest, space or turns does not say whether it holds a number. It is a line all the
  // same, so a patch last cued on another kit's angle or space leaves that behind.
  const says =
    scalar || Array.isArray(rest) || ArrayBuffer.isView(rest) || space !== null || turns !== null;
  const holdsNumber = says ? scalar : undefined;
  const ownSpace = scalar ? null : space;
  if (apply) motion.cuedOn(String(channel), holdsNumber, ownSpace, turns, coverageOf(ch));
  else motion.checkChannel(String(channel), holdsNumber, ownSpace, turns);
}

function startsAtCue<I, O>(mix: Mixer<I, O>, voice: Voice<I, O>, local: number): boolean {
  return hasStarted(voice, local, mix.sampled) && startsNow(mix, voice.owner, voice.start, local);
}

/** Before the first sync, a top-level cue is made at mix time zero. */
export function firstCueTime<I, O>(local: number, owner: Voice<I, O> | null): number {
  return Number.isNaN(local) && owner === null ? 0 : local;
}

/** Whether a voice cued now under `owner`, whose clock reads `local`, starts at once from `start`. */
export function startsNow<I, O>(
  mix: Mixer<I, O>,
  owner: Voice<I, O> | null,
  start: number,
  local: number,
): boolean {
  if (!ownerBegun(owner, mix.sampled)) return false;
  if (startsOn(owner, start, local, mix.sampled)) return true;
  // A backward owner just cued at zero carries its zero-start child out on the first pass.
  return (
    start === 0 &&
    local === 0 &&
    owner !== null &&
    owner.cuedSeq === mix.transport.seq &&
    owner.spec.seek === undefined &&
    (owner.spec.rate ?? 1) < 0 &&
    owner.seeks === owner.cueSeeks
  );
}

/**
 * A voice parked by a seek, cued again as the mix plays past its cue, on the handle it had. A span's
 * child waits for the fit its cue makes again, as it did when first cued: its start is the last fit's.
 */
function recue<I, O>(
  mix: Mixer<I, O>,
  voices: Voice<I, O>[],
  parts: Voice<I, O>[],
  loans?: readonly (Map<I, number[]> | undefined)[],
): void {
  const owner = voices[0]?.owner ?? null;
  const sleep = replayWake(mix);
  if (sleep !== undefined && owner === null)
    for (const voice of voices)
      if (voice.spec.start === undefined && !anchorsStart(voice.spec.anchor)) {
        voice.start = Number.POSITIVE_INFINITY;
        voice.anchorNow = voice.start;
      }
  const taking = replacing(mix, parts.length === 0 ? voices : [...voices, ...parts], loans);
  if (!owner?.fitting)
    for (const voice of voices)
      if (!anchorsStart(voice.spec.anchor) && startsAtCue(mix, voice, localNow(mix, voice)))
        voice.state = 'live';
  enter(mix, owner, voices, taking);
  for (const part of parts) enterPart(mix, part, taking);
}

/** Enters a part after its arc has been placed by its own cue. */
function enterPart<I, O>(
  mix: Mixer<I, O>,
  part: Voice<I, O>,
  taking: ReadonlyMap<Voice<I, O>, Replacing<I, O>> | undefined,
): void {
  const arc = part.owner as Voice<I, O>;
  part.state = startsAtCue(mix, part, ownerReading(arc, mix.sampled)) ? 'live' : 'pending';
  enter(mix, arc, [part], taking);
}

/** Each read ahead's own blends, by the live blend its copies' members were cued in. */
const blends = new WeakMap<object, Map<Blend<unknown, unknown>, Blend<unknown, unknown>>>();

/** A read ahead's copy of a voice a seek parked, as its cue left it, for the copy `to` to cue. */
function aheadOf<I, O>(
  mix: Mixer<I, O>,
  to: Mixer<I, O>,
  parked: Voice<I, O>,
  ownerCopy?: Voice<I, O>,
): Voice<I, O> {
  const copy = copyParked(mix, to, parked);
  if (parked.owner !== null) {
    const owner = ownerCopy ?? cuedById(to, parked.owner.id);
    if (owner === undefined || owner.holding === null)
      unplayable('a cue under an owner that has left');
    copy.owner = owner;
  }
  if (copy.holding !== null) copy.holding = new Holding();
  if (copy.blend !== null) {
    let own = blends.get(to);
    if (own === undefined) {
      own = new Map();
      blends.set(to, own);
    }
    ownBlend(own as unknown as Map<Blend<I, O>, Blend<I, O>>, copy as BlendMember<I, O>);
  }
  return copy;
}

function lost(h: { id: number }): never {
  throw new Error(
    `blits: voice ${h.id} is paged out, and the seek that plays its cue again did not load it`,
  );
}

/**
 * Puts voices just made, or parked by a seek, into the mix under `owner`. A span holding them is
 * fitted once with them all, as its trial was, and asked about no fewer. `taking` is what `replacing`
 * read for them.
 */
function enter<I, O>(
  mix: Mixer<I, O>,
  owner: Voice<I, O> | null,
  voices: readonly Voice<I, O>[],
  taking: ReadonlyMap<Voice<I, O>, Replacing<I, O>> | undefined,
): void {
  for (const voice of voices) join(mix, voice, taking?.get(voice));
  try {
    if (owner?.fitting) refit(mix, owner);
  } catch (error) {
    // A sync's tape cursor keeps the cue. The next sync finishes its fit before advancing.
    if (owner !== null && mix.syncing && mix.transport.seekEffects === null && !mix.projecting) {
      mix.transport.finishBeforeSync(() => {
        if (!mix.dropped && voices.some((voice) => mix.cued.includes(voice))) refit(mix, owner);
      });
    }
    throw error;
  } finally {
    for (const voice of voices) {
      const joinedPlaying = voice.begunSeq === voice.cuedSeq && voice.state !== 'pending';
      if (voice.joinedPlaying !== joinedPlaying) {
        voice.joinedPlaying = joinedPlaying;
        forgetStart(voice);
      }
      // A joined voice needs its first controls and a due entry even when its fit is still owed.
      if (mix.opts.history) {
        voice.log = [];
        voice.note(Number.NEGATIVE_INFINITY, Number.NEGATIVE_INFINITY);
        voice.first ??= voice.log[0] as Controls;
      }
      schedule(mix, voice);
    }
  }
}

/** Puts one voice on every list of the mix it belongs on, and places it by its anchors. */
function join<I, O>(
  mix: Mixer<I, O>,
  voice: Voice<I, O>,
  taking: Replacing<I, O> | undefined,
): void {
  const spec = voice.spec;
  if (spec.stagger !== undefined && mix.replaying && voice.staggers === null)
    voice.staggers = mix.staggerJournals.get(voice.id) ?? null;
  const owner = voice.owner;
  const anchor = spec.anchor;
  const anchored = anchorsStart(anchor);
  const motion = voice.motion;
  unpark(mix.transport, voice);
  listBall(mix, voice);
  regain(voice);
  if (owner !== null) adopt(owner, voice);
  if (taking !== undefined) replace(mix, voice, taking);
  if (voice.blend !== null && !voice.blend.of.members.includes(voice))
    voice.blend.of.members.push(voice);
  // A child held for its owner to place it, as an open arc's exit is, waits for that, not a wake.
  if (
    voice.start === Number.POSITIVE_INFINITY &&
    spec.start === undefined &&
    owner === null &&
    !anchored &&
    Number.isNaN(voice.pinned)
  ) {
    voice.waking = true;
    voice.sleep = replayWake(mix) ?? (mix.tape === undefined ? undefined : sleepOf(mix));
    mix.waking = true;
  }
  if (!Number.isNaN(mix.sampled)) {
    voice.cuedAt = mix.sampled;
    voice.cueOwnerTime =
      owner !== null && heading(owner, mix.sampled, true) === 0
        ? ownerReading(owner, mix.sampled)
        : undefined;
    voice.cuedAfter = lastOrder();
    voice.cuedSeq = mix.transport.seq;
    voice.cueSeeks = voice.seeks;
    noteCue(voice, beforeRead(mix));
    voice.opened = mix.sampled;
    voice.joinedPlaying = voice.state !== 'pending';
    if (voice.joinedPlaying) {
      voice.begunSeq = mix.transport.seq;
      noteBegun(voice, beforeRead(mix));
      if (owner !== null && voice.holding !== null) startedAt(voice, mix.sampled);
    }
  }
  voice.placing = anchored;
  // A start the host gave by its own clock, where the mix's rate puts it.
  pinVoice(mix, voice);
  if (voice.freezesBefore && !Number.isNaN(voice.opened)) openWaiting(mix, voice);
  // A read ahead's copy leaves the patch asking the live mix for its time.
  if (motion !== undefined && !mix.projecting) {
    mix.playing.set(motion, (mix.playing.get(motion) ?? 0) + 1);
    mix.owner ??= motionOwner(new WeakRef(mix));
    if (motion.pagedBy !== mix.owner || motion.ownerId !== voice.id)
      motion.pagedBy?.archive(motion.ownerId);
    motion.playOn(mix.owner, voice.id);
  }
  // In id order, which a voice cued again after later ones keeps by going in at its place.
  insertById(mix.cued, voice);
  // A field no voice read before it is recorded from this frame on.
  if (voice.patch.reads !== undefined) mix.hostRead = -1;
  if (!mix.anyCalls && calls(voice, mix.channels)) mix.anyCalls = true;
  mix.markIx.add(mix, voice);
  scoredAdd(mix, voice);
  voice.sharing = mix.share?.shares(mix, voice) === true;
  enlist(mix, voice);
  changed(mix, voice);
  mix.stir();
  if (spec.from === 'current') {
    mix.wantsPose = true;
    mix.pullTrail?.settle();
  }
  if (anchor) {
    place(mix);
    if (
      !Number.isNaN(mix.sampled) &&
      voice.state === 'pending' &&
      startsAtCue(mix, voice, localNow(mix, voice))
    )
      begin(mix, voice, mix.sampled);
  }
}

function needsPlacementCheck<I, O>(spec: Cued<I, O>, owner: Voice<I, O> | null): boolean {
  if (spec.anchor !== undefined || spec.earliest !== undefined || owner?.fitting != null)
    return true;
  for (let v = owner; v !== null; v = v.owner) if (v.state === 'pending') return true;
  return false;
}

/** Refuses, before its voice is made, a patch's voice its owner's span could not fit, as `cue` would. */
export function checkFitted<I, O>(mix: Mixer<I, O>, spec: Cued<I, O>): void {
  if (spec.owner === undefined) return;
  const owner = ownerOf(mix, spec.owner);
  if (owner.arc) throw new Error('blits: an arc can own only the parts given to mix.arc');
  if (owner.fitting) checkPatchChild(spec);
}

/** Refuses, before its voice is made, a placement `cue` would, `pending` cued just before it. */
export function checkPlaced<I, O>(
  mix: Mixer<I, O>,
  spec: Cued<I, O>,
  pending: readonly Cued<I, O>[],
): void {
  const owner = spec.owner === undefined ? null : ownerOf(mix, spec.owner);
  if (needsPlacementCheck(spec, owner)) checkPlacement(mix, spec, owner, pending);
}

/** The owner a handle names, refused where it is not one of this mix's or has left. */
export function ownerOf<I, O>(mix: Mixer<I, O>, handle: OwnerHandle<I>): Voice<I, O> {
  const found = mix.owners?.find((v) => v.handle === handle);
  if (found === undefined)
    throw new Error('blits: owner is not a handle mix.owns returned on this mix');
  if (found.state === 'done') throw new Error('blits: that owner has left the mix');
  return found;
}
