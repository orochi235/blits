import type { Mixer } from '../engine/mix/mixer.js';
import { type RoleKey, roleKey } from '../engine/mix/signals/blend.js';
import { reading } from '../engine/mix/signals/reading.js';
import type { Voice } from '../engine/voice/voice.js';
import { curveData } from '../values/motion/easing/easing.js';
import { remapped } from '../values/motion/easing/remap.js';
import { type Answers, delayWindow, MAX_DELAY_SPREAD, varies } from './answers.js';
import { overRoom } from './bounds.js';
import { IDENT } from './kernel.js';
import { type ChannelLookup, packOf } from './runner.js';
import { weightWhy } from './weight.js';
import { type ChannelCode, codeFor } from './wgsl/channels.js';

/** What can go on the GPU this frame, and why the rest cannot. */
export interface Eligibility<I, O> {
  /** The channels the GPU folds this frame. */
  readonly channels: Set<string>;
  /** The live voices writing those channels, in voice order. */
  readonly voices: Voice<I, O>[];
  /** For each voice that kept a channel on the CPU, a sentence saying why. */
  readonly reasons: { voice: Voice<I, O>; why: string; channels?: readonly string[] }[];
}

const lookups = new WeakMap<object, ChannelLookup>();
/** For each lookup, why a channel whose rule has WGSL is still left out of it. */
const unfit = new WeakMap<ChannelLookup, ReadonlyMap<string, string>>();

/** The WGSL of each of the mix's channels whose rule has some, one map per mix. */
export function codesOf<I, O>(mix: Mixer<I, O>): ChannelLookup {
  let codes = lookups.get(mix);
  if (codes === undefined) {
    const made = new Map<string, ChannelCode>();
    const why = new Map<string, string>();
    mix.names.forEach((name, i) => {
      const code = codeFor(mix.channels[i] as never);
      if (code === undefined) return;
      // Every kernel's host runner writes every channel here, so one bad name would sink them all.
      if (!IDENT.test(name)) why.set(name, 'whose name is not a WGSL identifier');
      else if ('why' in code) why.set(name, code.why);
      else if (code.axes === 0) why.set(name, 'whose rule has no GPU axes');
      else made.set(name, code);
    });
    codes = made;
    lookups.set(mix, codes);
    unfit.set(codes, why);
  }
  return codes;
}

/**
 * Whether a voice's own weight is the number 0 and the CPU does nothing for it at that weight. A
 * role member still places its role, a voice fading to rest is still asked, and a stepping patch,
 * a `from: 'current'` voice, an owner's child and a parting one keep state at weight 0.
 */
export function idle<I, O>(voice: Voice<I, O>): boolean {
  return (
    typeof voice.spec.weight !== 'function' &&
    voice.weight === 0 &&
    roleKey(voice) === undefined &&
    voice.out?.rest !== true &&
    voice.patch.state === undefined &&
    voice.patch.step === undefined &&
    voice.spec.from !== 'current' &&
    voice.owner === null &&
    voice.parts === null &&
    voice.parted === null
  );
}

/** GPU refusals detectable before looking up any subjects. */
export function unstageable<I, O>(
  mix: Mixer<I, O>,
  voice: Voice<I, O>,
  codes: ChannelLookup,
  refused?: WeakMap<object, string>,
): string | null {
  for (const name of voice.patch.writes as readonly string[])
    if (!codes.has(name))
      return `it writes ${name}, ${unfit.get(codes)?.get(name) ?? 'whose rule the GPU has no WGSL for'}`;
  if (voice.axes !== null) return "it weighs a channel's axes apart";
  if (remapped(voice)) return 'its clock, or an owner’s above it, runs through a remap';
  const packed = packOf(voice.patch, codes);
  if (packed === undefined) return `no gpu runner takes a ${voice.patch.form} patch`;
  if ('why' in packed) return packed.why;
  if (voice.motion !== undefined && reading.back !== null)
    return 'it is a motion read back through its history';
  if (voice.motion !== undefined && !reading.live)
    return 'it is a motion read by a projection, which commits nothing';
  if (voice.spec.from === 'current') return "it starts from the subject's current pose";
  const weight = weightWhy(mix, voice, refused);
  if (weight !== null) return weight;
  if (voice.patch.state !== undefined || voice.patch.step !== undefined)
    return 'its patch keeps state';
  if (voice.out?.rest === true) return 'it fades when its subjects come to rest';
  if (voice.parts !== null || voice.parted !== null) return 'it is parting from subjects';
  if (voice.bound !== null) return 'it is bounded';
  return null;
}

/** Why a voice cannot run on the GPU, including the delays it gave registered subjects. */
function why<I, O>(
  mix: Mixer<I, O>,
  voice: Voice<I, O>,
  codes: ChannelLookup,
  answers: Answers<I>,
  refused?: WeakMap<object, string>,
): string | null {
  if (voice.blend?.muted) return 'its blend member is muted';
  const cannot = unstageable(mix, voice, codes, refused);
  if (cannot !== null) return cannot;
  if (!varies(voice as Voice<unknown, unknown>)) return null;
  // Asked as met, its delays raise `latest` and lower `soonest` only where a host reads subjects.
  // Said before asking, which for a large list costs a call per subject and a store of answers.
  if (voice.named === null && voice.spec.stagger !== undefined && Number.isFinite(voice.span))
    return 'its stagger is asked as subjects are met, so when it ends depends on which were read';
  const answer = answers.of(voice as Voice<I, unknown>);
  if (!answer.finite) return 'its stagger gives a subject a delay that is not a finite number';
  const delays = answer.delays;
  if (delays === null) return null;
  const { min, max } = delayWindow(answer);
  if (!Number.isFinite(Math.fround(min)) || !Number.isFinite(Math.fround(max)))
    return 'its stagger gives a subject a delay outside the GPU float range';
  if (max - min > MAX_DELAY_SPREAD)
    return 'its stagger delay spread exceeds 2^24 ms, where the GPU loses whole milliseconds';
  return staggered(voice, delays);
}

/** Why a voice that staggers its subjects cannot run on the GPU, or null where it can. */
function staggered<I, O>(voice: Voice<I, O>, delays: Float64Array): string | null {
  if (voice.named === null && !voice.beginless && delays.some((d) => d < 0))
    return 'its stagger is asked as subjects are met and gives some a negative delay, so where it ends running back depends on which were read';
  if ((voice.fade.in ?? 0) > 0) {
    if (curveData(voice.ease) === undefined)
      return 'its fade in eases by a function, which the GPU cannot run';
    if (voice.stalls !== null)
      return 'its fade in stalled where a fade out turned back, and its subjects start at different times';
  }
  return null;
}

const roleOrder = new WeakMap<object, readonly Voice<unknown, unknown>[]>();

const writesGpu = <I, O>(voice: Voice<I, O>, channels: ReadonlySet<string>): boolean =>
  (voice.patch.writes as readonly string[]).some((name) => channels.has(name));

/** A role's GPU channels can fold only if its earlier members still have rows. */
function keepRoleOrder<I, O>(e: Eligibility<I, O>): void {
  const playing = roleOrder.get(e);
  if (playing === undefined) return;
  const fit = new Set(e.voices as unknown as readonly Voice<unknown, unknown>[]);
  let changed: boolean;
  do {
    changed = false;
    const kept = new Set<RoleKey>();
    for (const v of playing) {
      const role = roleKey(v);
      if (role === undefined) continue;
      if (!fit.has(v) || !writesGpu(v, e.channels)) {
        kept.add(role);
      } else if (kept.has(role)) {
        for (const name of v.patch.writes as readonly string[])
          if (e.channels.delete(name)) changed = true;
        e.reasons.push({
          voice: v as Voice<I, O>,
          why: 'its role has an earlier member that stays on the CPU',
        });
      }
    }
  } while (changed);
}

/**
 * Sorts this frame's voices into what the GPU folds and what stays on the CPU. A channel goes on
 * the GPU when its rule has WGSL and every playing voice writing it can run there or is idle.
 */
export function eligibility<I, O>(
  mix: Mixer<I, O>,
  answers: Answers<I>,
  refused?: WeakMap<object, string>,
): Eligibility<I, O> {
  const channels = new Set<string>();
  const kept = new Set<string>();
  const reasons: { voice: Voice<I, O>; why: string; channels?: readonly string[] }[] = [];
  const codes = codesOf(mix);
  for (const name of mix.names) if (!codes.has(name)) kept.add(name);
  // An owner writes nothing itself: its weight and clock reach the GPU through its children's rows.
  const playing = mix.cued.filter((v) => v.holding === null && v.linked && !idle(v));
  const fit = new Set<Voice<I, O>>();
  for (const voice of playing) {
    const reason = why(mix, voice, codes, answers, refused);
    for (const name of voice.patch.writes as readonly string[]) {
      if (reason === null) channels.add(name);
      else kept.add(name);
    }
    if (reason === null) fit.add(voice);
    else reasons.push({ voice, why: reason });
  }
  meanTurns(mix, playing, kept, reasons);
  // A channel no playing voice writes folds to its rest, which the GPU gives as well as any.
  for (const name of codes.keys()) channels.add(name);
  for (const name of kept) channels.delete(name);
  const voices = playing.filter(
    (v) => fit.has(v) && (v.patch.writes as readonly string[]).some((n) => channels.has(n)),
  );
  const e = { channels, voices, reasons };
  roleOrder.set(e, playing as unknown as readonly Voice<unknown, unknown>[]);
  keepRoleOrder(e);
  e.voices = voices.filter((v) => writesGpu(v, channels));
  return e;
}

/**
 * Keeps on the CPU each angle channel that three or more members of one role write: there they
 * meet at their mean direction, which takes every member at once, where the kernel lerps them in
 * one by one. The kernel handles cancellation for a pair of opposite members explicitly.
 */
function meanTurns<I, O>(
  mix: Mixer<I, O>,
  playing: readonly Voice<I, O>[],
  kept: Set<string>,
  reasons: { voice: Voice<I, O>; why: string; channels?: readonly string[] }[],
): void {
  mix.turns.forEach((turn, slot) => {
    if (!(turn > 0)) return;
    const name = mix.names[slot] as string;
    if (kept.has(name)) return;
    const roles = new Map<RoleKey, Voice<I, O>[]>();
    for (const v of playing) {
      const role = roleKey(v);
      if (role === undefined || !v.slots.includes(slot)) continue;
      const at = roles.get(role);
      if (at === undefined) roles.set(role, [v]);
      else at.push(v);
    }
    for (const members of roles.values()) {
      if (members.length < 3) continue;
      kept.add(name);
      for (const voice of members)
        reasons.push({
          voice,
          channels: [name],
          why: `its role blends ${name} from three or more angles, which meet at their mean direction on the CPU`,
        });
    }
  });
}

/** f32s a voice takes in the values buffer and in the per-subject buffer. */
export interface Room {
  readonly values: number;
  readonly persub: number;
}

/**
 * Keeps on the CPU, with a reason, each voice that would take the values or per-subject buffer past
 * `limit` bytes, the largest storage buffer the device binds, and every channel it writes.
 */
export function within<I, O>(
  e: Eligibility<I, O>,
  room: (voice: Voice<I, O>) => Room,
  limit: number,
): void {
  const taken = { values: 0, persub: 0 };
  const used = new Map<Voice<I, O>, Room>();
  let reduced = false;
  for (const voice of e.voices) {
    if (!writesGpu(voice, e.channels)) continue;
    const r = room(voice);
    const why = overRoom(taken, r.values, r.persub, limit);
    if (why === null) {
      used.set(voice, r);
      taken.values += r.values;
      taken.persub += r.persub;
      continue;
    }
    reduced = true;
    e.reasons.push({ voice, why });
    for (const name of voice.patch.writes as readonly string[]) e.channels.delete(name);
    keepRoleOrder(e);
    for (const [v, prior] of used) {
      if (writesGpu(v, e.channels)) continue;
      used.delete(v);
      taken.values -= prior.values;
      taken.persub -= prior.persub;
    }
  }
  if (!reduced) return;
  const fits = e.voices.filter((v) => writesGpu(v, e.channels));
  e.voices.splice(0, e.voices.length, ...fits);
}
