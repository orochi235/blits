import type { Subject } from '../subject/subject.js';
import { borrow, giveBack, shut } from '../voice/records/everyone.js';
import type { Voice } from '../voice/voice.js';
import { Flag, Hot } from './crowd/crowd.js';
import { seatOf } from './crowd/seat.js';
import { type Lane, Per, Row } from './lane.js';
import type { Lanes } from './lanes.js';

/**
 * Whether the lanes a probe of the subject at `slot` just met (`met`) can be folded on the general
 * path after the lanes' values: none is in a role or a crowd, the subject owes none already this
 * fill, and each comes after every other laned voice in voice order, so folding it last folds in
 * the general path's order.
 */
export function owable<I, O>(lanes: Lanes<I, O>, slot: number): boolean {
  if (lanes.metCrowd || lanes.owes(slot)) return false;
  // Subjects meeting the same lanes in one fill get the same answer, and a list is kept only once true.
  const met = lanes.met;
  const n = lanes.metN;
  if (lanes.owed.last(met, n)) return true;
  let other = Number.NEGATIVE_INFINITY;
  for (const lane of lanes.lanes) {
    const id = lane.voice.id;
    if (id <= other) continue;
    const at = met.indexOf(id);
    if (at < 0 || at >= n) other = id;
  }
  for (const c of lanes.crowds)
    if (c.size > 0) other = Math.max(other, c.hot[(c.size - 1) * c.stride + Hot.ID] as number);
  for (let i = 0; i < n; i++) {
    const id = met[i] as number;
    if (id <= other || (lanes.byId.get(id) as Lane<I, O>).group !== null) return false;
  }
  return true;
}

/**
 * Whether a lane's voice alone can be folded on the general path after the lanes' values: it is in
 * no role, and no laned voice after it in voice order writes a channel it writes, so folding it
 * last folds each of its channels in the general path's order. The same for every subject in one
 * fill, so asked once a fill.
 */
export function owableAlone<I, O>(lanes: Lanes<I, O>, lane: Lane<I, O>): boolean {
  if (lane.aloneFill === lanes.fills) return lane.aloneOwable;
  const id = lane.voice.id;
  let ok = lane.group === null;
  for (const c of lanes.crowds)
    if (ok && c.size > 0 && (c.hot[(c.size - 1) * c.stride + Hot.ID] as number) > id) ok = false;
  for (const other of lanes.lanes) {
    if (!ok) break;
    if (other.voice.id <= id) continue;
    for (const ch of other.chans) if (lane.chans.includes(ch)) ok = false;
  }
  if (lane.alone.length === 0) lane.alone.push(id);
  lane.aloneFill = lanes.fills;
  lane.aloneOwable = ok;
  return ok;
}

/**
 * Gives a probed subject a position on every lane that started playing since the subject was last
 * checked and that reaches it, and says whether the probe still reads the lanes, given `lane`,
 * whether it would have. Kept out of `prepare`, which V8 then inlines into its callers.
 */
export function meet<I, O>(
  lanes: Lanes<I, O>,
  slot: number,
  subject: I,
  head: Subject<unknown> | null,
  lane: boolean,
): boolean {
  const seen = lanes.per[slot * Per.SLOT + Per.SEEN] as number;
  const from = seen < 0 ? -1 - seen : seen;
  lanes.per[slot * Per.SLOT + Per.SEEN] = lanes.epochs;
  let met = false;
  lanes.metN = 0;
  lanes.metCrowd = false;
  const dense = lanes.dense;
  for (let i = dense.length - 1; i >= 0; i--) {
    const lane = dense[i] as Lane<I, O>;
    if (lane.epoch <= from) break;
    if (lane.positionOf(slot) >= 0) continue;
    const held = lanes.host.meet(lane.voice, subject, head, slot);
    if (!held.reaches) continue;
    lane.add(slot, held);
    if (lane.idle) reach(lanes, slot, 1);
    lanes.met[lanes.metN++] = lane.voice.id;
    met = true;
  }
  // `open` marks every subject a voice naming it starts on, so an unmarked one has none to meet.
  const naming = seen < 0 ? lanes.host.naming(subject) : undefined;
  if (naming !== undefined)
    for (const voice of naming) {
      const lane = lanes.byId.get(voice.id);
      if (lane === undefined) {
        if (place(lanes, voice, slot, subject, from, head)) {
          met = true;
          lanes.metCrowd = true;
        }
        continue;
      }
      if (lane.epoch <= from || lane.positionOf(slot) >= 0) continue;
      const held = lanes.host.meet(voice, subject, head, slot);
      if (!held.reaches) continue;
      lane.add(slot, held);
      if (lane.idle) reach(lanes, slot, 1);
      lanes.met[lanes.metN++] = voice.id;
      met = true;
    }
  if (!met) return lane;
  // Met newest first; folded, as the general path folds them, in voice order.
  const ids = lanes.met;
  for (let i = 1; i < lanes.metN; i++) {
    const id = ids[i] as number;
    let j = i - 1;
    for (; j >= 0 && (ids[j] as number) > id; j--) ids[j + 1] = ids[j] as number;
    ids[j + 1] = id;
  }
  // The fill ran before the subject had these positions. Where every voice it just met folds
  // after every other laned voice, the general path folds just those onto the lanes' values;
  // otherwise it reads the general path all frame.
  const o = slot * Per.SLOT;
  if (lane && lanes.per[o + Per.IDLE] === 0) {
    const again = foldsAgain(lanes, slot);
    if (again || owable(lanes, slot)) {
      if (!foldNow(lanes, slot, subject, again)) lanes.owed.owe(slot, lanes.met, lanes.metN);
      return true;
    }
  }
  lanes.per[o + Per.FILLED] = lanes.fills;
  return false;
}

/**
 * Whether the subject at `slot` met the lanes the last subject `foldNow` folded met, in the same
 * fill: `owable` and `foldNow`'s own checks then answer as they did for that one.
 */
function foldsAgain<I, O>(lanes: Lanes<I, O>, slot: number): boolean {
  if (lanes.foldsFill !== lanes.fills || lanes.metCrowd || lanes.owes(slot)) return false;
  const folds = lanes.folds;
  const n = lanes.metN;
  if (folds.length !== n) return false;
  for (let i = 0; i < n; i++) if (folds[i] !== lanes.met[i]) return false;
  return true;
}

/**
 * Folds the lanes a probe of the subject at `slot` just met onto the lanes' values, making each
 * one's first call or read for the subject as the general path would for this probe, where every
 * one is a stateless fn or keys voice that ran this fill; false, leaving them owed, where any is
 * not. The fold is last in voice order, as `owable` found, so it folds as the general path would
 * after the fill.
 */
function foldNow<I, O>(lanes: Lanes<I, O>, slot: number, subject: I, again: boolean): boolean {
  if (lanes.filling) return false;
  // What `unread` answers, which `one` asks before this probe's own stamp is written.
  const lately = lanes.lately;
  const o = slot * Per.SLOT;
  if (
    lately >= 0 &&
    !(
      (lanes.per[o + Per.LANE_PROBE] as number) > lately ||
      (lanes.per[o + Per.GENERAL_PROBE] as number) > lately
    )
  )
    return false;
  const met = lanes.met;
  const n = lanes.metN;
  for (let i = 0; i < n && !again; i++) {
    const lane = lanes.byId.get(met[i] as number) as Lane<I, O>;
    const v = lane.voice;
    if (
      lane.ran !== lanes.fills ||
      lane.motion !== undefined ||
      v.keeping ||
      typeof v.spec.weight === 'function' ||
      (v.sharing && v.everyone === null)
    )
      return false;
  }
  // A user patch may probe and replace both shared scratch lists while this fold is running.
  const folds = again ? lanes.folds : met.slice(0, n);
  if (!again) {
    lanes.folds = folds;
    lanes.foldsFill = lanes.fills;
  }
  // The subject is at hand: `call` would look it up again by its number.
  if (lanes.subjects[slot] === undefined) {
    lanes.subjects[slot] = subject;
    lanes.holding = true;
  }
  const meeting = lanes.meeting;
  lanes.meeting = true;
  try {
    for (const id of folds) {
      const lane = lanes.byId.get(id) as Lane<I, O>;
      const v = lane.voice;
      const p = lane.positionOf(slot);
      if (!v.sharing) {
        lanes.one(lane, p, slot);
        continue;
      }
      const rec = v.everyone as Subject<unknown>;
      const held = borrow(v, rec, slot);
      if (held !== rec) lane.records[p] = held;
      try {
        lanes.one(lane, p, slot);
      } finally {
        // A patch that kept state gave its borrowed record to the subject.
        try {
          if (v.sharing) shut(v, held, slot, lanes.cap);
        } finally {
          if (held !== rec && lane.records[p] === held && v.sharing) lane.records[p] = rec;
          giveBack(v, rec, held);
        }
      }
    }
  } catch (error) {
    // Positions survived the failed fold and won't be met again. Read them on the general path.
    lanes.per[o + Per.FILLED] = lanes.fills;
    lanes.foldsFill = -1;
    throw error;
  } finally {
    lanes.folding = null;
    lanes.rec = null;
    lanes.meeting = meeting;
  }
  // A patch that just made kept state takes its voice off its lane: check the next subject again.
  for (const id of folds) if (lanes.byId.get(id)?.voice.keeping) lanes.foldsFill = -1;
  return true;
}

/** Places a crowd voice's row on the subject a probe met, as `Lane.add` adds a position. */
function place<I, O>(
  lanes: Lanes<I, O>,
  voice: Voice<I, O>,
  slot: number,
  subject: I,
  from: number,
  head: Subject<unknown> | null,
): boolean {
  const s = seatOf(lanes, voice);
  if (s === null) return false;
  const c = s.crowd;
  const p = s.row;
  const h = p * c.stride;
  const flags = c.hot[h + Hot.FLAGS] as number;
  if ((c.hot[h + Hot.EPOCH] as number) <= from || (flags & Flag.PLACED) !== 0) return false;
  const held = lanes.host.meet(voice, subject, head, slot);
  if (!held.reaches) return false;
  const o = p * Row.STRIDE;
  c.list[p] = slot;
  lanes.placed.add(slot, c.voices[p] as Voice<I, O>);
  c.data[o + Row.DELAY] = held.delay;
  c.data[o + Row.SINCE] = held.shown;
  c.data[o + Row.WEIGHT] = 0;
  c.data[o + Row.PROBED] = 0;
  c.data[o + Row.WEIGHED] = 0;
  c.data[o + Row.MSLOT] = -1;
  c.data[o + Row.SAMPLED] = -1;
  c.data[o + Row.MET] = 0;
  c.records[p] = held;
  c.deltas[p] = null;
  c.restale(p, flags | Flag.PLACED);
  if (c.idle) reach(lanes, slot, 1);
  return true;
}

/** Counts an idle lane more or fewer reaching a subject. */
export function reach<I, O>(lanes: Lanes<I, O>, slot: number, by: number): void {
  const i = slot * Per.SLOT + Per.IDLE;
  lanes.per[i] = (lanes.per[i] as number) + by;
}
