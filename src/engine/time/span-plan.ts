import { arcEnd } from '../marks/arcs.js';
import type { Mixer } from '../mix/mixer.js';
import type { Voice } from '../voice/voice.js';
import { crossingWith, elapsedWith } from './clock.js';
import { type Claim, type FitPlan, layout, type SpanClaim, settle } from './fit.js';
import type { Holding } from './owner.js';
import { resolve } from './resolve.js';
import { clockOf } from './span-clock.js';
import type { Fitting } from './spans.js';

/**
 * Whether a span's clock went back over a child at span ms `local`: it holds one kept quiet that
 * ran back to its start, or that starts after `local`, which only a clock gone back leaves quiet.
 * Its layout up to there was made going forward, and stands until the clock passes it again.
 */
export function ranBackOver<I, O>(span: Voice<I, O>, local: number): boolean {
  for (const child of (span.holding as Holding<Voice<I, O>>).children)
    if (
      child.out?.stays === true &&
      ((child.out.back === true && !child.backs) || child.start > local)
    )
      return true;
  return false;
}

/**
 * Whether a child has started, or would have by span ms `by` had a frame come between: a fit from a
 * moment between frames keeps a child whose start that moment had passed where it is.
 */
export function begun<I, O>(child: Voice<I, O>, by: number): boolean {
  return (child.state !== 'pending' && !cuedNow(child)) || child.start < by;
}

/**
 * The frame a fit from now is made in, NaN for a fit from earlier: a child its cue started in it
 * has played no time, so a fit for a later cue in the frame places it again as one still to start.
 */
let fitFrame = Number.NaN;

/** Runs `fn` with the fit made in `frame`, NaN for one from earlier. */
export function inFitFrame(frame: number, fn: () => void): void {
  const outer = fitFrame;
  fitFrame = frame;
  try {
    fn();
  } finally {
    fitFrame = outer;
  }
}

/** Whether a child was cued in the frame of the fit under way. */
export function cuedInFit<I, O>(child: Voice<I, O>): boolean {
  return child.cuedSeq === fitFrame;
}

function cuedNow<I, O>(child: Voice<I, O>): boolean {
  return child.cuedSeq === fitFrame && child.begunSeq === fitFrame;
}

/** Where a child starts, apart from the end a prior fit may have skipped it to. */
export function initialElapsed<I, O>(child: Voice<I, O>): number {
  return child.skipped ? (child.spec.seek ?? 0) : child.anchorElapsed;
}

/** What a child's own clock reads at its span's `local`, or where it starts while waiting. */
function elapsedIn<I, O>(child: Voice<I, O>, local: number, by: number): number {
  return begun(child, by) ? elapsedWith(child, local) : initialElapsed(child);
}

/** How much of a child is left, voice ms at its own clock: what its span still has to fit. */
function leftOf<I, O>(child: Voice<I, O>, local: number, by: number): number {
  const elapsed = elapsedIn(child, local, by);
  if (begun(child, by) && goingBack(child)) return Math.max(0, elapsed - child.soonest);
  return Math.max(0, forwardEnd(child, begun(child, by)) - elapsed);
}

function forwardEnd<I, O>(child: Voice<I, O>, playing: boolean): number {
  const length = child.fitting?.end ?? (child.arc !== null ? arcEnd(child) : child.span);
  // A fit placing a replayed voice afresh has only its named delays established at the cue.
  const stagger = playing ? child.latest : (child.named?.latest ?? 0);
  return length + stagger;
}

export function goingBack<I, O>(child: Voice<I, O>): boolean {
  return child.rate < 0 || (child.ramp !== null && child.ramp.to < 0);
}

/** A handle's rate or ramp holds fixed in later fits. */
function remaining<I, O>(child: Voice<I, O>, local: number, by: number): number {
  const left = leftOf(child, local, by);
  if (left === 0) return 0;
  if (!child.rateWritten && !goingBack(child)) return left / (child.spec.rate ?? 1);
  const playing = begun(child, by);
  const now = playing ? local : 0;
  const clock = playing
    ? child
    : { anchorNow: 0, anchorElapsed: initialElapsed(child), rate: child.rate, ramp: child.ramp };
  const forward = crossingWith(clock, forwardEnd(child, playing), 1);
  const back = crossingWith(clock, child.soonest, -1);
  return Math.min(forward >= now ? forward - now : Infinity, back >= now ? back - now : Infinity);
}

/**
 * A span's children still to fit, in the order it lays them out: those playing first, as cued, then
 * those still to start by rank. Each pending one's floor is where its `earliest` answers, span ms
 * from `local`, and before `local` only in the frame it was cued. One whose anchor has no answer yet waits unplaced, and under `queue` or `stagger`
 * so does every child after it, since each is laid out from the one before.
 */
export function lineUp<I, O>(
  mix: Mixer<I, O>,
  span: Voice<I, O>,
  local: number,
  by: number,
): { kids: Voice<I, O>[]; floors: (number | undefined)[]; waiting: Voice<I, O>[] } {
  // A child fading, or kept quiet past its passes, has nothing left to fit.
  const live = (span.holding?.children ?? []).filter(
    (c) =>
      c.state !== 'done' &&
      c.state !== 'frozen' &&
      c.out === null &&
      (leftOf(c, local, by) > 0 || (c.state === 'pending' && !begun(c, by))),
  );
  const kids = live.filter((c) => begun(c, by));
  const floors: (number | undefined)[] = kids.map(() => undefined);
  const waiting: Voice<I, O>[] = [];
  const pending = live
    .filter((c) => !begun(c, by))
    .sort((a, b) => (a.spec.rank ?? 0) - (b.spec.rank ?? 0));
  const chained = (span.fitting as Fitting).claim.order !== 'together';
  for (const c of pending) {
    const e = c.spec.earliest;
    const t =
      e === undefined ? undefined : resolve(mix, e, c, Number.NEGATIVE_INFINITY, 'earliest');
    c.floorSeen = t ?? Number.NaN;
    if ((e !== undefined && t == null) || (chained && waiting.length > 0)) {
      waiting.push(c);
      continue;
    }
    kids.push(c);
    // An anchor that answered before the span began has no time on its clock: no bound.
    const floor = t == null || t === Number.NEGATIVE_INFINITY ? undefined : t - local;
    // A past floor places a child only as it is cued: one waiting since waits on those before it.
    floors.push(
      floor === undefined || c.cuedSeq === mix.transport.seq ? floor : Math.max(0, floor),
    );
  }
  return { kids, floors, waiting };
}

/** What a fit decided for a span's children, before it moves any. */
export interface Planned<I, O> {
  kids: Voice<I, O>[];
  waiting: Voice<I, O>[];
  claim: SpanClaim;
  claims: Claim[];
  plan: FitPlan;
  fell: boolean;
  spilled?: boolean[];
}

/** A fit asked before its cue changes anything. */
interface Trial {
  span: object;
  planned: Planned<unknown, unknown>;
}

/** A cue's trial fits, one a span, which the fits the cue then makes take where they ask the same. */
let tried: Trial[] = [];

/** Lines up a span's children at span ms `local` and asks its fit for their plan. */
export function planFit<I, O>(
  mix: Mixer<I, O>,
  span: Voice<I, O>,
  local: number,
  by: number,
): Planned<I, O> {
  const fitting = span.fitting as Fitting;
  const { kids, floors, waiting } = lineUp(mix, span, local, by);
  const claims: Claim[] = kids.map((c, i) => {
    const s = c.spec;
    const playing = begun(c, by);
    const canSkip = c.holding === null && !(playing && goingBack(c));
    return {
      floor: floors[i],
      natural: remaining(c, local, by),
      state: playing ? 'playing' : 'pending',
      faster: c.rateWritten ? 1 : Math.max(1, s.faster ?? 1),
      slower: c.rateWritten ? 1 : Math.max(1, s.slower ?? 1),
      overlap: s.overlap === true,
      ballast: s.ballast === true && canSkip,
      ...(canSkip ? {} : { canSkip: false as const }),
      priority: c.fitting?.parentPriority ?? s.priority ?? 'weak',
    };
  });
  const claim: SpanClaim = { ...fitting.claim, left: fitting.budget - local };
  const at = tried.findIndex((t) => t.span === span);
  const trial = at < 0 ? undefined : (tried.splice(at, 1)[0] as Trial);
  if (
    trial !== undefined &&
    sameKids(trial.planned.kids, kids) &&
    sameClaim(trial.planned.claim, claim) &&
    trial.planned.claims.length === claims.length &&
    trial.planned.claims.every((k, i) => sameClaim(k, claims[i] as Claim))
  )
    return { ...(trial.planned as Planned<I, O>), waiting };
  const settled = settle(claim, claims, fitting.fit, fitting.spill);
  return { kids, waiting, claim, claims, ...settled };
}

/** Where a span ends by a layout reaching `reach` on its clock: there, or at its budget if later. */
export function endOf(budget: number, reach: number): number {
  return !Number.isFinite(budget) || reach - budget >= 1e-6 ? reach : budget;
}

/** Where a span would end by `planned`, laid out as `fit` does. */
function endBy<I, O>(span: Voice<I, O>, planned: Planned<I, O>, local: number): number {
  const { kids, claim, claims, plan: settled, spilled } = planned;
  const plan = {
    ...settled,
    skip: claims.map((c, i) => c.canSkip !== false && settled.skip[i] === true),
    rate: kids.map((c, i) => (c.rateWritten ? 1 : (settled.rate[i] as number))),
  };
  return endOf(
    (span.fitting as Fitting).budget,
    local + layout(claim, claims, plan, spilled).length,
  );
}

/**
 * Asks the fit of `child`'s span, before the cue makes it part of the mix, what the cue's own fit
 * will, so a fit that throws refuses the cue with nothing yet changed. A span whose end that moves
 * is fitted again by its own span, so that one is asked too, and so on up.
 */
export function trialFit<I, O>(mix: Mixer<I, O>, span: Voice<I, O>, child: Voice<I, O>): void {
  if (span.state === 'done' || span.fitting === null) return;
  const children = (span.holding as Holding<Voice<I, O>>).children;
  const cuedSeq = child.cuedSeq;
  const begunSeq = child.begunSeq;
  if (!Number.isNaN(mix.sampled)) {
    child.cuedSeq = mix.transport.seq;
    if (child.state !== 'pending') child.begunSeq = mix.transport.seq;
  }
  children.push(child);
  tried = [];
  const trials: Trial[] = [];
  const ends: [Fitting, number][] = [];
  const floors: [Voice<I, O>, number][] = [];
  try {
    inFitFrame(mix.transport.seq, () => {
      for (let s: Voice<I, O> | null = span; s?.fitting && s.state !== 'done'; s = s.owner) {
        const local = clockOf(s, mix.sampled);
        if (ranBackOver(s, local)) return;
        for (const c of (s.holding as Holding<Voice<I, O>>).children) floors.push([c, c.floorSeen]);
        const planned = planFit(mix, s, local, Number.NEGATIVE_INFINITY);
        trials.push({ span: s, planned: planned as Planned<unknown, unknown> });
        const end = endBy(s, planned, local);
        if (end === s.fitting.end) return;
        ends.push([s.fitting, s.fitting.end]);
        s.fitting.end = end;
      }
    });
    tried = trials;
  } finally {
    for (const [fitting, end] of ends) fitting.end = end;
    // Where an anchor moved, only a fit that moves its children may say they have seen it.
    for (const [c, floor] of floors) c.floorSeen = floor;
    children.splice(children.indexOf(child), 1);
    child.cuedSeq = cuedSeq;
    child.begunSeq = begunSeq;
  }
}

/** Asks a span its own cue is making, not yet in the mix and holding nothing, for its first fit. */
export function trialOwn<I, O>(mix: Mixer<I, O>, span: Voice<I, O>): Trial {
  const local = clockOf(span, mix.sampled);
  const planned = planFit(mix, span, local, Number.NEGATIVE_INFINITY);
  return { span, planned: planned as Planned<unknown, unknown> };
}

/** Has the next fit take `trial` where it asks the same. */
export function takeTrial(trial: Trial): void {
  tried.push(trial);
}

/** Lets go of a trial no fit took. */
export function dropTrial(): void {
  tried = [];
}

function sameKids(a: readonly object[], b: readonly object[]): boolean {
  return a.length === b.length && a.every((x, i) => x === b[i]);
}

function sameClaim(a: object, b: object): boolean {
  const ka = Object.keys(a);
  if (ka.length !== Object.keys(b).length) return false;
  return ka.every((k) =>
    Object.is((a as Record<string, unknown>)[k], (b as Record<string, unknown>)[k]),
  );
}
