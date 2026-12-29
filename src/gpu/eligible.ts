import type { Mixer } from '../engine/mix/mixer.js';
import { type RoleKey, roleKey } from '../engine/mix/signals/blend.js';
import { reading } from '../engine/mix/signals/reading.js';
import { envelope, passAt, weighed } from '../engine/time/clock.js';
import type { Voice } from '../engine/voice/voice.js';
import { remapped } from '../values/motion/easing/remap.js';
import {
  type Answers,
  delayAnchorOf,
  delayWindow,
  MAX_DELAY_SPREAD,
  RELATIVE_PASS_LIMIT,
  varies,
} from './answers.js';
import { overRoom } from './bounds.js';
import { facing } from './facing.js';
import { IDENT } from './kernel.js';
import { type ChannelLookup, gpuCurve, packOf } from './runner.js';
import { gpuDescriptor } from './shader-patch.js';
import { elapsedOf } from './table.js';
import { fadeEnd } from './timings.js';
import { baseOf, ownedOf, perSubject, weightWhy } from './weight.js';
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
 * Why the subjects a voice meets decide where it ends, or null where they do not. A stagger over no
 * named list is asked as subjects are met, at any weight, and its delays raise `latest` and lower
 * `soonest`, which move an end the voice has, only where a host reads subjects.
 */
function endsByMeeting<I, O>(voice: Voice<I, O>, answers: Answers<I>): string | null {
  if (voice.named !== null || voice.spec.stagger === undefined) return null;
  // Said before asking, which for a large list costs a call per subject and a store of answers.
  if (Number.isFinite(voice.span))
    return 'its stagger is asked as subjects are met, so when it ends depends on which were read';
  if (voice.beginless || delayWindow(answers.of(voice as Voice<I, unknown>)).min >= 0) return null;
  return 'its stagger is asked as subjects are met and gives some a negative delay, so where it ends running back depends on which were read';
}

/**
 * Whether a voice's own weight is the number 0 and the CPU does nothing for it at that weight. A
 * role member still places its role, a voice fading to rest is still asked, a stepping patch,
 * a `from: 'current'` voice, an owner's child and a parting one keep state at weight 0, and a voice
 * whose end the subjects it meets decide still meets them.
 */
export function idle<I, O>(voice: Voice<I, O>, answers: Answers<I>): boolean {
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
    voice.parted === null &&
    endsByMeeting(voice, answers) === null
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

const PASS_OUT_OF_RANGE = 'its shader reads a pass index outside the signed 32-bit range';
const outsidePass = (pass: number): boolean => pass < -0x80000000 || pass > 0x7fffffff;

function outsideAt<I, O>(voice: Voice<I, O>, now: number, delay: number): boolean {
  return outsidePass(passAt(elapsedOf(voice, now, delay), voice.duration, voice.passes));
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
  const readsPass = gpuDescriptor(voice.patch)?.runner.authored?.readsPass === true;
  const now = mix.sampled;
  if (!varies(voice as Voice<unknown, unknown>))
    return readsPass && outsideAt(voice, now, 0) ? PASS_OUT_OF_RANGE : null;
  const ends = endsByMeeting(voice, answers);
  if (ends !== null) return ends;
  const answer = answers.of(voice as Voice<I, unknown>);
  if (!answer.finite) return 'its stagger gives a subject a delay that is not a finite number';
  const delays = answer.delays;
  if (delays === null) return readsPass && outsideAt(voice, now, 0) ? PASS_OUT_OF_RANGE : null;
  const { min, max } = delayWindow(answer);
  if (!Number.isFinite(Math.fround(min)) || !Number.isFinite(Math.fround(max)))
    return 'its stagger gives a subject a delay outside the GPU float range';
  if (max - min > MAX_DELAY_SPREAD)
    return 'its stagger delay spread exceeds 2^24 ms, where the GPU loses whole milliseconds';
  const duration = voice.duration;
  const anchor = delayAnchorOf(answer, duration);
  if (
    duration > 0 &&
    Number.isFinite(duration) &&
    Math.min(voice.passes, Math.max(Math.abs(min - anchor), Math.abs(max - anchor)) / duration) >=
      RELATIVE_PASS_LIMIT
  )
    return 'its stagger spans too many relative passes for the GPU clock';
  if (readsPass) {
    if (outsideAt(voice, now, min) || outsideAt(voice, now, max)) return PASS_OUT_OF_RANGE;
    // A clipped base also corrupts an otherwise representable pass reached by subtracting a delay.
    const raw = voice.rawAt(now, anchor);
    if (!Number.isFinite(raw)) return staggered(voice);
    const pass = Math.floor(raw / voice.duration);
    const first = voice.beginless ? pass : Math.max(0, pass);
    if (outsidePass(Math.min(first, Math.ceil(voice.passes) - 1))) return PASS_OUT_OF_RANGE;
  }
  return staggered(voice);
}

/** Why a voice that staggers its subjects cannot run on the GPU, or null where it can. */
function staggered<I, O>(voice: Voice<I, O>): string | null {
  if ((voice.fade.in ?? 0) > 0) {
    const curve = gpuCurve(voice.ease);
    // A fade in eases by the voice's easing.
    if ('why' in curve) return curve.why;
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
  const playing = mix.cued.filter((v) => v.holding === null && v.linked && !idle(v, answers));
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
  keepMeetings(mix, answers, playing, codes, kept, reasons);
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

/** A channel some of a role's members keep on the CPU, by how they meet there. */
interface Meeting {
  readonly name: string;
  readonly members: readonly Voice<unknown, unknown>[];
  readonly why: string;
  /** Set where they meet otherwise only at some weights: asked of the pair each fold. */
  readonly parts?: (wx: number, wy: number) => boolean;
}

/** Whether this fold lacks a common pair of weights or those weights make its arcs diverge. */
function outOfOrder<I, O>(
  mix: Mixer<I, O>,
  answers: Answers<I>,
  a: Voice<I, O>,
  b: Voice<I, O>,
  parts: (wx: number, wy: number) => boolean,
): boolean {
  if (perSubject(a) || perSubject(b)) return true;
  const weigh = (v: Voice<I, O>) => {
    const owned = ownedOf(mix, v);
    const answer = varies(v as Voice<unknown, unknown>) ? answers.of(v as Voice<I, unknown>) : null;
    const staggers = answer !== null && answer.delays !== null;
    const fadeIn = v.fade.in ?? 0;
    if (staggers && fadeIn > 0 && !mix.reducedNow) {
      const { max } = delayWindow(answer);
      const shown = mix.shownOf(v, mix.sinceOf(v, max));
      if (!(fadeEnd(v, mix.sampled) - shown >= fadeIn)) return -1;
    }
    const fade = staggers
      ? envelope(0, v.out, v.ease, mix.reducedNow, mix.sampled, 0, v.back, v.stalls)
      : mix.envelope(v, mix.sampled, mix.shownOf(v, mix.sinceOf(v, 0)));
    return weighed(baseOf(v), fade * owned, 1) * mix.gained;
  };
  const x = weigh(a);
  const y = weigh(b);
  return x < 0 || y < 0 || parts(x, y);
}

/** Each mix's playing role members when last asked, and what `meetingsOf` found among them. */
const met = new WeakMap<object, { members: Voice<unknown, unknown>[]; found: Meeting[] }>();

/**
 * The channels whose roles meet otherwise in the kernel than on the CPU. Three or more angles meet
 * at their mean direction, which takes every member at once, where the kernel lerps them in one by
 * one; it handles cancellation for a pair of opposite members explicitly. Two angles or hues that
 * face each other can go round the other way once rounded to f32.
 */
function meetingsOf<I, O>(
  mix: Mixer<I, O>,
  members: readonly Voice<I, O>[],
  codes: ChannelLookup,
): Meeting[] {
  const found: Meeting[] = [];
  mix.names.forEach((name, slot) => {
    const code = codes.get(name);
    const angles = (mix.turns[slot] as number) > 0;
    if (code === undefined || !(angles || code.keyHue !== undefined)) return;
    const roles = new Map<RoleKey, Voice<unknown, unknown>[]>();
    for (const v of members as readonly unknown[] as readonly Voice<unknown, unknown>[]) {
      if (!v.slots.includes(slot)) continue;
      const role = roleKey(v) as RoleKey;
      const at = roles.get(role);
      if (at === undefined) roles.set(role, [v]);
      else at.push(v);
    }
    for (const at of roles.values()) {
      if (angles && at.length > 2)
        found.push({
          name,
          members: at,
          why: `its role blends ${name} from three or more angles, which meet at their mean direction on the CPU`,
        });
      else {
        const ways = at.flatMap((b, i) =>
          at.slice(0, i).map((a) => facing(a.patch, b.patch, name, code)),
        );
        if (ways.includes('apart'))
          found.push({
            name,
            members: at,
            why: `its role blends ${name} between ${angles ? 'angles' : 'hues'} facing each other, which f32 rounding can turn the other way round`,
          });
        else {
          const parts = ways.find((way) => typeof way === 'function');
          if (parts !== undefined)
            found.push({
              name,
              members: at,
              why: `its role blends ${name} between angles facing each other, whose weights can move the fold to another arc in f32`,
              parts,
            });
        }
      }
    }
  });
  return found;
}

/**
 * Keeps on the CPU each channel `meetingsOf` finds, asking again only when a role's members change,
 * and one tied by weight only while its weights are out of order.
 */
function keepMeetings<I, O>(
  mix: Mixer<I, O>,
  answers: Answers<I>,
  playing: readonly Voice<I, O>[],
  codes: ChannelLookup,
  kept: Set<string>,
  reasons: { voice: Voice<I, O>; why: string; channels?: readonly string[] }[],
): void {
  let last = met.get(mix);
  let count = 0;
  let same = true;
  for (const v of playing) {
    if (roleKey(v) === undefined) continue;
    if (last?.members[count] !== (v as unknown)) same = false;
    count++;
  }
  if (count === 0) {
    met.delete(mix);
    return;
  }
  if (last === undefined || !same || last.members.length !== count) {
    const members = playing.filter((v) => roleKey(v) !== undefined);
    last = {
      members: members as unknown as Voice<unknown, unknown>[],
      found: meetingsOf(mix, members, codes),
    };
    met.set(mix, last);
  }
  const found = last.found.filter(({ name }) => !kept.has(name));
  for (const { name, members, why, parts } of found) {
    if (parts !== undefined) {
      // Only two angles tie: three or more meet at their mean direction, found above.
      const [a, b] = members as unknown as [Voice<I, O>, Voice<I, O>];
      if (!outOfOrder(mix, answers, a, b, parts)) continue;
    }
    kept.add(name);
    for (const voice of members as unknown as readonly Voice<I, O>[])
      reasons.push({ voice, channels: [name], why });
  }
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
