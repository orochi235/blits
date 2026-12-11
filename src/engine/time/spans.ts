import type { FitResult, SpanSpec, VoiceSpec } from '../../types.js';
import { remapLength } from '../../values/motion/easing/remap.js';
import { noted } from '../history/history.js';
import { arcEnd } from '../marks/arcs.js';
import { scoreTouched } from '../marks/scored.js';
import type { Mixer } from '../mix/mixer.js';
import { nextFrame } from '../mix/move.js';
import { release } from '../voice/fade.js';
import { begin, reorigin } from '../voice/records/held.js';
import type { Voice } from '../voice/voice.js';
import { crossingWith, elapsedWith, passesOf, retime, spanOf } from './clock.js';
import {
  type Claim,
  defaultFit,
  type Fit,
  layout,
  plannedLength,
  type SpanClaim,
  settle,
} from './fit.js';
import { leave } from './origin.js';
import { descendants, type Holding, ownerReading, plays, starts } from './owner.js';
import { resolve } from './resolve.js';
import { clockOf, replacing } from './span-clock.js';

/** What a span keeps beside its owner: its claim, its fit, and how the last fit came out. */
export class Fitting {
  readonly budget: number;
  readonly claim: Omit<SpanClaim, 'left'>;
  readonly fit: Fit;
  readonly spill: 'instant' | 'overrun';
  /** Where its children end or its budget does, whichever is later, ms on its own clock. */
  end: number;
  report: FitResult;

  constructor(spec: SpanSpec<unknown>) {
    const budget = spec.duration ?? Number.POSITIVE_INFINITY;
    if (!(budget >= 0)) throw new Error('blits: a span lasts 0 ms or more');
    const share = spec.share ?? 0.5;
    if (!(share >= 0 && share <= 1)) throw new Error('blits: a span staggers by a share in 0..1');
    this.budget = budget;
    this.claim = {
      budget,
      priority: spec.priority ?? 'strong',
      order: spec.order ?? 'queue',
      share,
    };
    this.fit = spec.fit ?? defaultFit;
    this.spill = spec.spill ?? 'instant';
    this.end = Number.isFinite(budget) ? budget : 0;
    this.report = { budget, length: 0, over: 0, skipped: 0, fell: false };
  }
}

/** Refuses a voice a span cannot fit: one it would not own the timing of, or one with no end. */
export function checkChild<I, O>(spec: VoiceSpec<I, O>, child: Voice<I, O>): void {
  unplaced(spec);
  if (child.arc !== null) {
    if (!Number.isFinite(arcEnd(child)))
      throw new Error('blits: a span cannot fit an arc held open, which never ends');
  } else if (child.holding !== null) {
    if (child.fitting === null)
      throw new Error('blits: a span holds voices, spans and arcs, not owners');
  } else if (!Number.isFinite(child.span)) throw endless();
}

/** As `checkChild`, for a patch's voice not yet made, so `blend` can refuse a member before any is cued. */
export function checkPatchChild<I, O>(spec: VoiceSpec<I, O>): void {
  unplaced(spec);
  const length =
    spec.remap === undefined ? spec.patch.duration : remapLength(spec.remap, spec.patch.duration);
  if (!Number.isFinite(spanOf(length, passesOf(spec.loop)))) throw endless();
}

function unplaced<I, O>(spec: VoiceSpec<I, O>): void {
  if (spec.start !== undefined || spec.anchor?.start !== undefined || spec.anchor?.in !== undefined)
    throw new Error('blits: a span places the voices it holds, so one takes no start of its own');
  if ((spec.rate ?? 1) < 0)
    throw new Error(
      'blits: a span lays out its children forward, so one is not cued backward; its handle turns it once it plays',
    );
}

const endless = (): Error => new Error('blits: a span cannot fit a voice that never ends');

/**
 * Whether a span's clock went back over a child at span ms `local`: it holds one kept quiet that
 * ran back to its start, or that starts after `local`, which only a clock gone back leaves quiet.
 * Its layout up to there was made going forward, and stands until the clock passes it again.
 */
function ranBackOver<I, O>(span: Voice<I, O>, local: number): boolean {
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
function begun<I, O>(child: Voice<I, O>, by: number): boolean {
  return (child.state !== 'pending' && !cuedNow(child)) || child.start < by;
}

/**
 * The frame a fit from now is made in, NaN for a fit from earlier: a child its cue started in it
 * has played no time, so a fit for a later cue in the frame places it again as one still to start.
 */
let fitFrame = Number.NaN;

function cuedNow<I, O>(child: Voice<I, O>): boolean {
  return child.cuedSeq === fitFrame && child.begunSeq === fitFrame;
}

/** A child started by its cue this frame, which a later fit placed ahead: it waits again. */
function unbegin<I, O>(mix: Mixer<I, O>, child: Voice<I, O>): void {
  child.state = 'pending';
  child.begunSeq = Number.POSITIVE_INFINITY;
  mix.frame = nextFrame();
  reorigin(mix, child, mix.sampled);
  noted(mix, child);
}

/** Where a child starts, apart from the end a prior fit may have skipped it to. */
function initialElapsed<I, O>(child: Voice<I, O>): number {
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

function goingBack<I, O>(child: Voice<I, O>): boolean {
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
 * Lays out a span's children and fits them into what is left of its budget, from its clock at mix
 * time `from`, default now. Only what is still to come moves: a playing child keeps its place and
 * may change rate, a pending one is placed. A span held by a span is fitted again by its own span
 * after. A span its clock ran back over keeps the layout it made going forward.
 */
export function refit<I, O>(
  mix: Mixer<I, O>,
  span: Voice<I, O>,
  from = mix.sampled,
  historical = false,
): void {
  if (span.state === 'done') return;
  const outer = fitFrame;
  fitFrame = from === mix.sampled ? mix.transport.seq : Number.NaN;
  try {
    fit(mix, span, from, historical);
  } finally {
    fitFrame = outer;
  }
}

function fit<I, O>(mix: Mixer<I, O>, span: Voice<I, O>, from: number, historical: boolean): void {
  const fitting = span.fitting as Fitting;
  const local = clockOf(span, from, historical);
  if (ranBackOver(span, local)) return;
  const by = from < mix.sampled ? local : Number.NEGATIVE_INFINITY;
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
      priority: s.priority ?? 'weak',
    };
  });
  const claim: SpanClaim = { ...fitting.claim, left: fitting.budget - local };
  const { plan: settled, fell, spilled } = settle(claim, claims, fitting.fit, fitting.spill);
  const plan = {
    ...settled,
    skip: claims.map((c, i) => c.canSkip !== false && settled.skip[i] === true),
    rate: kids.map((c, i) => (c.rateWritten ? 1 : (settled.rate[i] as number))),
  };
  const { at } = layout(claim, claims, plan, spilled);
  let length = 0;
  kids.forEach((c, i) => {
    const playing = begun(c, by);
    const skipped = plan.skip[i] === true;
    const k = claims[i] as Claim;
    const time = at[i] as number;
    const duration = plannedLength(k, plan, i);
    length = Math.max(length, time + duration);
    if (playing && goingBack(c)) return;
    const rate = c.rateWritten ? c.rate : (c.spec.rate ?? 1) * (plan.rate[i] as number);
    const ramp = c.rateWritten ? c.ramp : null;
    const wasSkipped = c.skipped;
    const initial = initialElapsed(c);
    c.skipped = skipped;
    let moved = false;
    if (!playing) {
      const start = local + time;
      const elapsed = skipped ? c.span + (c.named?.latest ?? 0) : initial;
      if (c.start !== start || c.rate !== rate || c.anchorElapsed !== elapsed || c.ramp !== ramp) {
        c.start = start;
        c.anchorNow = start;
        c.clockSince = undefined;
        c.anchorElapsed = elapsed;
        c.rate = rate;
        c.lastWay = Math.sign(rate) || c.lastWay;
        c.ramp = ramp;
        c.clocks = null;
        c.earlier = null;
        c.later = null;
        moved = true;
      }
    } else {
      if (skipped || c.rate !== rate || c.ramp !== ramp) {
        replacing(c, wasSkipped);
        c.clockSince = local;
      }
      if (skipped) {
        leave(c, local);
        c.rebase(local);
        c.anchorElapsed = c.span + c.latest;
        c.seeks++;
        moved = true;
      }
      if (c.rate !== rate || c.ramp !== ramp) {
        leave(c, local);
        retime(c, local, rate, 0);
        moved = true;
      }
    }
    if (moved) {
      mix.frame = nextFrame();
      reorigin(mix, c, mix.sampled);
      noted(mix, c);
      if (c.holding !== null) {
        mix.markIx.clockMoved(mix, c);
        descendants(c, (v) => scoreTouched(mix, v, true));
      }
    }
    // One cued in this frame plays in it from where the fit puts it, as a voice cued at its start
    // does: a fit skipping it shows its last frame. Placed later by a later cue's fit, it waits.
    if (c.cuedSeq !== fitFrame) return;
    const t = ownerReading(span, mix.sampled);
    if (c.state === 'pending' && starts(c, t, mix.sampled)) begin(mix, c, mix.sampled);
    else if (c.state !== 'pending' && !starts(c, t, mix.sampled)) unbegin(mix, c);
  });
  for (const c of waiting) {
    if (c.cuedSeq === fitFrame && c.state !== 'pending') unbegin(mix, c);
    if (c.start === Number.POSITIVE_INFINITY) continue;
    c.start = Number.POSITIVE_INFINITY;
    c.anchorNow = Number.POSITIVE_INFINITY;
    c.anchorElapsed = initialElapsed(c);
    c.skipped = false;
    c.clocks = null;
    c.earlier = null;
    c.later = null;
    mix.frame = nextFrame();
    reorigin(mix, c, mix.sampled);
    noted(mix, c);
  }
  if (kids.length > 0) mix.lanes?.refill();
  const reach = local + length;
  const over = Number.isFinite(fitting.budget) ? Math.max(0, reach - fitting.budget) : 0;
  const within = over < 1e-6;
  const end = !Number.isFinite(fitting.budget) ? reach : within ? fitting.budget : reach;
  const was = fitting.report;
  const report = {
    budget: fitting.budget,
    length: reach,
    over: within ? 0 : over,
    skipped: plan.skip.filter((s, i) => s && kids[i]?.holding === null).length,
    fell,
  };
  fitting.report = report;
  if (end !== fitting.end) {
    fitting.end = end;
    noted(mix, span);
    if (span.owner?.fitting) refit(mix, span.owner, from, historical);
  } else if (
    report.length !== was.length ||
    report.over !== was.over ||
    report.skipped !== was.skipped ||
    report.fell !== was.fell
  )
    noted(mix, span);
}

/**
 * A span's children still to fit, in the order it lays them out: those playing first, as cued, then
 * those still to start by rank. Each pending one's floor is where its `earliest` answers, span ms
 * from `local`, and before `local` only in the frame it was cued. One whose anchor has no answer yet waits unplaced, and under `queue` or `stagger`
 * so does every child after it, since each is laid out from the one before.
 */
function lineUp<I, O>(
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

/**
 * Fits again each span with a child still to start whose anchored `earliest` answers differently
 * than at its last fit: an anchor that has come to have an answer, or moved. Whether it fit any.
 */
export function refloor<I, O>(mix: Mixer<I, O>): boolean {
  if (mix.projecting) return false;
  let any = false;
  for (const span of mix.owners ?? []) {
    if (span.fitting === null || span.state === 'done') continue;
    const moved = (span.holding?.children ?? []).some((c) => {
      const e = c.spec.earliest;
      if (c.state !== 'pending' || e === undefined || typeof e === 'number') return false;
      const t = resolve(mix, e, c, Number.NEGATIVE_INFINITY, 'earliest') ?? Number.NaN;
      return !Object.is(t, c.floorSeen);
    });
    if (moved) {
      refit(mix, span);
      any = true;
    }
  }
  return any;
}

/** Whether a span whose last child just left at mix time `at` stays, its budget not yet out. */
export function lingers<I, O>(span: Voice<I, O>, at: number): boolean {
  const f = span.fitting;
  return f !== null && Number.isFinite(f.budget) && ownerReading(span, at) < f.budget;
}

/**
 * Lets the spans out of budget that hold no child still playing leave, at the moment their budget
 * ran out, or, under history, stay quiet with an owner holding them.
 */
export function lapse<I, O>(mix: Mixer<I, O>, now: number): void {
  const owners = mix.owners ?? [];
  // Those held first, cued after what holds them, so a span whose last span lapses goes with it.
  for (let i = owners.length - 1; i >= 0; i--) {
    const span = owners[i] as Voice<I, O>;
    if (span.out?.stays !== true && lapses(span, now))
      release(mix, span, span.timeAt((span.fitting as Fitting).budget));
  }
}

/** Whether a span's budget is out by `now` with no child of it still playing. */
export function lapses<I, O>(span: Voice<I, O>, now: number): boolean {
  const f = span.fitting;
  if (f === null || span.state === 'done' || !Number.isFinite(f.budget)) return false;
  return !plays(span, now) && ownerReading(span, now) >= f.budget;
}
