import type { Channel } from '../../../types.js';
import type { Mixer } from '../../mix/mixer.js';
import type { RoleKey } from '../../mix/signals/blend.js';
import type { Subject } from '../../subject/subject.js';
import type { Voice } from '../../voice/voice.js';
import { owned } from '../blank.js';
import { isMean, meansOwned, type StagedDelta } from '../mean.js';
import { markAxial, resolve, roleWeight, together } from '../vec/axes.js';
import { checkWidth, memberValue } from '../vec/member-value.js';
import { isWide } from '../vec/members.js';

/**
 * What a fold with a role in play gathers, kept from one fold to the next: the contributions in
 * voice order, each a voice's own or a role's first member; every role member; and per channel
 * slot, a role's folding value, the weight taken into it and the array it owns.
 */
export interface RoleScratch<I, O> {
  n: number;
  voices: (Voice<I, O> | null)[];
  helds: (Subject<unknown> | null)[];
  deltas: (Record<string, unknown> | null)[];
  weights: number[];
  /** Per contribution, -1 for a voice's own, or which of `names` it is. */
  groups: number[];
  names: RoleKey[];
  m: number;
  mVoices: (Voice<I, O> | null)[];
  mDeltas: (Record<string, unknown> | null)[];
  mWeights: number[];
  mGroups: number[];
  values: unknown[];
  valuesOwned: Uint8Array;
  taken: Float64Array;
  /** Per slot of a stock `last` channel, the weight of the member its value came from. */
  heaviest: Float64Array;
  met: Uint8Array;
  touched: number[];
  owned: (number[] | undefined)[];
  /** Per slot, 1 where a member of the role being folded weighs the channel's axes apart. */
  axial: Uint8Array;
  /** Per slot folded all at once, the members that wrote it, which `resolve` folds together. */
  picks: (number[] | undefined)[];
  turnVs: number[];
  turnWs: number[];
  axisOut: (number[] | undefined)[];
  /** Per slot `resolve` folded axis by axis this fold, the weight each axis took; else undefined. */
  axisTaken: (number[] | undefined)[];
  axisTakenOf: (number[] | undefined)[];
}

export function roleScratch<I, O>(channels: number): RoleScratch<I, O> {
  return {
    n: 0,
    voices: [],
    helds: [],
    deltas: [],
    weights: [],
    groups: [],
    names: [],
    m: 0,
    mVoices: [],
    mDeltas: [],
    mWeights: [],
    mGroups: [],
    values: new Array(channels).fill(undefined),
    valuesOwned: new Uint8Array(channels),
    taken: new Float64Array(channels),
    heaviest: new Float64Array(channels),
    met: new Uint8Array(channels),
    touched: [],
    owned: new Array(channels).fill(undefined),
    axial: new Uint8Array(channels),
    picks: new Array(channels).fill(undefined),
    turnVs: [],
    turnWs: [],
    axisOut: new Array(channels).fill(undefined),
    axisTaken: new Array(channels).fill(undefined),
    axisTakenOf: new Array(channels).fill(undefined),
  };
}

/** Keeps borrowed interpolation arrays and mean inputs stable through later patch calls. */
export function keepDelta<I, O>(
  voice: Voice<I, O>,
  delta: Record<string, unknown>,
): Record<string, unknown> {
  const tracks = voice.built?.tracks;
  let kept: StagedDelta | undefined;
  if (tracks !== undefined && voice.scratch.length !== 0) {
    kept = { ...delta };
    for (let i = 0; i < tracks.length; i++) {
      const key = tracks[i]?.channel as string;
      const value = voice.scratch[i];
      if (value !== undefined && delta[key] === value) kept[key] = value.slice();
    }
  }
  if (voice.meanWrites !== undefined) {
    for (const { key, channel } of voice.meanWrites) {
      const value = delta[key];
      if (value === null || (typeof value !== 'object' && typeof value !== 'function')) continue;
      kept ??= { ...delta };
      kept[key] = owned(channel, value);
      kept[meansOwned] = true;
    }
  }
  return kept ?? delta;
}

/**
 * `value` copied into the array `k` owns for the slot, as long as the channel's rest, where a
 * shorter value leaves the rest's own fill: what the channel's fold and lerp read past its end.
 */
export function own<I, O>(
  k: RoleScratch<I, O>,
  slot: number,
  value: number[],
  channel: Channel<unknown>,
): number[] {
  const rest = channel.rest as number[];
  let out = k.owned[slot];
  if (out === undefined) {
    out = rest.slice();
    k.owned[slot] = out;
  }
  if (value.length < rest.length && isWide(channel))
    return memberValue({ of: channel, at: 0, axes: rest.length }, value, out);
  for (let i = 0; i < out.length; i++)
    out[i] = i < value.length ? (value[i] as number) : (rest[i] as number);
  return out;
}

/**
 * Folds one role's members into one contribution through each channel's own `lerp`: its value per
 * channel goes in `k.values`, the channels in `k.touched` in the order first met, and its weight
 * is returned. A stock `last` channel has nothing to lerp, so it takes its heaviest member's value,
 * the later cued of two as heavy. A channel folding by scale takes its value in an array of `k`'s own, lerped in
 * place, since the fold only reads it.
 */
export function foldRole<I, O>(this: Mixer<I, O>, k: RoleScratch<I, O>, group: number): number {
  k.touched.length = 0;
  let sum = 0;
  for (let m = 0; m < k.m; m++) if (k.mGroups[m] === group) sum += k.mWeights[m] as number;
  if (sum <= 0) return 0;
  const axial = markAxial(k, group, this.names as string[]);
  const taken = k.taken;
  for (let m = 0; m < k.m; m++) {
    if (k.mGroups[m] !== group) continue;
    const voiceWeight = k.mWeights[m] as number;
    if (voiceWeight <= 0) continue;
    const delta = k.mDeltas[m] as Record<string, unknown>;
    const slots = (k.mVoices[m] as Voice<I, O>).slots;
    for (let i = 0; i < slots.length; i++) {
      const slot = slots[i] as number;
      const key = this.names[slot] as string;
      const value = delta[key];
      if (value === undefined) continue;
      const weight = roleWeight(k.mVoices[m]?.axes?.[slot], voiceWeight);
      if (!(weight > 0)) continue;
      const channel = this.channels[slot] as Channel<unknown>;
      const width = this.roleStoredWidths[slot];
      if (width !== undefined) checkWidth(value as ArrayLike<number>, width);
      if (together(k, slot, this.roleByMember[slot] === true)) {
        if (k.met[slot] === 0) {
          k.met[slot] = 1;
          k.touched.push(slot);
          taken[slot] = 0;
          const picks = k.picks[slot];
          if (picks === undefined) k.picks[slot] = [];
          else picks.length = 0;
        }
        taken[slot] = (taken[slot] as number) + weight;
        (k.picks[slot] as number[]).push(m);
        continue;
      }
      if (k.met[slot] === 0) {
        k.met[slot] = 1;
        k.touched.push(slot);
        taken[slot] = weight;
        k.heaviest[slot] = weight;
        const travel = this.roleTravels[slot];
        const first = travel?.first(value as number[]) ?? value;
        k.valuesOwned[slot] =
          first === value && (delta as StagedDelta)[meansOwned] && isMean(channel) ? 1 : 0;
        k.values[slot] =
          this.lerpsInto[slot] !== undefined && channel.scale && Array.isArray(first)
            ? own(k, slot, first, channel)
            : first;
        continue;
      }
      const total = (taken[slot] as number) + weight;
      taken[slot] = total;
      if (channel.kind === 'last') {
        if (weight >= (k.heaviest[slot] as number)) {
          k.heaviest[slot] = weight;
          k.values[slot] = value;
        }
        continue;
      }
      const was = k.values[slot];
      const lerp = this.lerpsInto[slot];
      const ordered = this.roleTravels[slot]?.travel;
      const result =
        ordered !== undefined
          ? ordered(was as number[], value as number[], weight / total)
          : lerp !== undefined && was === k.owned[slot]
            ? lerp(was as unknown[], was, value, weight / total)
            : channel.lerp(was, value, weight / total);
      const copied =
        ordered === undefined &&
        lerp === undefined &&
        result !== null &&
        (typeof result === 'object' || typeof result === 'function');
      if (result !== was || k.valuesOwned[slot] !== 1) {
        const supplied = result === value && (delta as StagedDelta)[meansOwned] && isMean(channel);
        k.valuesOwned[slot] = copied || supplied ? 1 : 0;
        k.values[slot] = copied && !supplied ? owned(channel, result) : result;
      }
    }
  }
  for (let t = 0; t < k.touched.length; t++) {
    const slot = k.touched[t] as number;
    k.met[slot] = 0;
    if (!together(k, slot, this.roleByMember[slot] === true)) continue;
    const name = this.names[slot] as string;
    k.valuesOwned[slot] = 0;
    k.values[slot] = resolve(
      k,
      slot,
      name,
      this.channels[slot] as Channel<unknown>,
      this.turns[slot] as number,
    );
  }
  if (axial) k.axial.fill(0);
  return sum > 1 ? 1 : sum;
}
