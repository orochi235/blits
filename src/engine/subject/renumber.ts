import { Per } from '../lanes/lane.js';
import type { Lanes } from '../lanes/lanes.js';
import type { Mixer } from '../mix/mixer.js';
import { moveRead } from '../mix/signals/blend.js';
import { goneIndex } from '../voice/gone/gone.js';
import { resight } from '../voice/records/everyone.js';
import { reunreach } from '../voice/records/unreached.js';
import type { Voice } from '../voice/voice.js';
import type { Subject } from './subject.js';

/**
 * Gives a subject the free number `to` in place of its own, carrying everything kept under the old
 * one, so `pull` can keep a list's numbers in its order: a list kept dense by swap-remove moves its
 * last subject into the place a dropped one left, whose number the drop just freed. Says whether it
 * did; it does not where some store it would have to carry is in use: while a fill runs, under
 * history, in a read ahead, or with roles, a bound, anything owed, or a change a pull may put back
 * on the lanes.
 */
export function renumber<I, O>(
  mix: Mixer<I, O>,
  subject: I,
  head: Subject<unknown>,
  to: number,
): boolean {
  const lanes = mix.lanes as Lanes<I, O>;
  const from = head.slot;
  if (
    from < 0 ||
    lanes.filling ||
    lanes.host.keeps ||
    mix.projecting ||
    lanes.roles.length > 0 ||
    lanes.owed.any() ||
    // Which names the subjects it may yet put back by number.
    lanes.early.count > 0 ||
    lanes.lanes.some((lane) => lane.voice.bound !== null) ||
    lanes.offBounds.length > 0 ||
    !lanes.numbers.move(from, to)
  )
    return false;
  // Queued blocks name the old slots, which this move can make available to another row.
  if (lanes.queued > 0) lanes.pulls.flush(lanes);
  for (const lane of lanes.lanes) lane.renumber(from, to);
  const placed = lanes.placed;
  for (const v of placed.voices(from)) {
    placed.remove(from, v);
    const s = lanes.seatFor(v);
    if (s === undefined || s.crowd.list[s.row] !== from) continue;
    s.crowd.list[s.row] = to;
    placed.add(to, v);
  }
  const per = lanes.per;
  per.copyWithin(to * Per.SLOT, from * Per.SLOT, (from + 1) * Per.SLOT);
  per[from * Per.SLOT + Per.FILLED] = lanes.fills;
  lanes.unlinked[to] = lanes.unlinked[from] as number;
  lanes.off[to] = lanes.off[from] as number;
  lanes.subjects[to] = lanes.subjects[from];
  lanes.subjects[from] = undefined;
  for (const ch of lanes.laned)
    ch.values.copyWithin(to * ch.axes, from * ch.axes, (from + 1) * ch.axes);
  mix.places?.forgot(from);
  mix.places?.number(subject, to);
  const cap = lanes.cap;
  for (const voice of mix.general) {
    reunreach(voice, from, to);
    resight(voice, from, to, cap);
    if (voice.blend !== null) moveRead(voice.blend.of, mix.frame, from, to);
  }
  for (const voice of goneIndex(mix).general) reunreach(voice, from, to);
  for (let held: Subject<unknown> | null = head; held !== null; held = held.next) {
    const blend = (held.voice as Voice<I, O> | null)?.blend;
    if (blend != null) moveRead(blend.of, mix.frame, from, to);
  }
  head.slot = to;
  return true;
}
