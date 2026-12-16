import { refuse } from '../../refuse.js';
import type {
  Channel,
  FadeSpec,
  Kit,
  MixOptions,
  OwnerHandle,
  Patch,
  VoiceSpec,
} from '../../types.js';
import { remapFor, remapLength } from '../../values/motion/easing/remap.js';
import { wavePlanOf } from '../../values/motion/easing/wave.js';
import { spaceOf } from '../../values/motion/laws/spaces.js';
import { motionOf } from '../../values/motion/motion.js';
import { warnOnce } from '../../warn.js';
import { checkFold } from '../fold/blank.js';
import { enlist } from '../fold/roles/roster.js';
import { turnsOf } from '../fold/vec/axes.js';
import { beforeRead, noteBegun, noteCue } from '../history/seek/cut.js';
import { insertById } from '../history/sorted.js';
import { record, taping, unplayable } from '../history/tape/tape.js';
import { calls } from '../lanes/qualify.js';
import { checkMarks } from '../marks/marks.js';
import { scoredAdd } from '../marks/scored.js';
import { handle } from '../mix/hosts.js';
import type { Mixer } from '../mix/mixer.js';
import { type Blend, blendOf } from '../mix/signals/blend.js';
import { checkWithin, confine } from '../mix/signals/bound.js';
import { checkPlacement } from '../time/check.js';
import { rampTime } from '../time/clock.js';
import { startedAt } from '../time/origin.js';
import {
  adopt,
  Holding,
  heading,
  ownerPatch,
  ownerReading,
  starts,
  startsOn,
} from '../time/owner.js';
import { pin, place } from '../time/place.js';
import { localNow, mixAt } from '../time/resolve.js';
import { dropTrial, takeTrial, trialFit, trialOwn } from '../time/span-plan.js';
import { checkChild, checkPatchChild, type Fitting, refit } from '../time/spans.js';
import { checkHits } from '../time/transport/book-items.js';
import { dozing } from '../time/transport/doze.js';
import { schedule } from './due.js';
import { finiteRate, plainWeight, VoiceHandle } from './handle.js';
import { changed } from './records/chain.js';
import { begin, openWaiting, patchKeeps } from './records/held.js';
import { checkReplaces, replace } from './replaces.js';
import { cuedById, motionOwner } from './stagger/strays.js';
import { type Controls, Voice } from './voice.js';

export function cue<I, O>(
  mix: Mixer<I, O>,
  given: VoiceSpec<I, O>,
  setup?: { fitting?: Fitting; blend?: NonNullable<Voice<I, O>['blend']>; part?: number },
): VoiceHandle<I, O> {
  const spec = checkCue(mix, { ...given }, setup?.blend !== undefined);
  const patch = spec.patch;
  const anchor = spec.anchor;
  const owner = spec.owner === undefined ? null : ownerOf(mix, spec.owner);
  if (owner?.arc && setup?.part === undefined)
    throw new Error('blits: an arc can own only the parts given to mix.arc');
  if (anchor) checkPlacement(mix, spec, anchor, owner);

  const anchored = anchor !== undefined && (anchor.start !== undefined || anchor.in !== undefined);
  // A voice an owner holds is placed on the owner's clock: ms from when it starts.
  const local = owner === null ? mix.sampled : ownerReading(owner, mix.sampled);
  const start = cueStart(mix, spec, owner, local, anchored);
  if (spec.replaces !== undefined)
    checkReplaces(
      spec,
      !anchored &&
        !owner?.fitting &&
        ((spec.start === undefined && owner === null) ||
          startsOn(owner, start, Number.isNaN(local) && owner === null ? 0 : local, mix.sampled)),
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
    mix.recent,
    mix,
  );
  if (voice.state === 'live' && !startsAtCue(mix, voice, local)) voice.state = 'pending';
  voice.offset = mix.offset;
  if (voice.named?.ordered != null) mix.delayed?.(voice);
  if (setup?.fitting !== undefined) voice.fitting = setup.fitting;
  if (setup?.part !== undefined) voice.part = setup.part;
  if (patch === ownerPatch && mix.arcing !== null) {
    voice.arc = mix.arcing;
    voice.hold = mix.arcing.hold;
  }
  if (owner?.fitting) checkChild(spec, voice);
  if (mix.pace !== null && owner === null && spec.start !== undefined && voice.state === 'pending')
    voice.pinned = spec.start - mix.offset;
  confine(mix, voice);
  motionChannel(mix.kit, patch, true);
  const transport = mix.transport;
  // Placing it reads marks, which ask `reduce`: asked once, before it joins the mix, so one that
  // throws leaves nothing behind.
  const reduced = mix.holdReduced();
  transport.hushed++;
  try {
    if (setup?.blend !== undefined) voice.blend = setup.blend;
    const own = voice.fitting === null ? null : trialOwn(mix, voice);
    if (owner?.fitting) trialFit(mix, owner, voice);
    enter(mix, voice);
    if (own !== null) {
      takeTrial(own);
      refit(mix, voice);
    }
    const h = handle(mix, voice) as VoiceHandle<I, O>;
    voice.handle = h;
    if (taping(mix)) recordCue(mix, h);
    return h;
  } finally {
    dropTrial();
    mix.freeReduced(reduced);
    transport.unhush();
  }
}

/** Where an unplaced cue first sits on its owner's clock (or the mix clock). */
export function cueStart<I, O>(
  mix: Mixer<I, O>,
  spec: Pick<VoiceSpec<I, O>, 'start' | 'anchor'>,
  owner: Voice<I, O> | null,
  local: number,
  anchored = spec.anchor?.start !== undefined || spec.anchor?.in !== undefined,
): number {
  return anchored || owner?.fitting
    ? Number.POSITIVE_INFINITY
    : owner !== null
      ? (spec.start ?? (local > 0 ? local : 0))
      : spec.start !== undefined
        ? mixAt(mix, spec.start - mix.offset)
        : !Number.isNaN(mix.wokeTo)
          ? mix.wokeTo
          : Number.isNaN(mix.sampled)
            ? 0
            : dozing(mix)
              ? Number.POSITIVE_INFINITY
              : mix.sampled;
}

/**
 * Refuses a spec for what it decides by itself, before its owner or placement are looked at, and
 * gives it with its role set. A cue made of several voices asks it of each before it cues any.
 */
export function checkCue<I, O>(
  mix: Mixer<I, O>,
  given: VoiceSpec<I, O>,
  blend = false,
): VoiceSpec<I, O> {
  mix.checkEngine(given.patch);
  const spec = blend ? given : roleOf(mix, given);
  checkPatch(mix, spec);
  if (spec.subjects !== undefined && spec.target !== undefined)
    throw new Error('blits: a voice takes target or subjects, not both');
  checkWithin(mix, spec);
  if (spec.fade?.in !== undefined) rampTime(spec.fade.in);
  if (spec.fade?.out !== undefined) rampTime(spec.fade.out);
  return spec;
}

const noFade: FadeSpec = Object.freeze({});

// Apart from `cue`, whose body would otherwise make this closure's context on every call.
function recordCue<I, O>(mix: Mixer<I, O>, h: VoiceHandle<I, O>): void {
  // By its handle, so a voice a history store paged out and a seek revived is the one cued again.
  record(
    mix,
    'cue',
    (stage) => {
      const parked = VoiceHandle.voiceOf(h) ?? lost(h);
      const to = stage.mix(mix);
      if (to === mix) recue(mix, parked);
      else if (to !== undefined) recue(to, aheadOf(to, parked));
    },
    false,
    undefined,
    undefined,
    (tape, id, stamp) => VoiceHandle.recorded(h, tape, id, stamp),
  );
}

/** Refuses a patch writing a channel `kit` lacks, or holds as another kind than it was written for. */
export function fitsKit<I, O, S, H>(patch: Patch<I, O, S, H>, kit: Kit<O>): void {
  for (const channel of patch.writes) {
    if (!Object.hasOwn(kit, channel))
      throw new Error(`blits: kit has no channel ${String(channel)}, which this patch writes`);
    const wanted = patch.kit?.[channel] as Channel<unknown> | undefined;
    const here = kit[channel] as Channel<unknown>;
    checkFold(here, channel);
    if (wanted && wanted !== here && (wanted.kind === undefined || wanted.kind !== here.kind))
      throw new Error(
        `blits: channel ${String(channel)} is ${here.kind ?? 'a custom channel'} in this kit, but the patch was written for ${wanted.kind ?? 'a custom channel'}`,
      );
  }
}

/**
 * The spec with its `role` set from `locus`, the name `role` had before, or from a tag the mix
 * declares a role, where it carries one.
 */
export function roleOf<I, O>(mix: Mixer<I, O>, given: VoiceSpec<I, O>): VoiceSpec<I, O> {
  let spec = given;
  if (spec.locus !== undefined) {
    if (spec.role !== undefined && spec.role !== spec.locus)
      throw new Error(
        `blits: a voice plays one role, not both role ${spec.role} and locus ${spec.locus}; locus is role's old name`,
      );
    warnOnce(mix, 'locus is renamed role; cue the voice with role', 'locus');
    const { locus, ...rest } = spec;
    spec = { ...rest, role: locus };
  }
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

/** The tags `opts` declares roles, from `roles` or `loci`, the name `roles` had before. */
export function roleTags(opts: MixOptions): readonly string[] | undefined {
  const { roles, loci } = opts;
  if (loci === undefined) return roles;
  if (roles !== undefined && (roles.length !== loci.length || roles.some((r, i) => r !== loci[i])))
    throw new Error("blits: a mix takes roles or loci, not both; loci is roles' old name");
  warnOnce(opts, 'the mix option loci is renamed roles; make the mix with roles');
  return loci;
}

/**
 * Refuses a spec for what its patch decides: one the mix cannot play, or whose `from`, `hits` or
 * `marks` the patch does not fit. A blend asks it of every member before it cues any.
 */
export function checkPatch<I, O>(mix: Mixer<I, O>, spec: VoiceSpec<I, O>): void {
  const patch = spec.patch;
  waveWrites(patch);
  playable(mix, spec);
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

/** Refuses a spec whose patch the mix cannot play, or whose state its history cannot keep. */
export function playable<I, O>(mix: Mixer<I, O>, spec: VoiceSpec<I, O>): void {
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
  if (spec.catchUp !== undefined && spec.catchUp !== 'exact' && spec.catchUp !== 'fresh')
    throw new RangeError(`blits: catchUp takes 'exact' or 'fresh', not ${String(spec.catchUp)}`);
  if (typeof spec.weight === 'number') plainWeight(spec.weight);
  fitsKit(patch, mix.kit);
  motionChannel(mix.kit, patch, false);
  if (patch.reads) {
    const host = mix.opts.host;
    for (const field of patch.reads)
      if (
        (typeof host !== 'object' && typeof host !== 'function') ||
        host === null ||
        !(field in host)
      )
        throw new Error(`blits: the patch reads host.${field}, which this mix's host lacks`);
  }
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
  if (
    !scalar &&
    !Array.isArray(rest) &&
    !ArrayBuffer.isView(rest) &&
    space === null &&
    turns === null
  )
    return;
  const ownSpace = scalar ? null : space;
  if (apply) motion.cuedOn(String(channel), scalar, ownSpace, turns);
  else motion.checkChannel(String(channel), scalar, ownSpace, turns);
}

function startsAtCue<I, O>(mix: Mixer<I, O>, voice: Voice<I, O>, local: number): boolean {
  if (starts(voice, local, mix.sampled)) return true;
  const owner = voice.owner;
  // A backward owner just cued at zero carries its zero-start child out on the first pass.
  return (
    voice.start === 0 &&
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
function recue<I, O>(mix: Mixer<I, O>, voice: Voice<I, O>): void {
  const owner = voice.owner;
  if (!owner?.fitting && startsAtCue(mix, voice, localNow(mix, voice))) voice.state = 'live';
  enter(mix, voice);
}

/** Each read ahead's own blends, by the live blend its copies' members were cued in. */
const blends = new WeakMap<object, Map<Blend<unknown, unknown>, Blend<unknown, unknown>>>();

/** A read ahead's copy of a voice a seek parked, as its cue left it, for the copy `to` to cue. */
function aheadOf<I, O>(to: Mixer<I, O>, parked: Voice<I, O>): Voice<I, O> {
  const copy = parked.copy(() => undefined);
  if (parked.owner !== null) {
    const owner = cuedById(to, parked.owner.id);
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
    const live = copy.blend.of as Blend<unknown, unknown>;
    let of = own.get(live) as Blend<I, O> | undefined;
    if (of === undefined) {
      of = blendOf(copy.blend.of.by, copy.blend.of.stops);
      own.set(live, of as Blend<unknown, unknown>);
    }
    copy.blend = { ...copy.blend, of };
  }
  return copy;
}

function lost(h: { id: number }): never {
  throw new Error(
    `blits: voice ${h.id} is paged out, and the seek that plays its cue again did not load it`,
  );
}

/** Puts a voice just made, or parked by a seek, into the mix. */
function enter<I, O>(mix: Mixer<I, O>, voice: Voice<I, O>): void {
  const spec = voice.spec;
  const owner = voice.owner;
  const anchor = spec.anchor;
  const anchored = anchor !== undefined && (anchor.start !== undefined || anchor.in !== undefined);
  const motion = voice.motion;
  voice.parked = false;
  const finishReplacement = spec.replaces === undefined ? undefined : replace(mix, voice);
  if (owner !== null) adopt(owner, voice);
  finishReplacement?.();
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
    mix.waking = true;
  }
  if (!Number.isNaN(mix.sampled)) {
    voice.cuedAt = mix.sampled;
    voice.cueOwnerTime =
      owner !== null && heading(owner, mix.sampled, true) === 0
        ? ownerReading(owner, mix.sampled)
        : undefined;
    voice.cuedSeq = mix.transport.seq;
    voice.cueSeeks = voice.seeks;
    noteCue(voice, beforeRead(mix));
    voice.opened = mix.sampled;
    if (voice.state !== 'pending') {
      voice.begunSeq = mix.transport.seq;
      noteBegun(voice, beforeRead(mix));
      if (owner !== null && voice.holding !== null) startedAt(voice, mix.sampled);
    }
  }
  voice.placing = anchored;
  // A start the host gave by its own clock, where the mix's rate puts it.
  if (!Number.isNaN(voice.pinned) && voice.state === 'pending') pin(mix, voice, voice.pinned);
  if (voice.freezesBefore && !Number.isNaN(voice.opened)) openWaiting(mix, voice);
  // A read ahead's copy leaves the patch asking the live mix for its time.
  if (motion !== undefined && !mix.projecting) {
    mix.playing.set(motion, (mix.playing.get(motion) ?? 0) + 1);
    mix.owner ??= motionOwner(new WeakRef(mix));
    if (motion.pagedBy !== mix.owner || motion.ownerId !== voice.id)
      motion.pagedBy?.archive(motion.ownerId);
    motion.owner = mix.owner;
    motion.pagedBy = mix.owner;
    motion.ownerId = voice.id;
    motion.playOn(mix.owner);
  }
  // In id order, which a voice cued again after later ones keeps by going in at its place.
  insertById(mix.cued, voice);
  if (!mix.anyCalls && calls(voice, mix.channels)) mix.anyCalls = true;
  mix.markIx.add(mix, voice);
  scoredAdd(mix, voice);
  voice.sharing = mix.share?.shares(mix, voice) === true;
  enlist(mix, voice);
  changed(mix, voice);
  mix.stir();
  if (spec.from === 'current') mix.wantsPose = true;
  if (anchor) {
    place(mix);
    if (
      !Number.isNaN(mix.sampled) &&
      voice.state === 'pending' &&
      startsAtCue(mix, voice, localNow(mix, voice))
    )
      begin(mix, voice, mix.sampled);
  }
  if (owner?.fitting) refit(mix, owner);
  // After placing, so the controls it starts with are where its anchors put it at the cue.
  if (mix.opts.history) {
    voice.log = [];
    voice.note(Number.NEGATIVE_INFINITY, Number.NEGATIVE_INFINITY);
    voice.first ??= voice.log[0] as Controls;
  }
  schedule(mix, voice);
}

/** Refuses, before its voice is made, a patch's voice its owner's span could not fit, as `cue` would. */
export function checkFitted<I, O>(mix: Mixer<I, O>, spec: VoiceSpec<I, O>): void {
  if (spec.owner === undefined) return;
  const owner = ownerOf(mix, spec.owner);
  if (owner.arc) throw new Error('blits: an arc can own only the parts given to mix.arc');
  if (owner.fitting) checkPatchChild(spec);
}

/** Refuses, before its voice is made, a placement `cue` would, `pending` cued just before it. */
export function checkPlaced<I, O>(
  mix: Mixer<I, O>,
  spec: VoiceSpec<I, O>,
  pending: readonly VoiceSpec<I, O>[],
): void {
  if (spec.anchor === undefined) return;
  const owner = spec.owner === undefined ? null : ownerOf(mix, spec.owner);
  checkPlacement(mix, spec, spec.anchor, owner, pending);
}

/** The owner a handle names, refused where it is not one of this mix's or has left. */
export function ownerOf<I, O>(mix: Mixer<I, O>, handle: OwnerHandle<I>): Voice<I, O> {
  const found = mix.owners?.find((v) => v.handle === handle);
  if (found === undefined)
    throw new Error('blits: owner is not a handle mix.owns returned on this mix');
  if (found.state === 'done') throw new Error('blits: that owner has left the mix');
  return found;
}
