import { spaceOf } from '../../../values/motion/laws/spaces.js';
import { motionOf } from '../../../values/motion/motion.js';
import type { Motions } from '../../../values/motion/motions.js';
import type { Voice } from '../../voice/voice.js';
import { KeyRows } from '../keys/keyrows.js';
import { type Laned, Per, probedWeight, Row } from '../lane.js';
import type { Lanes } from '../lanes.js';
import { reach } from '../meet.js';
import { open } from '../qualify.js';
import { Crowd, Flag, Hot, none } from './crowd.js';
import { settle } from './sample.js';
import { Seat, seatOf } from './seat.js';

/** Whether two crowds' channels are the same list. */
function same(a: readonly Laned[], b: readonly Laned[], names = false): boolean {
  if (a.length !== b.length) return false;
  for (let i = 0; i < a.length; i++)
    if (names ? a[i]?.name !== b[i]?.name : a[i] !== b[i]) return false;
  return true;
}

/** Takes a crowd row off its subject, to be placed again if a probe meets it again. */
export function unplace<I, O>(lanes: Lanes<I, O>, c: Crowd<I, O>, p: number): void {
  const slot = c.list[p] as number;
  if (slot >= 0) {
    if (c.idle) reach(lanes, slot, -1);
    lanes.placed.remove(slot, c.voices[p] as Voice<I, O>);
  }
  c.list[p] = -1;
  c.records[p] = undefined;
  c.deltas[p] = null;
  const f = p * c.stride + Hot.FLAGS;
  c.hot[f] = (c.hot[f] as number) & ~(Flag.PLACED | Flag.READY);
  const o = p * Row.STRIDE;
  c.data[o + Row.MSLOT] = -1;
  c.data[o + Row.SAMPLED] = -1;
  c.data[o + Row.MET] = 0;
}

/**
 * Whether every voice qualifying for a crowd has its row, and every row's voice either qualified
 * or is done, so the crowds stand as a rebuild would leave them, departed rows aside.
 */
export function sameCrowds<I, O>(lanes: Lanes<I, O>, members: readonly Voice<I, O>[]): boolean {
  let live = 0;
  for (const v of members) {
    if (!lanes.seats.has(v.id)) return false;
    live++;
  }
  let rows = 0;
  for (const s of lanes.seats.values()) {
    if ((s.crowd.voices[s.row] as Voice<I, O>).state !== 'done') rows++;
  }
  return rows === live;
}

/**
 * Rebuilds the crowds from the voices that belong in one, in voice order: a voice already in a
 * crowd keeps its row's numbers, a new one gets a row a probe will place, and a voice no longer in
 * one is handed back to the general path, as a lane's voice is when it leaves.
 */
export function regroup<I, O>(lanes: Lanes<I, O>, members: Voice<I, O>[], rekey = false): void {
  const keep = new Set(members.map((v) => v.id));
  for (const c of lanes.crowds)
    for (let p = 0; p < c.size; p++) {
      const v = c.voices[p];
      if (v !== undefined && (!keep.has(v.id) || v.state === 'done')) leaveCrowd(lanes, c, p);
    }
  const old = lanes.crowds;
  const was = new Map(lanes.seats);
  for (const s of was.values()) s.lanes = null;
  lanes.crowds = [];
  lanes.seats.clear();
  lanes.motionSeats.clear();
  lanes.overlap = false;
  for (const v of members) {
    const from = was.get(v.id);
    join(lanes, v, from?.crowd, from?.row, old, rekey);
  }
  for (const c of old) for (let p = 0; p < c.size; p++) unlodgeRow(c, p);
  keepLaws(lanes);
}

/**
 * Gives a voice the next row of its channels' crowd, made if there is none: a copy of the row it
 * had in `from` at `at`, or a new one. `old` holds the crowds being replaced, whose idle state a
 * new crowd on the same channels keeps. Rows stay in voice order only because voices join in it.
 */
export function join<I, O>(
  lanes: Lanes<I, O>,
  v: Voice<I, O>,
  from: Crowd<I, O> | undefined,
  at: number | undefined,
  old: readonly Crowd<I, O>[],
  rekey = false,
): void {
  const chans = v.slots.map((s) => lanes.bySlot[s] as Laned);
  let c = lanes.crowds.find((o) => same(o.chans, chans));
  if (c === undefined) {
    const first = chans[0] as Laned;
    c = new Crowd<I, O>(
      chans,
      first.axes,
      chans.length === 1 ? spaceOf(first.channel)?.placed : undefined,
    );
    const was = old.find((o) => same(o.chans, chans, true));
    if (was !== undefined) c.idle = was.idle;
    for (const o of lanes.crowds)
      if (o.chans.some((ch) => chans.includes(ch))) lanes.overlap = true;
    lanes.crowds.push(c);
  }
  const p = c.size;
  c.reserve(p + 1);
  if (from !== undefined && at !== undefined) copyRow(from, at, c, p, from.keys, rekey);
  else newRow(lanes, c, p, v);
  if (c.hot[p * c.stride + Hot.EPOCH] === 0 && v.state !== 'pending')
    c.hot[p * c.stride + Hot.EPOCH] = open(lanes, v);
  const seat = new Seat<I, O>(lanes, c, p, from === undefined ? lanes.probes : 0);
  lanes.seats.set(v.id, seat);
  v.seat = seat;
  const run = c.motions[p];
  if (run !== undefined) watchCrowd(lanes, run, seat);
  v.laned = true;
  v.laneDecision = true;
}

/** A crowd row takes up its voice as it now stands: opened once it starts, its fields copied again. */
export function retouchRow<I, O>(
  lanes: Lanes<I, O>,
  c: Crowd<I, O>,
  p: number,
  v: Voice<I, O>,
): void {
  const h = p * c.stride;
  if (c.hot[h + Hot.EPOCH] === 0 && v.state !== 'pending') c.hot[h + Hot.EPOCH] = open(lanes, v);
  c.hot[h + Hot.FLAGS] = (c.hot[h + Hot.FLAGS] as number) | Flag.VOICE;
}

/** Works out every row's last sample now, as copying a row needs, before any row is moved. */
export function fixRows<I, O>(c: Crowd<I, O>): void {
  // One whose voice has left has no easing to ask, and is copied nowhere.
  for (let p = 0; p < c.size; p++) if ((c.list[p] as number) >= 0) c.fix(p);
}

/**
 * Compacts every crowd a quarter or more empty rows, past 64 of them: each fill walks every row,
 * and at half a crowd replacing a voice a frame carried as many empty rows as live ones.
 */
export function compactSparse<I, O>(lanes: Lanes<I, O>): void {
  let compacted = false;
  for (const c of lanes.crowds) {
    if (!(c.dead > 64 && c.dead * 4 >= c.size)) continue;
    compact(lanes, c);
    compacted = true;
  }
  if (compacted) keepLaws(lanes);
}

/**
 * Slides a crowd's rows down over the empty ones its departed voices left, in order, so its rows
 * stay in voice order; a qualify did this by rebuilding every crowd, a dropped frame at 10k rows.
 */
function compact<I, O>(lanes: Lanes<I, O>, c: Crowd<I, O>): void {
  fixRows(c);
  // The rows' stops are copied into a fresh pool, leaving the departed rows' behind.
  const keys = c.keys;
  c.keys = new KeyRows();
  c.staleRows.clear();
  c.stale = false;
  let q = 0;
  for (let p = 0; p < c.size; p++) {
    const v = c.voices[p];
    const s = v === undefined ? null : seatOf(lanes, v);
    if (s === null || s.crowd !== c || s.row !== p) {
      unlodgeRow(c, p);
      c.odd?.delete(p);
      continue;
    }
    if (q !== p) {
      copyRow(c, p, c, q, keys);
      c.odd?.delete(p);
      s.row = q;
    } else {
      copyKeys(keys, c, q);
      if (((c.hot[q * c.stride + Hot.FLAGS] as number) & Flag.STALE) !== 0) {
        c.stale = true;
        c.staleRows.add(q);
      }
    }
    q++;
  }
  c.list.length = q;
  c.voices.length = q;
  c.records.length = q;
  c.deltas.length = q;
  c.motions.length = q;
  c.eases.length = q;
  c.laws.length = q;
  c.dead = 0;
}

/** A crowd voice left: its row stays, empty, until the crowd is compacted or rebuilt. */
export function bury<I, O>(lanes: Lanes<I, O>, c: Crowd<I, O>, p: number): void {
  leaveCrowd(lanes, c, p);
  c.list[p] = -1;
  c.records[p] = undefined;
  c.deltas[p] = null;
  c.voices[p] = undefined;
  c.motions[p] = undefined;
  c.eases[p] = undefined;
  c.hot[p * c.stride + Hot.FLAGS] = 0;
  c.dead++;
}

/** Copies `n` numbers of a row; a view of them to hand `set` was three objects a row moved. */
function carry(from: Float64Array, a: number, to: Float64Array, b: number, n: number): void {
  for (let i = 0; i < n; i++) to[b + i] = from[a + i] as number;
}

function copyRow<I, O>(
  from: Crowd<I, O>,
  p: number,
  to: Crowd<I, O>,
  q: number,
  keys = from.keys,
  rekey = false,
): void {
  from.fix(p);
  to.list[q] = from.list[p] as number;
  carry(from.data, p * Row.STRIDE, to.data, q * Row.STRIDE, Row.STRIDE);
  carry(from.hot, p * from.stride, to.hot, q * to.stride, from.stride);
  const voice = from.voices[p] as Voice<I, O>;
  if (rekey && voice.built !== null) {
    const h = q * to.stride;
    const at = to.keys.add(voice.built, to.chans, voice.lerps);
    const flags = (to.hot[h + Hot.FLAGS] as number) & ~Flag.FLAT;
    if (at >= 0) {
      to.hot[h + Hot.AT] = at;
      to.hot[h + Hot.X0] = voice.duration;
      to.hot[h + Hot.MS] = voice.passes;
    }
    to.restale(q, flags | (at >= 0 ? Flag.FLAT : 0));
  } else copyKeys(keys, to, q);
  if (((from.hot[p * from.stride + Hot.FLAGS] as number) & Flag.STALE) !== 0) {
    to.stale = true;
    to.staleRows.add(q);
  }
  carry(from.samples, p * from.axes, to.samples, q * to.axes, from.axes);
  to.deltas[q] = from.deltas[p] ?? null;
  to.records[q] = from.records[p];
  to.voices[q] = voice;
  const run = from.motions[p];
  to.motions[q] = run;
  if (run?.lodgedIn(from.hot, p * from.stride + Hot.AT))
    run.relodge(to.hot, q * to.stride + Hot.AT);
  to.eases[q] = from.eases[p];
  to.laws[q] = from.laws[p] as Float64Array;
  const odd = from.odd?.get(p);
  if (odd !== undefined) {
    to.odd ??= new Map();
    to.odd.set(q, odd);
  }
}

/** Copies row `q`'s stops, as its `hot` holds their place in `keys`, into its crowd's pool. */
function copyKeys<I, O>(keys: KeyRows, c: Crowd<I, O>, q: number): void {
  const h = q * c.stride;
  if (((c.hot[h + Hot.FLAGS] as number) & Flag.FLAT) !== 0)
    c.hot[h + Hot.AT] = c.keys.copy(keys, c.hot[h + Hot.AT] as number);
}

function newRow<I, O>(lanes: Lanes<I, O>, c: Crowd<I, O>, p: number, v: Voice<I, O>): void {
  const run = motionOf<I>(v.patch);
  const h = p * c.stride;
  c.hot.fill(0, h, h + c.stride);
  const at = v.built === null ? -1 : c.keys.add(v.built, c.chans, v.lerps);
  if (at >= 0) {
    c.hot[h + Hot.AT] = at;
    c.hot[h + Hot.X0] = v.duration;
    c.hot[h + Hot.MS] = v.passes;
  }
  c.restale(
    p,
    Flag.VOICE |
      (run === undefined ? 0 : Flag.MOTION) |
      (run?.ease === undefined || run.space !== null ? 0 : Flag.TWEEN) |
      (at >= 0 ? Flag.FLAT : 0),
  );
  c.hot[h + Hot.ID] = v.id;
  c.list[p] = -1;
  const o = p * Row.STRIDE;
  c.data.fill(0, o, o + Row.STRIDE);
  c.data[o + Row.MSLOT] = -1;
  c.data[o + Row.SAMPLED] = -1;
  c.deltas[p] = null;
  c.records[p] = undefined;
  c.voices[p] = v;
  c.motions[p] = run;
  if (run === undefined) {
    c.laws[p] = none;
    c.eases[p] = undefined;
    return;
  }
  c.laws[p] = lawOf(lanes, run);
  run.lodge(c.hot, h + Hot.AT, c.laws[p] as Float64Array, c.axes);
  c.eases[p] = run.ease;
}

/** A shared patch reports changes through one watcher, which refreshes all its crowd rows. */
function watchCrowd<I, O>(lanes: Lanes<I, O>, run: Motions<I>, seat: Seat<I, O>): void {
  let watching = lanes.motionSeats.get(run);
  if (watching === undefined) {
    watching = new Set();
    lanes.motionSeats.set(run, watching);
    run.watchLanes(lanes);
  }
  watching.add(seat);
}

/** Retains only the laws referenced by motion rows that survived a restructure. */
function keepLaws<I, O>(lanes: Lanes<I, O>): void {
  const known = lanes.lawsByKey;
  known.clear();
  let keepsLast = false;
  for (const c of lanes.crowds)
    for (let p = 0; p < c.size; p++) {
      if (c.motions[p] === undefined) continue;
      const law = c.laws[p] as Float64Array;
      known.set(law.join(' '), law);
      if (law === lanes.lastLaw) keepsLast = true;
    }
  if (!keepsLast) lanes.lastLaw = null;
}

/** A patch's law, as the one array every crowd row with the same law shares. */
function lawOf<I, O>(lanes: Lanes<I, O>, run: Motions<I>): Float64Array {
  // Most crowds' voices share one law, so the last one found is checked before any key is made.
  const last = lanes.lastLaw;
  if (last !== null && run.hasLaw(last)) return last;
  const law = lawKeyed(lanes, run);
  lanes.lastLaw = law;
  return law;
}

function lawKeyed<I, O>(lanes: Lanes<I, O>, run: Motions<I>): Float64Array {
  const law = run.law();
  const key = law.join(' ');
  const known = lanes.lawsByKey.get(key);
  if (known !== undefined) return known;
  lanes.lawsByKey.set(key, law);
  return law;
}

/** Hands a crowd voice back to the general path, as `leave` does a lane's. */
function leaveCrowd<I, O>(lanes: Lanes<I, O>, c: Crowd<I, O>, p: number): void {
  const slot = c.list[p] as number;
  const rec = c.records[p];
  if (slot >= 0) {
    if (rec !== undefined && c.motions[p] !== undefined) settle(lanes, c, p, slot, rec);
    else c.fix(p);
    const w = reportedRow(lanes, c, p, slot);
    if (rec !== undefined && w !== undefined) rec.weight = w;
    // Its row is emptied or left behind with its crowd, so the subject has it placed no longer.
    lanes.placed.remove(slot, c.voices[p] as Voice<I, O>);
    if (c.idle) reach(lanes, slot, -1);
  }
  const run = c.motions[p];
  const v = c.voices[p] as Voice<I, O>;
  const seat = seatOf(lanes, v);
  if (seat !== null && seat.crowd === c && seat.row === p) {
    lanes.seats.delete(v.id);
    seat.lanes = null;
    v.seat = null;
    if (run !== undefined) {
      const seats = lanes.motionSeats.get(run);
      seats?.delete(seat);
      if (seats?.size === 0) {
        lanes.motionSeats.delete(run);
        if (!lanes.motionLanes.has(run)) run.unwatchLanes(lanes);
      }
    }
  }
  unlodgeRow(c, p);
  v.laned = false;
}

/** Gives the patch lodged in row `p` of `c`, if one is, a buffer of its own again. */
function unlodgeRow<I, O>(c: Crowd<I, O>, p: number): void {
  const run = c.motions[p];
  if (run?.lodgedIn(c.hot, p * c.stride + Hot.AT)) run.unlodge();
}

/** A crowd row's weight as `reported` reads a lane position's. */
export function reportedRow<I, O>(
  lanes: Lanes<I, O>,
  c: Crowd<I, O>,
  p: number,
  slot: number,
): number | undefined {
  const o = slot * Per.SLOT;
  if (!((lanes.per[o + Per.LANE_PROBE] as number) > (lanes.per[o + Per.GENERAL_PROBE] as number)))
    return undefined;
  if ((c.list[p] as number) !== slot) return undefined;
  const made = seatOf(lanes, c.voices[p] as Voice<I, O>)?.made ?? 0;
  if (!((lanes.per[o + Per.LANE_PROBE] as number) > made)) return undefined;
  return probedWeight(c.data, p * Row.STRIDE, lanes.per[o + Per.LANE_FILL] as number);
}
