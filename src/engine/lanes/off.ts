import type { Places } from '../history/seek/places.js';
import { Store } from '../history/seek/store.js';
import { type Bound, findIn, foundSlot, inBound } from '../mix/signals/bound.js';
import { absent } from '../subject/numbers.js';
import type { Voice } from '../voice/voice.js';
import type { Lanes } from './lanes.js';

/**
 * Marks afresh where a voice off lanes may reach. While the lanes are not `whole`: `offAll` where it
 * may reach any subject (`offWide` where one naming none is bounded by nothing it tracks), and in
 * `off` by subject number, bit 1 where one naming its subjects may and bit 2 where one of
 * `offBounds` may this frame (`markBounds`, last at frame `boundsAt`, on `boundSlots`). All 0 while
 * `whole`.
 */
export function markOff<I, O>(lanes: Lanes<I, O>): void {
  lanes.off.fill(0);
  lanes.offWide = false;
  lanes.offAll = false;
  lanes.offBounds.length = 0;
  lanes.offNamed.length = 0;
  lanes.offIndex = null;
  lanes.boundSlots.length = 0;
  lanes.boundsAt = Number.NaN;
  if (lanes.whole) return;
  for (const v of lanes.host.voices)
    if (v.state !== 'done' && v.holding === null && v.offLane !== undefined) markReach(lanes, v);
}

/**
 * Marks every subject numbered that a voice off lanes may reach. One naming none reaches them all,
 * unless a bound it tracks the reads of says where it reaches each frame (`markBounds`).
 */
export function markReach<I, O>(lanes: Lanes<I, O>, v: Voice<I, O>): void {
  if (v.named === null) {
    if (v.bound?.reads == null || v.out?.rest === true) {
      lanes.offWide = true;
      lanes.offAll = true;
    } else if (!lanes.offBounds.includes(v)) {
      lanes.offBounds.push(v);
      lanes.boundsAt = Number.NaN;
    }
    return;
  }
  lanes.offNamed.push(v);
  lanes.offIndex = null;
  for (const subject of v.named.list) {
    const slot = lanes.host.slotOf(subject);
    if (slot >= 0 && slot < lanes.cap) lanes.off[slot] = (lanes.off[slot] as number) | 1;
  }
}

/**
 * Marks a newly linked subject from named off-lane voices and any bounds already marked this frame.
 */
export function markSubject<I, O>(lanes: Lanes<I, O>, slot: number, subject: I): void {
  let off = 0;
  if (!lanes.whole && lanes.offNamed.length > 0 && lanes.offIndex === null)
    lanes.offIndex = indexNamed(lanes.offNamed);
  const voices = lanes.whole ? undefined : lanes.offIndex?.get(subject);
  if (voices !== undefined) {
    for (let i = 0; i < voices.length; i++) {
      const v = voices[i] as Voice<I, O>;
      if (v.state !== 'done' && v.holding === null && v.offLane !== undefined) {
        off = 1;
        break;
      }
    }
  }
  lanes.off[slot] = off;
  if (lanes.markingBounds) {
    lanes.boundPending ??= [];
    lanes.boundPending.push(slot);
  } else if (!lanes.whole && !lanes.offAll && lanes.boundsAt === lanes.host.clock.frame)
    markBoundSubject(lanes, slot, subject);
}

function markBoundSubject<I, O>(lanes: Lanes<I, O>, slot: number, subject: I): void {
  for (const voice of lanes.offBounds) {
    const bound = voice.bound as Bound<I, O>;
    if (voice.linked && inBound(bound.mix, bound, subject)) {
      lanes.off[slot] = (lanes.off[slot] as number) | 2;
      lanes.boundSlots.push(slot);
      return;
    }
  }
}

/** Each subject the voices name, to the voices naming it. */
function indexNamed<I, O>(voices: readonly Voice<I, O>[]): Store<I, Voice<I, O>[]> {
  const index = new Store<I, Voice<I, O>[]>();
  for (const v of voices) {
    const list = v.named?.list;
    if (list === undefined) continue;
    for (const subject of list) {
      const naming = index.get(subject);
      if (naming === undefined) index.set(subject, [v]);
      else if (naming.at(-1) !== v) naming.push(v);
    }
  }
  return index;
}

/**
 * Marks, for this frame, the subjects a bounded voice off lanes naming none may change on the
 * general path: those within its bound, and those a read gave a weight other than 0, which a read
 * outside sets back to 0. A read outside does nothing else, so every other subject reads from the
 * lanes alone. Each mark is bit 2 of `Lanes.off`, cleared at the next frame's marking.
 */
export function markBounds<I, O>(lanes: Lanes<I, O>): boolean {
  if (lanes.markingBounds) return false;
  const at = lanes.host.clock.frame;
  lanes.boundsAt = Number.NaN;
  lanes.markingBounds = true;
  try {
    rebuildBounds(lanes);
    if (!lanes.offAll && lanes.boundPending !== null)
      for (const slot of lanes.boundPending) {
        if ((lanes.off[slot] as number) & 2) continue;
        const subject = lanes.numbers.subject(slot);
        if (subject !== absent) markBoundSubject(lanes, slot, subject);
      }
    lanes.boundsAt = at;
    return true;
  } finally {
    lanes.markingBounds = false;
    lanes.boundPending = null;
  }
}

function rebuildBounds<I, O>(lanes: Lanes<I, O>): void {
  const off = lanes.off;
  const marked = lanes.boundSlots;
  for (let k = 0; k < marked.length; k++) {
    const slot = marked[k] as number;
    off[slot] = (off[slot] as number) & 1;
  }
  marked.length = 0;
  lanes.offAll = lanes.offWide;
  if (lanes.offAll) return;
  for (const v of lanes.offBounds) {
    if (!v.linked) continue;
    const b = v.bound as Bound<I, O>;
    const reads = b.reads;
    if (reads === null || v.out?.rest === true) {
      lanes.offAll = true;
      return;
    }
    const places = b.mix.places as Places<I>;
    const count = findIn(b);
    const off = lanes.off;
    const cap = lanes.cap;
    const found = b.found;
    for (let k = 0; k < count; k++) {
      const slot = foundSlot(b, places, found[k] as number);
      if (slot < 0 || slot >= cap || (off[slot] as number) & 2) continue;
      off[slot] = (off[slot] as number) | 2;
      marked.push(slot);
    }
    for (const slot of reads) {
      if (!trackedRead(lanes, v, slot)) {
        reads.delete(slot);
        continue;
      }
      if (slot >= cap || (off[slot] as number) & 2) continue;
      off[slot] = (off[slot] as number) | 2;
      marked.push(slot);
    }
  }
}

/** Whether the subject currently at this number can need its previous contribution. */
export function trackedRead<I, O>(lanes: Lanes<I, O>, voice: Voice<I, O>, slot: number): boolean {
  const subject = lanes.numbers.subject(slot);
  if (subject === absent) return false;
  const held = voice.subjects.get(subject);
  return held !== undefined && !(Object.is(held.weight, 0) && unbanded(held.bands));
}

function unbanded(bands: Uint8Array | null): boolean {
  if (bands === null) return true;
  for (let i = 0; i < bands.length; i++) if (bands[i] !== 2) return false;
  return true;
}
