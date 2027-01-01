import type { Clock } from '../time/clock.js';
import { type Stint, standing, writtenBy } from '../time/stints.js';
import type { Voice } from '../voice/voice.js';

/** Clocks before a seek cuts their stints, shared by the records of each voice. */
export interface StepClock {
  readonly current: Clock;
  readonly stint: number;
  readonly stints: readonly Stint[] | null;
  readonly start: number;
  readonly startFloor: number;
  readonly stopsAt: number;
  readonly owner: StepClock | null;
}

export function stepClockOf<I, O>(
  voice: Voice<I, O>,
  saved = new Map<Voice<I, O>, StepClock>(),
): StepClock {
  const cached = saved.get(voice);
  if (cached !== undefined) return cached;
  const clock = {
    current: standing(voice),
    stint: voice.stint,
    stints: voice.stints?.slice() ?? null,
    start: voice.start,
    startFloor: voice.startFloor,
    stopsAt: voice.stopsAt,
    owner: voice.owner === null ? null : stepClockOf(voice.owner, saved),
  };
  saved.set(voice, clock);
  return clock;
}

function sameClock(a: Clock, b: Clock): boolean {
  if (
    !Object.is(a.anchorNow, b.anchorNow) ||
    !Object.is(a.anchorElapsed, b.anchorElapsed) ||
    !Object.is(a.rate, b.rate) ||
    !Object.is(a.lastWay, b.lastWay) ||
    !Object.is(a.clockSince, b.clockSince)
  )
    return false;
  const x = a.ramp;
  const y = b.ramp;
  if (x === y) return true;
  if (x === null || y === null) return false;
  return (
    Object.is(x.from, y.from) &&
    Object.is(x.to, y.to) &&
    Object.is(x.over, y.over) &&
    Object.is(x.rest, y.rest) &&
    Object.is(x.restAnchor, y.restAnchor) &&
    (x.opening === y.opening ||
      (x.opening !== undefined && y.opening !== undefined && sameClock(x.opening, y.opening)))
  );
}

/** Compares the clocks that can affect the reused ticks. Replay can renumber an identical stint. */
export function sameStepClock<I, O>(
  saved: StepClock | undefined,
  voice: Voice<I, O>,
  from: number,
  through: number,
): boolean {
  if (saved === undefined) return false;
  const owner = voice.owner;
  if (
    owner === null
      ? saved.owner !== null
      : !sameStepClock(saved.owner ?? undefined, owner, from, through)
  )
    return false;
  if (
    !Object.is(saved.start, voice.start) ||
    !Object.is(saved.startFloor, voice.startFloor) ||
    !Object.is(saved.stopsAt, voice.stopsAt)
  )
    return false;

  const old = saved.stints;
  const live = voice.stints;
  let i = old === null ? -1 : writtenBy(old, through) - 1;
  let j = live === null ? -1 : writtenBy(live, through) - 1;
  if ((old !== null && i < 0) || (live !== null && j < 0)) return false;
  for (;;) {
    const a = old?.[i];
    const b = live?.[j];
    const fromA = a?.from ?? -Infinity;
    const fromB = b?.from ?? -Infinity;
    if (fromA !== fromB) return false;
    if (
      !sameClock(
        a === undefined || a.n === saved.stint ? saved.current : a,
        b === undefined || b.n === voice.stint ? voice : b,
      )
    )
      return false;

    if (owner === null && fromA <= from) return true;
    if ((a?.since ?? -Infinity) !== (b?.since ?? -Infinity)) return false;
    if (i <= 0 || j <= 0) return i <= 0 && j <= 0 && fromA === -Infinity;
    i--;
    j--;
  }
}
