import type { Channel, OffLane } from '../../types.js';
import { lerpsCoverage } from '../../values/color/color.js';
import { coverageOf } from '../../values/color/coverage.js';
import { blends } from '../../values/color/stacked-modes.js';
import { spreads } from '../fold/blank.js';
import {
  foldAtOf,
  hasStockLerp,
  isVec,
  laneNumericOf,
  lerpNumber,
  type Numeric,
  numericGeometry,
  numericOf,
  Reuse,
} from '../fold/channels.js';
import { roleTravelOf } from '../fold/roles/first.js';
import { angleRoleTravel, turnsOf } from '../fold/vec/axes.js';
import { membersOf } from '../fold/vec/members.js';
import { byId } from '../history/sorted.js';
import { crowdable } from '../mix/hosts.js';
import { eachBall } from '../mix/signals/around.js';
import { type RoleKey, roleKey } from '../mix/signals/blend.js';
import type { Subject } from '../subject/subject.js';
import { weighAt } from '../voice/records/everyone.js';
import type { Voice } from '../voice/voice.js';
import {
  bury,
  compactSparse,
  fixRows,
  join,
  regroup,
  retouchRow,
  sameCrowds,
} from './crowd/rows.js';
import { settle } from './crowd/sample.js';
import { seated, seatOf } from './crowd/seat.js';
import { wake } from './keys/fill.js';
import { Lane, type Laned, Per, type Role } from './lane.js';
import type { Lanes } from './lanes.js';
import { reach } from './meet.js';
import { markOff, markReach } from './off.js';
import { flush } from './pull/columns.js';

/** What qualifying needs of one voice: whether its patch and spec can run on a lane, and its channels. */
export interface Candidate {
  readonly id: number;
  readonly fits: boolean;
  readonly slots: readonly number[];
}

/**
 * Which channels run as lanes and which voices run on them: the fixed point where every voice
 * writing a laned channel fits and writes only laned channels. Only channels some laned voice
 * writes are laned.
 */
export function qualify(
  numeric: readonly boolean[],
  voices: readonly Candidate[],
): { channels: boolean[]; voices: Set<number> } {
  const open = numeric.slice();
  let changed = true;
  while (changed) {
    changed = false;
    for (const v of voices) {
      if (v.fits && v.slots.every((s) => open[s])) continue;
      for (const s of v.slots)
        if (open[s]) {
          open[s] = false;
          changed = true;
        }
    }
  }
  const laned = new Set<number>();
  const channels = numeric.map(() => false);
  for (const v of voices) {
    if (!v.fits || !v.slots.every((s) => open[s])) continue;
    laned.add(v.id);
    for (const s of v.slots) channels[s] = true;
  }
  return { channels, voices: laned };
}

/** The arithmetic that qualified a stock channel and its packed members. */
export interface LaneArithmetic {
  readonly channel: Channel<unknown>;
  readonly merge: Channel<unknown>['merge'];
  readonly scale: Channel<unknown>['scale'];
  readonly lerp: Channel<unknown>['lerp'];
  readonly fold: Channel<unknown>['fold'];
  readonly clamp: Channel<unknown>['clamp'];
}

/**
 * Has `sameArithmetic` watch every stock channel these voices write, and its packed members. Nothing
 * a qualify decides rests on a channel no voice has written, and a probe pays for each one watched.
 */
function watchArithmetic<I, O>(lanes: Lanes<I, O>, voices: readonly Voice<I, O>[]): void {
  lanes.arithmetic ??= [];
  const saved = lanes.arithmetic;
  const add = (channel: Channel<unknown>) => {
    if (saved.some((spec) => spec.channel === channel)) return;
    const { merge, scale, lerp, fold, clamp } = channel;
    saved.push({ channel, merge, scale, lerp, fold, clamp });
    const members = membersOf(channel);
    if (members !== undefined) for (const member of members) add(member.of);
  };
  for (const v of voices)
    for (const slot of v.slots) {
      if (lanes.watched.has(slot)) continue;
      lanes.watched.add(slot);
      const channel = lanes.host.channels[slot] as Channel<unknown>;
      if (numericGeometry(channel) !== undefined) add(channel);
    }
}

/** Checks only callbacks used in qualification, without walking the vector member tree. */
export function sameArithmetic(saved: readonly LaneArithmetic[]): boolean {
  for (const spec of saved) {
    const ch = spec.channel;
    if (
      ch.merge !== spec.merge ||
      ch.scale !== spec.scale ||
      ch.lerp !== spec.lerp ||
      ch.fold !== spec.fold ||
      ch.clamp !== spec.clamp
    )
      return false;
  }
  return true;
}

/** Consumes qualification touches only after the pass can be retried safely. */
export function qualifyLanes<I, O>(lanes: Lanes<I, O>, version: number, changed = false): void {
  const touched = lanes.touched;
  lanes.touched = [];
  try {
    if (changed || lanes.arithmetic === undefined) {
      lanes.arithmetic = undefined;
      lanes.watched.clear();
    }
    const incremental = !changed && !Number.isNaN(lanes.qualifiedVersion) && touched.length > 0;
    watchArithmetic(lanes, incremental ? touched : lanes.host.voices);
    lanes.qualifiedVersion = version;
    if (!incremental || !retouch(lanes, touched)) {
      lanes.qualifiedVersion = version;
      requalify(lanes, touched, changed);
    }
  } catch (error) {
    lanes.arithmetic = undefined;
    lanes.qualifiedVersion = Number.NaN;
    lanes.filledVersion = Number.NaN;
    for (const voice of touched) lanes.touched.push(voice);
    throw error;
  }
}

function requalify<I, O>(
  lanes: Lanes<I, O>,
  touched: readonly Voice<I, O>[],
  changed: boolean,
): void {
  flush(lanes);
  const host = lanes.host;
  lanes.filledVersion = Number.NaN;
  // An owner writes nothing and no fold meets it, so it neither takes a lane nor keeps one whole.
  const present: Voice<I, O>[] = [];
  for (const v of host.voices) {
    if (v.state === 'done') continue;
    if (v.holding === null) present.push(v);
    else v.laneDecision = v.offLane = 'none';
  }
  for (const v of present) if (v.id > lanes.known) lanes.known = v.id;
  const numeric = host.channels.map((c) => laneNumericOf(c) !== undefined);
  const whys = present.map((v) => whyOff(lanes, v));
  const fits = whys.map((w) => w === undefined);
  if (callsOff) lanes.callSupport = keepCallsOff(present, fits, host.channels);
  // Why a voice qualifying left off is: its own reason, `keepCallsOff`'s, or, fitting, that it
  // writes a channel that is not numeric or that an unfitting voice closed.
  const off = (v: Voice<I, O>, i: number): OffLane =>
    whys[i] ?? (!fits[i] ? 'calls' : v.slots.some((s) => !numeric[s]) ? 'kind' : 'shared');
  const candidates = () =>
    present.map((v, i) => ({
      id: v.id,
      fits: fits[i] as boolean,
      // A muted voice adds nothing to a channel, so it closes none.
      slots: v.muted ? [] : v.slots,
    }));
  let { channels, voices } = qualify(numeric, candidates());
  // A role folds its members together, so they run on lanes all together or not at all.
  for (let split = true; split; ) {
    split = false;
    const roles = new Map<RoleKey, number[]>();
    present.forEach((v, i) => {
      const name = roleKey(v);
      if (name === undefined) return;
      const at = roles.get(name);
      if (at === undefined) roles.set(name, [i]);
      else at.push(i);
    });
    for (const at of roles.values()) {
      const on = at.filter((i) => voices.has((present[i] as Voice<I, O>).id)).length;
      if (on === 0 || on === at.length) continue;
      for (const i of at) {
        const v = present[i] as Voice<I, O>;
        whys[i] = voices.has(v.id) ? 'role' : off(v, i);
        fits[i] = false;
      }
      split = true;
    }
    if (split) ({ channels, voices } = qualify(numeric, candidates()));
  }
  lanes.balls = [];
  present.forEach((v, i) => {
    v.offLane = voices.has(v.id) ? undefined : off(v, i);
    v.laneDecision = v.offLane ?? true;
    if (v.offLane === undefined) holdBall(lanes, v);
  });
  for (const lane of lanes.lanes) if (!voices.has(lane.voice.id)) leave(lanes, lane);
  const kept: Lane<I, O>[] = [];
  let crowded = 0;
  for (const v of present) {
    if (!voices.has(v.id)) continue;
    if (crowdable(v)) {
      crowded++;
      continue;
    }
    let lane = lanes.byId.get(v.id);
    if (lane === undefined) {
      lane = new Lane<I, O>(v);
      lane.made = lanes.probes;
    }
    v.laned = true;
    if (v.bound !== null) v.bound.reads = null;
    if (lane.epoch === 0 && v.state !== 'pending') opened(lanes, lane);
    kept.push(lane);
  }
  lanes.lanes = kept;
  lanes.roles = [];
  const roles = new Map<RoleKey, Role<I, O>>();
  for (const lane of kept) {
    lane.group = null;
    const name = roleKey(lane.voice);
    if (name === undefined) continue;
    let g = roles.get(name);
    if (g === undefined) {
      g = {
        members: [],
        met: new Float64Array(lanes.cap),
        first: new Float64Array(lanes.cap),
        sum: new Float64Array(lanes.cap),
        values: [],
        taken: [],
        raw: [],
        turnValues: [],
        turnWeights: [],
        contiguous: false,
        inline: false,
      };
      roles.set(name, g);
      lanes.roles.push(g);
    }
    g.members.push(lane);
    lane.group = g;
  }
  for (const [name, g] of roles) g.contiguous = contiguous(present, voices, name, g.members);
  lanes.dense = kept
    .filter((l) => l.voice.named === null && l.epoch > 0)
    .sort((a, b) => a.epoch - b.epoch);
  lanes.whole = kept.length + crowded === present.length;
  markOff(lanes);
  lanes.byId.clear();
  for (const lane of kept) lanes.byId.set(lane.voice.id, lane);
  // With no lane left no fill comes to let go of the subjects the last probes held.
  if (kept.length === 0 && crowded === 0) lanes.subjects = [];
  const members = present.filter((v) => voices.has(v.id) && crowdable(v));
  // The same channels laned and the same voices crowded, as when a voice over every subject comes
  // or goes among a crowd of thousands: what a rebuild would make is what is there.
  if (!changed && sameChannels(lanes, channels) && sameCrowds(lanes, members)) {
    for (const lane of kept) {
      lane.chans = lane.voice.slots.map((s) => lanes.bySlot[s] as Laned);
      lane.values = lane.chans.map(() => undefined);
    }
    for (const c of lanes.crowds)
      for (let p = 0; p < c.size; p++) {
        const v = c.voices[p];
        if (v !== undefined && seated(lanes, v, c, p) && v.state === 'done') bury(lanes, c, p);
      }
    // A crowd voice that started or began fading takes it up on its row, as `retouch` does.
    for (const v of touched) {
      if (v.state === 'done') continue;
      const s = seatOf(lanes, v);
      if (s !== null) retouchRow(lanes, s.crowd, s.row, v);
    }
    compactSparse(lanes);
    return;
  }
  // Work out the old samples while the crowds and their channels still stand.
  for (const c of lanes.crowds) fixRows(c);
  lanes.laned = [];
  lanes.copier = null;
  lanes.bySlot = host.channels.map(() => undefined);
  channels.forEach((on, slot) => {
    if (!on) return;
    const channel = host.channels[slot] as Channel<unknown>;
    const n = laneNumericOf(channel) as Numeric;
    // A rest-less channel's values are NaN until some voice passes the band: absent from the pose.
    const rest = (channel.rest ?? Number.NaN) as number | number[];
    const scalar = typeof rest === 'number' && n.axes === 1 && !isVec(channel);
    const op = n.folds ?? (n.widens === undefined ? n.op : 'sum');
    const turns = n.turn === undefined ? turnsOf(channel) : null;
    const role = roleTravelOf(channel);
    const ch: Laned = {
      name: host.names[slot] as string,
      op,
      plain: op !== 'last' && op !== 'own' && n.turn === undefined && turns === null,
      straight: n.folds === undefined && n.widens === undefined && !lerpsCoverage(channel),
      linear:
        channel.lerp === lerpNumber ||
        (hasStockLerp(channel) &&
          membersOf(channel)?.every(({ of }) => of.lerp === lerpNumber) === true),
      widen: n.widens ?? null,
      turn: n.turn ?? 0,
      turns: turns === null ? null : Float64Array.from(turns),
      coverage: coverageOf(channel),
      rawStack: blends.get(channel)?.kind === 'stack',
      role: turns === null ? role : angleRoleTravel(channel, role),
      channel,
      reuse: new Reuse(channel),
      foldAt: op === 'own' ? (foldAtOf(channel) ?? null) : null,
      scalar,
      rest: typeof rest === 'number' ? rest : (rest[0] as number),
      axes: n.axes,
      values: new Float64Array(lanes.cap * n.axes),
      start: typeof rest === 'number' ? [] : rest,
      spreads: typeof rest === 'number' ? channel.copy === undefined : spreads(channel, rest),
      index: lanes.laned.length,
    };
    lanes.laned.push(ch);
    lanes.bySlot[slot] = ch;
  });
  lanes.copies.length = 0;
  for (const ch of lanes.bySlot) lanes.copies.push(ch !== undefined);
  for (const lane of kept) {
    lane.chans = lane.voice.slots.map((s) => lanes.bySlot[s] as Laned);
    lane.values = lane.chans.map(() => undefined);
  }
  regroup(lanes, members, changed);
}

/** Why a voice cannot run on a lane, its channels aside; undefined where it can. */
function whyOff<I, O>(lanes: Lanes<I, O>, v: Voice<I, O>): OffLane | undefined {
  if (v.muted) return 'muted';
  // A voice writing nothing has no lane to fill, so it stays where its calls are made.
  if (v.slots.length === 0) return 'none';
  return lanes.host.unfit(v);
}

/** Whether `keepCallsOff` applies; settable for bench/frame.mjs. */
export let callsOff = true;

export function setCallsOff(on: boolean): void {
  callsOff = on;
}

/**
 * A voice whose patch a lane would call, as a fn voice's (no tween, keys or motion), writing only
 * arrays: a crowd writing a number reads 17% to 25% faster on lanes (bench/frame.mjs `named` under
 * CALLS_OFF, msb-uai, 2026-10-21).
 */
export function calls<I, O>(v: Voice<I, O>, channels: readonly Channel<unknown>[]): boolean {
  v.callsLane ??=
    v.built === null &&
    v.motion === undefined &&
    v.slots.every((s) => vector(channels[s] as Channel<unknown>));
  return v.callsLane;
}

/** A channel folding arrays with a rest, not `last`: what the rule was timed on. */
function vector(channel: Channel<unknown>): boolean {
  return Array.isArray(channel.rest) && numericOf(channel)?.op !== 'last';
}

/**
 * Leaves off lanes each voice calling its patch where no other fitting voice writes any of its
 * channels, but a crowd's other voices: a lane calls such a patch once a subject as the general
 * path does, and its fill walks the subjects a second time (bench/frame.mjs `fns`, 2.58 ms a frame
 * on lanes against 1.07 off, studio, 2026-10-21). Two voices over many subjects on one channel
 * fold faster on lanes (`tweenfn` with three voices).
 */
function keepCallsOff<I, O>(
  present: readonly Voice<I, O>[],
  fits: boolean[],
  channels: readonly Channel<unknown>[],
): boolean[] {
  const others = new Array<boolean>(channels.length).fill(false);
  const wide = new Array<boolean>(channels.length).fill(false);
  present.forEach((v, i) => {
    if (!fits[i]) return;
    const crowd = crowdable(v);
    if (!calls(v, channels)) for (const s of v.slots) others[s] = true;
    else if (!crowd)
      for (const s of v.slots) {
        if (wide[s]) others[s] = true;
        wide[s] = true;
      }
  });
  present.forEach((v, i) => {
    if (fits[i] && calls(v, channels) && !supportsCall(v, others)) fits[i] = false;
  });
  return others;
}

function supportsCall<I, O>(voice: Voice<I, O>, support: readonly boolean[]): boolean {
  return voice.slots.some((slot) => support[slot]);
}

/** Whether qualifying laned exactly the channels laned now. */
function sameChannels<I, O>(lanes: Lanes<I, O>, channels: readonly boolean[]): boolean {
  const by = lanes.bySlot;
  if (by.length !== channels.length) return false;
  for (let i = 0; i < by.length; i++) if ((by[i] !== undefined) !== channels[i]) return false;
  return true;
}

/**
 * A voice starts playing on a lane or crowd: its epoch. Every subject meets a voice over all of
 * them on its next probe; a voice naming its subjects marks only those.
 */
export function open<I, O>(lanes: Lanes<I, O>, v: Voice<I, O>): number {
  const epoch = ++lanes.epochs;
  if (v.named === null) {
    lanes.wide = epoch;
    return epoch;
  }
  for (const subject of v.named.list) {
    const slot = lanes.host.slotOf(subject);
    if (slot < 0 || slot >= lanes.cap) continue;
    const i = slot * Per.SLOT + Per.SEEN;
    const seen = lanes.per[i] as number;
    const from = seen < 0 ? -1 - seen : seen;
    lanes.per[i] = -1 - Math.min(from, epoch - 1);
  }
  return epoch;
}

/**
 * Takes the voices `touch` named on or off their crowds, each as it now stands; false at the
 * first that cannot be, which needs a qualify: a role member leaving a lane, one leaving the
 * general path where a voice still present writes one of its channels, which may open, or one that
 * joins anything but a crowd on a laned channel. Any retirement that could close a channel or
 * change the array-call heuristic also qualifies again.
 * A crowd a quarter empty rows is compacted.
 */
function retouch<I, O>(lanes: Lanes<I, O>, touched: Voice<I, O>[]): boolean {
  byId(touched);
  let kept = 0;
  for (let i = 0; i < touched.length; i++)
    if (i === 0 || touched[i] !== touched[i - 1]) touched[kept++] = touched[i] as Voice<I, O>;
  touched.length = kept;
  if (retiredWriters(lanes, touched)) return false;
  const left: Voice<I, O>[] = [];
  const channels = lanes.host.channels;
  for (const v of touched) {
    const known = v.id <= lanes.known;
    if (v.id > lanes.known) lanes.known = v.id;
    if (callsOff && v.state === 'done' && known && v.laneDecision !== undefined) {
      const caller = calls(v, channels);
      if (
        caller
          ? !crowdable(v)
          : v.slots.some(
              (slot) => lanes.callSupport[slot] && vector(channels[slot] as Channel<unknown>),
            )
      )
        return false;
    }
    const s = seatOf(lanes, v);
    if (s !== null) {
      if (v.state === 'done') {
        bury(lanes, s.crowd, s.row);
        continue;
      }
      retouchRow(lanes, s.crowd, s.row, v);
      continue;
    }
    if (v.state === 'done' && !known) continue;
    const lane = lanes.byId.get(v.id);
    if (lane !== undefined) {
      if (!relane(lanes, lane)) return false;
      continue;
    }
    if (v.state === 'done') {
      if (v.spec.role !== undefined) return false;
      left.push(v);
      continue;
    }
    // A role's members are on lanes together or not at all, so one joining may move the others.
    if (v.spec.role !== undefined) return false;
    const laned = !v.muted && v.slots.some((slot) => lanes.bySlot[slot] !== undefined);
    const why = whyOff(lanes, v);
    const fits = why === undefined;
    let unsupported = false;
    if (fits && callsOff) {
      if (calls(v, channels)) {
        // Wide callers can support each other, so a join can change the support itself.
        if (!crowdable(v)) return false;
        unsupported = !supportsCall(v, lanes.callSupport);
        if (laned && unsupported) return false;
      } else if (
        v.slots.some(
          (slot) => !lanes.callSupport[slot] && vector(channels[slot] as Channel<unknown>),
        )
      ) {
        return false;
      }
    }
    if (!laned && (!fits || unsupported)) {
      v.laneDecision = v.offLane = why ?? 'calls';
      lanes.whole = false;
      markReach(lanes, v);
      continue;
    }
    if (known || !fits || !laned || v.slots.some((slot) => lanes.bySlot[slot] === undefined))
      return false;
    if (crowdable(v)) join(lanes, v, undefined, undefined, lanes.crowds);
    else enlane(lanes, v);
    holdBall(lanes, v);
  }
  if (left.length > 0 && !settleLeft(lanes, left)) return false;
  compactSparse(lanes);
  // As a qualify leaving nothing on lanes: no fill comes to let go of what the last probes held.
  if (lanes.lanes.length === 0 && lanes.crowds.every((c) => c.dead === c.size)) lanes.subjects = [];
  return true;
}

/** Whether a retiring lane can change qualification or stop a bound from being watched. */
function retiredWriters<I, O>(lanes: Lanes<I, O>, touched: readonly Voice<I, O>[]): boolean {
  let lost: Set<number> | undefined;
  for (const v of touched) {
    if (v.state !== 'done' || (!lanes.byId.has(v.id) && seatOf(lanes, v) === null)) continue;
    let watched = false;
    eachBall(v.blend?.of.by ?? v.spec.weight, () => {
      watched = true;
    });
    if (watched) return true;
    lost ??= new Set();
    for (const slot of v.slots) lost.add(slot);
  }
  if (lost === undefined || lost.size === 0) return false;
  const kept = new Set<number>();
  const channels = lanes.host.channels;
  // Run once a frame a voice retires, over every voice: `churn` spent 15% of its frame here. With
  // no voice that `calls`, it can stop once each lost channel has a writer.
  const asked = callsOff && (lanes.host.anyCalls || lanes.host.projecting);
  // A voice joining in this touch keeps a channel too: `retouch` lanes it there or qualifies. The
  // joining voices go first: a voice replaced in one touch, as `swap` does every frame, has its
  // writer there, and the walk over every voice would find it last.
  for (const v of touched) if (keeps(v, lost, kept, asked, channels)) return true;
  if (!asked && kept.size === lost.size) return false;
  const voices = lanes.host.voices;
  for (let i = 0; i < voices.length; i++) {
    const v = voices[i] as Voice<I, O>;
    if (!v.laned) continue;
    if (keeps(v, lost, kept, asked, channels)) return true;
    if (!asked && kept.size === lost.size) return false;
  }
  return kept.size !== lost.size;
}

/** Adds to `kept` the lost channels a voice still present writes; true where one of them `calls`. */
function keeps<I, O>(
  v: Voice<I, O>,
  lost: Set<number>,
  kept: Set<number>,
  asked: boolean,
  channels: readonly Channel<unknown>[],
): boolean {
  if (v.state === 'done') return false;
  const slots = v.slots;
  for (let k = 0; k < slots.length; k++) {
    const slot = slots[k] as number;
    if (!lost.has(slot)) continue;
    if (asked && calls(v, channels)) return true;
    kept.add(slot);
  }
  return false;
}

/**
 * Settles the lanes after voices ended off lanes, setting whether they are whole again as a qualify
 * would, where the fixed point `qualify` finds still stands: none of them writes a numeric channel
 * any voice still present writes, so no channel they closed opens for another. False, changing
 * nothing, where it does not.
 */
function settleLeft<I, O>(lanes: Lanes<I, O>, left: readonly Voice<I, O>[]): boolean {
  const host = lanes.host;
  const closed = new Set<number>();
  for (const v of left)
    for (const s of v.slots)
      if (laneNumericOf(host.channels[s] as Channel<unknown>) !== undefined) closed.add(s);
  let whole = true;
  for (const v of host.voices) {
    if (v.state === 'done' || v.holding !== null) continue;
    if (v.offLane !== undefined) whole = false;
    if (closed.size > 0) for (const s of v.slots) if (closed.has(s)) return false;
  }
  lanes.whole = whole;
  markOff(lanes);
  return true;
}

/** A lane's voice started playing: its epoch, and room up front where it reaches every subject. */
function opened<I, O>(lanes: Lanes<I, O>, lane: Lane<I, O>): void {
  const v = lane.voice;
  lane.epoch = open(lanes, v);
  if (v.named === null && v.spec.target === undefined) {
    lane.reserve(lanes.live, lanes.cap);
    if (placesAll(lanes, lane)) placeAll(lanes, lane);
  }
}

/**
 * Whether a lane just opened can take every numbered subject now, its first call or read for each
 * made by the fill: a stateless fn or keys voice sharing one record, which every subject would meet
 * at its next probe, in a host that probed every subject last frame. One by one, each probe would
 * meet it and make its first call or read there (`foldNow` in `meet.ts`).
 */
function placesAll<I, O>(lanes: Lanes<I, O>, lane: Lane<I, O>): boolean {
  const v = lane.voice;
  return (
    v.sharing &&
    v.everyone !== null &&
    lane.motion === undefined &&
    !v.keeping &&
    typeof v.spec.weight !== 'function' &&
    lane.list.length === 0 &&
    lanes.lastDistinct >= lanes.live
  );
}

/** Gives every numbered subject a position on a lane `placesAll` passed. */
function placeAll<I, O>(lanes: Lanes<I, O>, lane: Lane<I, O>): void {
  const rec = lane.voice.everyone as Subject<unknown>;
  const numbers = lanes.numbers;
  const size = Math.min(numbers.size, lanes.cap);
  for (let slot = 0; slot < size; slot++) {
    if (!numbers.has(slot)) continue;
    lane.add(slot, rec);
    if (lane.idle) reach(lanes, slot, 1);
  }
  lane.every = true;
}

/**
 * Has `current` watch the `around` ball weighing a voice just laned or crowded, until a fill
 * snaps where it stands.
 */
function holdBall<I, O>(lanes: Lanes<I, O>, v: Voice<I, O>): void {
  eachBall(v.blend?.of.by ?? v.spec.weight, (_ball, input) => {
    if (lanes.balls.some((held) => held.ball === input.ball && held.mix === input.mix)) return;
    const i = lanes.balls.push(input) - 1;
    if (5 * i < lanes.ballsAt.length) lanes.ballsAt[5 * i] = Number.NaN;
  });
}

/**
 * A new voice that fits and writes only laned channels, and that no crowd takes, gets a lane at
 * the end of the order, its id being past every other: what a qualify would give it, since such a
 * voice joining cannot unlane a channel.
 */
function enlane<I, O>(lanes: Lanes<I, O>, v: Voice<I, O>): void {
  const lane = new Lane<I, O>(v);
  lane.made = lanes.probes;
  v.laned = true;
  v.laneDecision = true;
  if (v.bound !== null) v.bound.reads = null;
  if (v.state !== 'pending') opened(lanes, lane);
  lane.chans = v.slots.map((s) => lanes.bySlot[s] as Laned);
  lane.values = lane.chans.map(() => undefined);
  lanes.lanes.push(lane);
  lanes.byId.set(v.id, lane);
  if (v.named === null && lane.epoch > 0) lanes.dense.push(lane);
}

/**
 * A laned voice that started playing or finished, as a qualify would take it: a lane leaving
 * cannot lane or unlane another channel. False for a role member, which a qualify must take.
 */
function relane<I, O>(lanes: Lanes<I, O>, lane: Lane<I, O>): boolean {
  const v = lane.voice;
  if (v.state !== 'done') {
    if (lane.epoch === 0 && v.state !== 'pending') {
      opened(lanes, lane);
      if (v.named === null) lanes.dense.push(lane);
    }
    return true;
  }
  if (lane.group !== null) return false;
  leave(lanes, lane);
  lanes.lanes.splice(lanes.lanes.indexOf(lane), 1);
  const d = lanes.dense.indexOf(lane);
  if (d >= 0) lanes.dense.splice(d, 1);
  lanes.byId.delete(v.id);
  return true;
}

/** Hands a voice back to the general path, with the weights `weightOf` reports kept on its records. */
function leave<I, O>(lanes: Lanes<I, O>, lane: Lane<I, O>): void {
  // A retired voice reports no weight, so only a motion's samples are left to settle.
  const done = lane.voice.state === 'done';
  if (!done || lane.motion !== undefined)
    for (let p = 0; p < lane.list.length; p++) {
      const rec = lane.records[p];
      const slot = lane.list[p] as number;
      if (lane.motion !== undefined) {
        if (rec !== undefined) settle(lanes, lane, p, slot, rec);
        else lane.fix(p);
      }
      const w = done ? undefined : lanes.reported(lane, slot);
      if (rec !== undefined && w !== undefined) {
        if (lane.voice.sharing) weighAt(lane.voice, slot, w, lanes.cap);
        else rec.weight = w;
      }
    }
  if (lane.idle) wake(lanes, lane);
  const run = lane.motion;
  if (run !== undefined) {
    const watching = lanes.motionLanes.get(run);
    if (watching?.delete(lane) && watching.size === 0) {
      lanes.motionLanes.delete(run);
      if (!lanes.motionSeats.has(run)) run.unwatchLanes(lanes);
    }
  }
  lane.voice.laned = false;
  // Only read by the fold it was set for, but the lane would stay held until another fold sets it.
  if (lanes.folding === lane) {
    lanes.folding = null;
    lanes.rec = null;
  }
}

/**
 * Whether a role's members, in the order lanes run, have no laned or crowded voice of another
 * role or none between them, so its every subject folds at its first member's turn.
 */
function contiguous<I, O>(
  present: readonly Voice<I, O>[],
  voices: ReadonlySet<number>,
  name: RoleKey,
  members: readonly Lane<I, O>[],
): boolean {
  for (let i = 1; i < members.length; i++)
    if ((members[i] as Lane<I, O>).voice.id <= (members[i - 1] as Lane<I, O>).voice.id)
      return false;
  const lo = (members[0] as Lane<I, O>).voice.id;
  const hi = (members[members.length - 1] as Lane<I, O>).voice.id;
  for (const v of present)
    if (v.id > lo && v.id < hi && voices.has(v.id) && roleKey(v) !== name) return false;
  return true;
}
