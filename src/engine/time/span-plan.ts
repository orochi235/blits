import { Ambient } from '../../nest.js';
import { arcEnd } from '../marks/arcs.js';
import type { Mixer } from '../mix/mixer.js';
import type { Voice } from '../voice/voice.js';
import { elapsedWith, rateWith } from './clock.js';
import { type Claim, type FitPlan, layout, type SpanClaim, settle } from './fit.js';
import { untilOut } from './map.js';
import type { Holding } from './owner.js';
import { resolve } from './resolve.js';
import { clockOf } from './span-clock.js';
import { staggersOf } from './span-staggers.js';
import type { Fitting } from './spans.js';

/** Lower ranks fit first, with cue order breaking ties. */
export function rankBy(a: { rank?: number }, b: { rank?: number }): number {
  return (a.rank ?? 0) - (b.rank ?? 0);
}

/**
 * Whether a span's clock went back over a child at span ms `local`: it holds one kept quiet that
 * ran back to its start, or that starts after `local`, which only a clock gone back leaves quiet,
 * or one still in its passes that a seek took back before its start.
 * Its layout up to there was made going forward, and stands until the clock passes it again.
 */
export function ranBackOver<I, O>(mix: Mixer<I, O>, span: Voice<I, O>, local: number): boolean {
  for (const child of (span.holding as Holding<Voice<I, O>>).children)
    if (
      child.out?.stays === true &&
      ((child.out.back === true && !child.backs) || child.start > local) &&
      child.quietAt(mix.sampled)
    )
      return true;
    else if (child.start > local && soughtBefore(mix, span, child)) return true;
  return false;
}

/**
 * Whether a child that has started, and not left its passes, starts after where its span's clock
 * stood at the last frame. One this frame started does too, as one its cue started can, with no
 * clock gone back.
 */
function soughtBefore<I, O>(mix: Mixer<I, O>, span: Voice<I, O>, child: Voice<I, O>): boolean {
  if (child.out !== null || child.state === 'pending' || child.state === 'done') return false;
  if (cuedNow(child) || (mix.moving && child.begunSeq === mix.transport.seq)) return false;
  return child.start > clockOf(span, mix.movedTo);
}

/**
 * Whether a child is done with its passes as its clock stands, fading, frozen or kept quiet past them.
 * A handle's seek or rate can have put its clock back in them since the last frame, though it is not
 * marked as playing again until the next.
 */
function spent<I, O>(mix: Mixer<I, O>, child: Voice<I, O>): boolean {
  if (child.state === 'done') return true;
  if (child.state === 'frozen') return child.stateAt(mix.sampled) === 'frozen';
  return child.out !== null && (child.out.stays !== true || child.quietAt(mix.sampled));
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
const fitFrame = new Ambient(Number.NaN);

/** Runs `fn` with the fit made in `frame`, NaN for one from earlier. */
export function inFitFrame(frame: number, fn: () => void): void {
  fitFrame.within(frame, fn);
}

/** Whether a child was cued in the frame of the fit under way. */
export function cuedInFit<I, O>(child: Voice<I, O>): boolean {
  return child.cuedSeq === fitFrame.now;
}

function cuedNow<I, O>(child: Voice<I, O>): boolean {
  return child.cuedSeq === fitFrame.now && child.begunSeq === fitFrame.now;
}

/**
 * Where a child starts, apart from the end a prior fit may have skipped it to: its end where its
 * handle turned it back while it waited, as `ramp` puts one no fit skipped.
 */
export function initialElapsed<I, O>(child: Voice<I, O>): number {
  if (!child.skipped) return child.anchorElapsed;
  const back = (child.ramp?.from ?? child.rate) < 0 && Number.isFinite(child.span);
  return child.spec.seek ?? (back ? child.span : 0);
}

export function goingBack<I, O>(child: Voice<I, O>): boolean {
  return child.rate < 0 || (child.ramp !== null && child.ramp.to < 0);
}

/** Whether a child runs back, now or as it starts, or will by its ramp. */
function runsBack<I, O>(child: Voice<I, O>, local: number, playing: boolean): boolean {
  return goingBack(child) || rateWith(child, playing ? local : Number.NEGATIVE_INFINITY) < 0;
}

/**
 * How long until a child leaves, span ms: from where its clock is, or from where it starts while it
 * waits. At its own rate, which a fit scales, unless a handle's rate or ramp holds it.
 */
function remaining<I, O>(mix: Mixer<I, O>, child: Voice<I, O>, local: number, by: number): number {
  const playing = begun(child, by);
  const { latest, soonest } = playing ? child : staggersOf(mix, child);
  const length = child.fitting?.end ?? (child.arc !== null ? arcEnd(child) : child.span);
  const top = length + latest;
  if (!child.rateWritten && !goingBack(child)) {
    const left = top - (playing ? elapsedWith(child, local) : initialElapsed(child));
    return left > 0 ? left / (child.spec.rate ?? 1) : 0;
  }
  if (playing) return untilOut(child, top, soonest, local);
  const { rate, ramp, lastWay } = child;
  const clock = { anchorNow: 0, anchorElapsed: initialElapsed(child), rate, ramp, lastWay };
  return untilOut(clock, top, soonest, 0);
}

/** Playback already used, in the same units as the remaining claim. */
function playedBy<I, O>(child: Voice<I, O>, local: number): number {
  const ownRate = child.spec.rate ?? 1;
  if (child.rateWritten || ownRate <= 0) return Math.max(0, local - child.start);
  const opening = child.spec.seek ?? 0;
  return Math.max(0, (elapsedWith(child, local) - opening) / ownRate);
}

/**
 * A span's children still to fit, in the order it lays them out: those playing first, as they started, then
 * those still to start by rank. Each pending one's floor is where its `earliest` answers, span ms
 * from `local`, and before `local` only in the frame it was cued. One whose anchor has no answer yet waits unplaced, and under `queue` or `stagger`
 * so does every child after it, since each is laid out from the one before. `seen` is what each
 * pending one's `earliest` answered, NaN for none.
 */
export function lineUp<I, O>(
  mix: Mixer<I, O>,
  span: Voice<I, O>,
  local: number,
  by: number,
): {
  kids: Voice<I, O>[];
  floors: (number | undefined)[];
  waiting: Voice<I, O>[];
  seen: [Voice<I, O>, number, number][];
} {
  const live = (span.holding?.children ?? []).filter(
    (c) =>
      !spent(mix, c) &&
      (remaining(mix, c, local, by) > 0 || (c.state === 'pending' && !begun(c, by))),
  );
  const ranked = (a: Voice<I, O>, b: Voice<I, O>) => rankBy(a.spec, b.spec);
  // In the order they started, which their ranks or floors can have set apart from their cues'.
  const kids = live.filter((c) => begun(c, by)).sort((a, b) => a.start - b.start || ranked(a, b));
  const floors: (number | undefined)[] = kids.map(() => undefined);
  const waiting: Voice<I, O>[] = [];
  const seen: [Voice<I, O>, number, number][] = [];
  const pending = live.filter((c) => !begun(c, by)).sort(ranked);
  const chained = (span.fitting as Fitting).claim.order !== 'together';
  for (const c of pending) {
    const e = c.spec.earliest;
    const answer =
      e === undefined ? undefined : resolve(mix, e, c, Number.NEGATIVE_INFINITY, 'earliest');
    const t = answer?.time;
    seen.push([c, t ?? Number.NaN, answer?.floor ?? -Infinity]);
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
  return { kids, floors, waiting, seen };
}

/** What a fit decided for a span's children, before it moves any. */
export interface Planned<I, O> {
  kids: Voice<I, O>[];
  waiting: Voice<I, O>[];
  /** What each pending child's `earliest` answered, for a fit that moves them to say they have seen. */
  seen: [Voice<I, O>, number, number][];
  claim: SpanClaim;
  claims: Claim[];
  plan: FitPlan;
  fell: boolean;
}

/** A fit asked before its cue changes anything. */
interface Trial {
  /** The span's id, which a read ahead's copy of it shares. */
  span: number;
  planned: Planned<unknown, unknown>;
}

/** A cue's trial fits, one a span, which the fits the cue then makes take where they ask the same. */
let tried: Trial[] = [];

/** Every fit asked in the rehearsal under way, in order; null outside one. */
const asked = new Ambient<Trial[] | null>(null);

/** Whether a cue is being played out on copies, whose spans are then fitted as the live ones will be. */
export function inRehearsal(): boolean {
  return asked.now !== null;
}

/**
 * Runs `fn`, which plays a cue out on copies of the mixes, and has the fits the cue then makes take
 * the plans it was given there.
 */
export function rehearsing(fn: () => void): void {
  const mine: Trial[] = [];
  asked.within(mine, fn);
  tried = mine;
}

/** Lines up a span's children at span ms `local` and asks its fit for their plan. */
export function planFit<I, O>(
  mix: Mixer<I, O>,
  span: Voice<I, O>,
  local: number,
  by: number,
): Planned<I, O> {
  const fitting = span.fitting as Fitting;
  const { kids, floors, waiting, seen } = lineUp(mix, span, local, by);
  const claims: Claim[] = kids.map((c, i) => {
    const s = c.spec;
    const playing = begun(c, by);
    const canSkip = c.holding === null && !runsBack(c, local, playing);
    return {
      floor: floors[i],
      natural: remaining(mix, c, local, by),
      ...(playing && { played: playedBy(c, local) }),
      state: playing ? 'playing' : 'pending',
      faster: c.rateWritten ? 1 : Math.max(1, s.faster ?? 1),
      slower: c.rateWritten ? 1 : Math.max(1, s.slower ?? 1),
      overlap: s.overlap === true,
      ballast: s.ballast === true && canSkip,
      ...(canSkip ? {} : { canSkip: false as const }),
      ...(c.rateWritten ? { pinned: true as const } : {}),
      priority:
        c.fitting === null
          ? (s.priority ?? 'weak')
          : (c.fitting.parentPriority ?? c.fitting.claim.priority),
    };
  });
  const claim: SpanClaim = { ...fitting.claim, left: fitting.budget - local };
  const at = tried.findIndex(
    ({ span: id, planned: p }) =>
      id === span.id &&
      sameKids(p.kids, kids) &&
      sameClaim(p.claim, claim) &&
      p.claims.length === claims.length &&
      p.claims.every((k, i) => sameClaim(k, claims[i] as Claim)),
  );
  const { plan, fell } =
    at < 0
      ? settle(claim, claims, fitting.fit, fitting.spill)
      : (tried.splice(at, 1)[0] as Trial).planned;
  const planned = { kids, waiting, seen, claim, claims, plan, fell };
  asked.now?.push({ span: span.id, planned: planned as Planned<unknown, unknown> });
  return planned;
}

/** Where a span ends by a layout reaching `reach` on its clock: there, or at its budget if later. */
export function endOf(budget: number, reach: number): number {
  return !Number.isFinite(budget) || reach - budget >= 1e-6 ? reach : budget;
}

/** Where a span would end by `planned`, laid out as `fit` does. */
function endBy<I, O>(span: Voice<I, O>, planned: Planned<I, O>, local: number): number {
  const { claim, claims, plan } = planned;
  return endOf((span.fitting as Fitting).budget, local + layout(claim, claims, plan).length);
}

/**
 * Asks the fit of the span of `cued`, before their cue makes them part of the mix, what the cue's own
 * fit will, so a fit that throws refuses the cue with nothing yet changed. A span whose end that moves
 * is fitted again by its own span, so that one is asked too, and so on up.
 */
export function trialFit<I, O>(
  mix: Mixer<I, O>,
  span: Voice<I, O>,
  cued: readonly Voice<I, O>[],
): void {
  if (span.state === 'done' || span.fitting === null) return;
  const children = (span.holding as Holding<Voice<I, O>>).children;
  const were = cued.map(({ cuedSeq, begunSeq }) => ({ cuedSeq, begunSeq }));
  for (const child of cued) {
    if (!Number.isNaN(mix.sampled)) {
      child.cuedSeq = mix.transport.seq;
      if (child.state !== 'pending') child.begunSeq = mix.transport.seq;
    }
    children.push(child);
  }
  tried = [];
  const trials: Trial[] = [];
  const ends: [Fitting, number][] = [];
  try {
    inFitFrame(mix.transport.seq, () => {
      for (let s: Voice<I, O> | null = span; s?.fitting && s.state !== 'done'; s = s.owner) {
        const local = clockOf(s, mix.sampled);
        if (ranBackOver(mix, s, local)) return;
        const planned = planFit(mix, s, local, Number.NEGATIVE_INFINITY);
        trials.push({ span: s.id, planned: planned as Planned<unknown, unknown> });
        const end = endBy(s, planned, local);
        if (end === s.fitting.end) return;
        ends.push([s.fitting, s.fitting.end]);
        s.fitting.end = end;
      }
    });
    tried = trials;
  } finally {
    for (const [fitting, end] of ends) fitting.end = end;
    for (const [i, child] of cued.entries()) {
      children.splice(children.indexOf(child), 1);
      Object.assign(child, were[i]);
    }
  }
}

/** Asks a span its own cue is making, not yet in the mix and holding nothing, for its first fit. */
export function trialOwn<I, O>(mix: Mixer<I, O>, span: Voice<I, O>): Trial {
  const local = clockOf(span, mix.sampled);
  const planned = planFit(mix, span, local, Number.NEGATIVE_INFINITY);
  return { span: span.id, planned: planned as Planned<unknown, unknown> };
}

/** Has the next fit take `trial` where it asks the same. */
export function takeTrial(trial: Trial): void {
  tried.push(trial);
}

/** Lets go of a trial no fit took. */
export function dropTrial(): void {
  tried = [];
}

function sameKids(a: readonly { id: number }[], b: readonly { id: number }[]): boolean {
  return a.length === b.length && a.every((x, i) => x.id === b[i]?.id);
}

function sameClaim(a: object, b: object): boolean {
  const ka = Object.keys(a);
  if (ka.length !== Object.keys(b).length) return false;
  return ka.every((k) =>
    Object.is((a as Record<string, unknown>)[k], (b as Record<string, unknown>)[k]),
  );
}
