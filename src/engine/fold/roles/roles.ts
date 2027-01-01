import type { Channel } from '../../../types.js';
import { recordBands, roleKept } from '../../history/history.js';
import { beforeRoleBand } from '../../history/tape/outstanding.js';
import type { Lanes } from '../../lanes/lanes.js';
import type { Mixer } from '../../mix/mixer.js';
import { type RoleKey, roleKey } from '../../mix/signals/blend.js';
import type { Subject } from '../../subject/subject.js';
import type { Share } from '../../voice/records/everyone.js';
import { isRested } from '../../voice/records/record.js';
import type { Voice } from '../../voice/voice.js';
import { chainAfter, chainFirst, lanedRead, shareAfter, unband } from '../fold.js';
import { foldMean, isMean } from '../mean.js';
import { closeLent, contributed, merged, openLent } from '../take.js';
import { foldTaken } from '../vec/axes.js';
import { keepDelta, roleScratch } from './role.js';

/** `foldWith`'s voices with a role in play: each role folds at its first member's place. */
export function foldRoles<I, O>(
  this: Mixer<I, O>,
  subject: I,
  pose: Record<string, unknown>,
  head: Subject<unknown>,
  laned: boolean,
  dry: boolean,
  except: number | undefined,
  owed: number,
  only?: RoleKey,
  weights?: Map<number, number>,
): O {
  const now = this.sampled;
  // A patch reading the pose can fold again from inside this one, so each depth has its own.
  let k = this.roleScratch[this.roleDepth];
  if (k === undefined) {
    k = roleScratch<I, O>(this.channels.length);
    this.roleScratch[this.roleDepth] = k;
  }
  this.roleDepth++;
  const outer = openLent();
  let reading: Voice<I, O> | null = null;
  try {
    k.n = 0;
    k.m = 0;
    k.names.length = 0;
    let sharers = this.sharers;
    let q = 0;
    let at: Subject<unknown> | null = head;
    while (at !== null || q < sharers.length) {
      const linked = at?.voice as Voice<I, O> | null | undefined;
      const shared = sharers[q];
      const mine = chainFirst(linked, shared) || (at !== null && linked === null);
      if (shared !== undefined && shared.id === linked?.id) q++;
      let voice: Voice<I, O> | null;
      let rec: Subject<unknown> | null;
      if (mine) {
        rec = at as Subject<unknown>;
        voice = rec.voice as Voice<I, O> | null;
        at = rec.next;
      } else {
        voice = sharers[q++] as Voice<I, O>;
        rec = voice.state === 'pending' ? null : voice.everyone;
      }
      if (voice === null || rec === null) continue;
      if (laned && voice.laned && !this.owedBy(owed, voice)) continue;
      if (voice.id === except || voice.state === 'done') continue;
      if (only !== undefined && roleKey(voice) !== only) continue;
      reading = voice;
      const share = this.share as Share;
      const held = mine ? rec : share.borrow(voice, rec, head.slot);
      const next = sharers[q];
      const version = this.version;
      let delta: ReturnType<typeof this.read>;
      try {
        const read = this.read(voice, subject, now, dry, held);
        delta = read === null || !(this.w > 0) ? read : keepDelta(voice, read);
        if (owed >= 0 && voice.laned) (this.lanes as Lanes<I, O>).paid(voice.id, owed, held.weight);
        if (!mine) q = this.shared(voice, head.slot, held, q);
      } finally {
        if (!mine) share.giveBack(voice, rec, held);
      }
      if (version !== this.version) {
        head = this.chain(subject);
        at = chainAfter(head, voice.id);
      }
      sharers = this.sharers;
      if (sharers[q] !== next) q = shareAfter(sharers, voice.id);
      const role = roleKey(voice);
      if (role === undefined && !(this.w > 0) && !voice.bound?.finding && unband(this, held))
        recordBands(this, subject, held);
      if (
        delta === null &&
        (role === undefined || !held.reaches || voice.state === 'pending' || !isRested(held))
      )
        continue;
      if (role === undefined && voice.muted) continue;
      let group = -1;
      if (role !== undefined) {
        group = k.names.indexOf(role);
        const lead = group < 0;
        if (lead) {
          group = k.names.length;
          k.names.push(role);
        }
        // A member settling at rest keeps its place; a staggered member still waiting does not.
        if (delta !== null && this.w > 0 && !voice.muted) {
          const m = k.m++;
          k.mVoices[m] = voice;
          k.mDeltas[m] = delta;
          k.mWeights[m] = this.w;
          k.mGroups[m] = group;
        }
        if (!lead) continue;
      }
      const n = k.n++;
      k.voices[n] = voice;
      k.helds[n] = held;
      k.deltas[n] = delta;
      k.weights[n] = role === undefined ? this.w : 0;
      k.groups[n] = group;
    }

    // Every member is read before any role folds.
    reading = null;
    if (laned) lanedRead(this, head.slot, null);
    if (weights !== undefined)
      for (let m = 0; m < k.m; m++)
        weights.set((k.mVoices[m] as Voice<I, O>).id, k.mWeights[m] as number);

    let bands = head.roles;
    if (bands === null) {
      beforeRoleBand(this, subject, null);
      bands = new Map();
      const live = this.rolesAhead?.(subject);
      if (live) for (const [name, on] of live) bands.set(name, on.slice());
      head.roles = bands;
    }
    const logs =
      except === undefined &&
      only === undefined &&
      this.opts.history !== undefined &&
      !this.projecting;

    // Looking up a replacement's base omits a voice, and a probe of one role leaves the rest out:
    // neither may change the live role's bands.
    const isolated = except !== undefined || only !== undefined;
    if (isolated) bands = new Map([...bands].map(([name, on]) => [name, on.slice()]));
    else {
      for (const [name, on] of bands) {
        if (k.names.includes(name)) continue;
        const lanes = laned ? this.lanes : null;
        const group = lanes?.roles.find((g) => {
          const first = g.members[0];
          return first !== undefined && roleKey(first.voice) === name;
        });
        if (
          group === undefined ||
          group.met[head.slot] !== lanes?.fills ||
          !((group.sum[head.slot] ?? 0) > 0)
        ) {
          const switched = logs && on.includes(1);
          beforeRoleBand(this, subject, bands);
          on.fill(2);
          if (switched) keepRoleMembers(this, subject, head, name, on);
        }
      }
    }

    for (let n = 0; n < k.n; n++) {
      const group = k.groups[n] as number;
      if (only !== undefined && (group < 0 || k.names[group] !== only)) continue;
      if (group < 0) {
        const weight = k.weights[n] as number;
        if (weight > 0)
          this.apply(
            pose,
            k.voices[n] as Voice<I, O>,
            k.helds[n] as Subject<unknown>,
            k.deltas[n] as Record<string, unknown>,
            weight,
            subject,
          );
        continue;
      }
      const weight = this.foldRole(k, group);
      const name = k.names[group] as RoleKey;
      const lead = k.helds[n] as Subject<unknown>;
      let on = bands.get(name);
      if (on === undefined) {
        on = seeded(name, lead, head);
        if (on !== undefined) {
          if (!isolated) beforeRoleBand(this, subject, bands);
          bands.set(name, on);
        }
      }
      try {
        if (!(weight > 0)) {
          if (on !== undefined) {
            if (!isolated) beforeRoleBand(this, subject, bands);
            on.fill(2);
          }
          continue;
        }
        if (on !== undefined) {
          for (let slot = 0; slot < on.length; slot++)
            if (on[slot] === 1 && k.values[slot] === undefined) {
              if (!isolated) beforeRoleBand(this, subject, bands);
              on[slot] = 2;
            }
        }
        for (let t = 0; t < k.touched.length; t++) {
          const slot = k.touched[t] as number;
          const value = k.values[slot];
          k.values[slot] = undefined;
          const key = this.names[slot] as string;
          const channel = this.channels[slot] as Channel<unknown>;
          const axes = k.axisTaken[slot];
          if (axes !== undefined) {
            k.axisTaken[slot] = undefined;
            pose[key] = foldTaken(
              channel,
              pose[key] as number[],
              value as number[],
              axes,
              this.gained,
            );
            continue;
          }
          // A channel folds at the weight of the members that wrote it, not the whole role.
          const taken = k.taken[slot] as number;
          const w = Math.min(this.gained, taken);
          if (channel.rest !== undefined && channel.scale) {
            // pose[key] is the copy of rest this fold made, so it is ours to write into.
            pose[key] = channel.fold
              ? channel.fold(pose[key], value, w)
              : merged(channel, key, pose[key], channel.scale(value, w));
            continue;
          }
          if (isMean(channel)) {
            foldMean(
              pose,
              key,
              slot,
              this.names.length,
              channel,
              value,
              w,
              k.valuesOwned[slot] === 1,
            );
            continue;
          }
          if (on === undefined) {
            on = new Uint8Array(this.channels.length);
            if (!isolated) beforeRoleBand(this, subject, bands);
            bands.set(name, on);
          }
          const band = on[slot] as number;
          const passes = this.passes(band === 0 ? undefined : band === 1, w);
          const next = passes ? 1 : 2;
          if (band !== next) {
            if (!isolated) beforeRoleBand(this, subject, bands);
            on[slot] = next;
          }
          if (passes) pose[key] = contributed(channel, key, pose[key], value);
        }
      } finally {
        if (logs && keepRole(this, subject, lead, on ?? null))
          keepRoleMembers(this, subject, head, name, on ?? null, lead);
      }
    }
    return pose as O;
  } catch (err) {
    if (laned && reading !== null) lanedRead(this, head.slot, reading);
    throw err;
  } finally {
    for (let n = 0; n < k.n; n++) {
      k.voices[n] = null;
      k.helds[n] = null;
      k.deltas[n] = null;
    }
    for (let m = 0; m < k.m; m++) {
      k.mVoices[m] = null;
      k.mDeltas[m] = null;
    }
    // Left set only where a channel's lerp threw partway, which the next fold must not inherit.
    for (let t = 0; t < k.touched.length; t++) {
      const slot = k.touched[t] as number;
      k.met[slot] = 0;
      k.values[slot] = undefined;
      k.axisTaken[slot] = undefined;
    }
    k.touched.length = 0;
    k.axial.fill(0);
    this.roleDepth--;
    closeLent(pose, outer);
  }
}

/** A role's band state as its first member last kept it; undefined for none. */
function seeded(
  name: RoleKey,
  lead: Subject<unknown>,
  head: Subject<unknown>,
): Uint8Array | undefined {
  let kept = roleKept(lead);
  if (kept == null) {
    let seq = -Infinity;
    for (let member: Subject<unknown> | null = head; member !== null; member = member.next) {
      const voice = member.voice as Voice<unknown, unknown> | null;
      if (voice === null || roleKey(voice) !== name) continue;
      const mark = member.bandLog?.at(-1);
      if (mark?.role && mark.seq > seq) {
        kept = mark.role;
        seq = mark.seq;
      }
    }
  }
  if (!kept) return undefined;
  return kept.slice();
}

/**
 * A band belongs to the role for this subject. Every member must be able to restore it if it leads
 * after a seek. Shared records are ineligible for history and for roles.
 */
function keepRoleMembers<I, O>(
  mix: Mixer<I, O>,
  subject: I,
  head: Subject<unknown>,
  name: RoleKey,
  on: Uint8Array | null,
  skip?: Subject<unknown>,
): void {
  for (let member: Subject<unknown> | null = head; member !== null; member = member.next) {
    const voice = member.voice as Voice<I, O> | null;
    if (member !== skip && voice !== null && roleKey(voice) === name)
      keepRole(mix, subject, member, on);
  }
}

/** Keeps a role's band state where it differs from what the member last kept. */
function keepRole<I, O>(
  mix: Mixer<I, O>,
  subject: I,
  lead: Subject<unknown>,
  on: Uint8Array | null,
): boolean {
  const kept = roleKept(lead) ?? null;
  if (kept === on) return false;
  if (kept !== null && on !== null && kept.length === on.length) {
    let same = true;
    for (let i = 0; i < on.length && same; i++) same = kept[i] === on[i];
    if (same) return false;
  }
  recordBands(mix, subject, lead, on);
  return true;
}
