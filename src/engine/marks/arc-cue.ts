import type { ArcHandle, ArcSpec, ArcVoice, VoiceSpec } from '../../types.js';
import { remapLength } from '../../values/motion/easing/remap.js';
import type { Mixer } from '../mix/mixer.js';
import type { Cued } from '../time/anchor.js';
import { spanOf } from '../time/clock.js';
import { heading, ownerReading } from '../time/owner.js';
import {
  checkCue,
  checkPlaced,
  cueParts,
  cueStart,
  firstCueTime,
  ownerOf,
  startsNow,
} from '../voice/cue.js';
import { finiteRate } from '../voice/handle.js';
import { checkReplaces } from '../voice/replaces.js';
import { Arc, replacementPart } from './arcs.js';

/** An arc's parts in the order they play: its enter, its active and its exit. */
const PARTS = ['enter', 'active', 'exit'] as const;
const PLACED = [
  'owner',
  'start',
  'anchor',
  'freeze',
  'fade',
  'faster',
  'slower',
  'overlap',
  'ballast',
  'priority',
  'earliest',
  'rank',
] as const;

/**
 * How long a part lasts: its longest voice's `duration`, or patch duration times passes, Infinity
 * for a patch with no duration, as a voice's own clock plays it.
 */
function lengthOf<I, O, H>(part: readonly ArcVoice<I, O, H>[]): number {
  let most = 0;
  for (const v of part) {
    const loop = v.loop;
    const passes = loop === undefined || loop === false ? 1 : loop === true ? Infinity : loop;
    const pass = v.remap === undefined ? v.patch.duration : remapLength(v.remap, v.patch.duration);
    const rate = v.rate ?? 1;
    finiteRate(rate);
    const span = spanOf(pass, passes);
    const own = v.duration ?? (span === 0 ? 0 : span / Math.abs(rate));
    if (!(own >= 0)) throw new RangeError(`blits: an arc's part lasts 0 ms or more, not ${own}`);
    if (own > most) most = own;
  }
  return most;
}

/** A part's voices; undefined for none, so an empty list is a part the arc lacks. */
const listOf = <T>(part: T | readonly T[] | undefined): readonly T[] | undefined => {
  if (part === undefined) return undefined;
  const list = Array.isArray(part) ? (part as readonly T[]) : [part as T];
  return list.length === 0 ? undefined : list;
};

/** Cues an arc: its owner, with each part's voices on its clock. */
export function checkArcTiming({ hold, blend }: { hold?: number | 'open'; blend?: number }): void {
  if (hold !== undefined && hold !== 'open' && !(hold >= 0))
    throw new RangeError(`blits: an arc holds for 0 ms or more, not ${hold}`);
  if (blend !== undefined && !(blend >= 0 && Number.isFinite(blend)))
    throw new RangeError(`blits: an arc blends over 0 ms or more, not ${blend}`);
}

export function cueArc<I, O>(mix: Mixer<I, O>, spec: ArcSpec<I, O>): ArcHandle<I> {
  if ((spec.rate ?? 1) < 0)
    throw new Error(
      'blits: an arc plays its parts forward from its start, so it is not cued backward',
    );
  if ((spec as { freeze?: unknown }).freeze !== undefined)
    throw new Error(
      'blits: an arc holds each part’s first and last frames itself, so it takes no freeze',
    );
  if ((spec as { remap?: unknown }).remap !== undefined)
    throw new Error(
      'blits: an arc lays its parts out on its own clock, so it takes no remap; remap a part',
    );
  const { enter, active, exit, hold, blend, ...own } = spec;
  const parts = [listOf(enter), listOf(active), listOf(exit)] as (
    | readonly ArcVoice<I, O>[]
    | undefined
  )[];
  const lengths = parts.map((p) => (p === undefined ? 0 : lengthOf(p)));
  for (const p of [0, 2])
    if (!Number.isFinite(lengths[p]))
      throw new Error(
        `blits: an arc's ${PARTS[p]} has to end, so it cannot loop for good or go without a duration`,
      );
  checkArcTiming(spec);
  const held = hold === 'open' ? Number.POSITIVE_INFINITY : (hold ?? lengths[1] ?? 0);
  const fade = blend ?? 0;
  const arc = new Arc(
    lengths[0] as number,
    lengths[2] as number,
    fade,
    parts.map((p) => p !== undefined),
    held,
  );
  const parent = own.owner === undefined ? null : ownerOf(mix, own.owner);
  const now = firstCueTime(
    parent === null ? mix.sampled : ownerReading(parent, mix.sampled),
    parent,
  );
  const start = cueStart(mix, own, parent, now);
  const rate = own.rate ?? 1;
  const elapsed = (own.seek ?? 0) + (now - start) * rate;
  const immediate = Number.isFinite(now) && startsNow(mix, parent, start, now);
  const backward = rate > 0 && parent !== null && heading(parent, mix.sampled, true) < 0;
  const starts = [0, arc.enter, arc.enter + held];
  const children: { spec: Cued<I, O>; part: number }[] = [];
  let half: number | undefined;
  parts.forEach((part, p) => {
    let replacement: ReturnType<typeof replacementPart> = 'skipped';
    if (part?.some((v) => v.replaces !== undefined)) {
      half ??= fade > 0 && !mix.reduced ? fade / 2 : 0;
      replacement = replacementPart(arc, held, p, elapsed, half, backward);
    }
    for (const v of part ?? []) {
      for (const key of PLACED)
        if (v[key] !== undefined)
          throw new Error(
            `blits: the arc places its ${PARTS[p]} voice, so the part takes no ${key}`,
          );
      const { duration: _, ...rest } = v;
      const child: VoiceSpec<I, O> = {
        ...(rest as Omit<VoiceSpec<I, O>, 'patch'> & Pick<VoiceSpec<I, O>, 'patch'>),
        start: starts[p] as number,
        freeze: 'both',
      };
      // The hold, not the patch, says how long the active plays, so it loops unless told otherwise.
      if (p === 1 && hold !== undefined && v.loop === undefined) child.loop = true;
      // Every part is checked before any voice is cued, so a refused one leaves no arc behind.
      if (replacement === 'skipped') delete child.replaces;
      const checked = checkCue(mix, child);
      checkReplaces(checked, immediate && replacement === 'now');
      checkPlaced(mix, checked, []);
      children.push({ spec: checked, part: p });
    }
  });
  return cueParts(mix, own, arc, children) as ArcHandle<I>;
}
