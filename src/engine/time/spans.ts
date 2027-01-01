import type { FitResult, SpanSpec } from '../../types.js';
import { remapLength } from '../../values/motion/easing/remap.js';
import { noteControls, noted } from '../history/history.js';
import { arcEnd, cutMoved } from '../marks/arcs.js';
import { scoreTouched } from '../marks/scored.js';
import type { Mixer } from '../mix/mixer.js';
import { nextFrame } from '../mix/move.js';
import { release } from '../voice/fade.js';
import { begin, reorigin } from '../voice/records/held.js';
import { anchoredEarliest, type Laid, type Voice } from '../voice/voice.js';
import type { Cued } from './anchor.js';
import { passesOf, retime, spanOf } from './clock.js';
import {
  type After,
  type Claim,
  defaultFit,
  type Fit,
  laidOut,
  plannedLength,
  type SpanClaim,
} from './fit.js';
import { endReached } from './map.js';
import { descendants, type Holding, keeps, ownerReading, starts } from './owner.js';
import { resolve } from './resolve.js';
import { clockOf } from './span-clock.js';
import {
  begun,
  cuedInFit,
  endOf,
  goingBack,
  inFitFrame,
  planFit,
  ranBackOver,
  sameLimit,
  spanLimit,
} from './span-plan.js';
import { sameBounds, staggersOf } from './span-staggers.js';
import { entered, type Standing, standing, unlisted } from './stints.js';

interface OwedFit {
  readonly from: number;
  readonly historical: boolean;
  readonly sample: number;
  readonly seq: number;
}

/** What a span keeps beside its owner: its claim, its fit, and how the last fit came out. */
export class Fitting {
  owed: OwedFit | undefined;
  readonly budget: number;
  readonly parentPriority: SpanSpec<unknown>['parentPriority'];
  readonly claim: Omit<SpanClaim, 'left'>;
  readonly fit: Fit;
  readonly spill: 'instant' | 'overrun';
  /** Where its children end or its budget does, whichever is later, ms on its own clock. */
  end: number;
  report: FitResult;
  /** A child or a nested span still waits on an unanswered start. */
  waiting = false;
  /** The latest a child that played has left by, ms on its own clock; -Infinity for none. */
  left = Number.NEGATIVE_INFINITY;

  constructor(spec: SpanSpec<unknown>) {
    const budget = spec.duration ?? Number.POSITIVE_INFINITY;
    if (!(budget >= 0)) throw new Error('blits: a span lasts 0 ms or more');
    const share = spec.share ?? 0.5;
    if (!(share >= 0 && share <= 1)) throw new Error('blits: a span staggers by a share in 0..1');
    this.budget = budget;
    this.parentPriority = spec.parentPriority;
    this.claim = {
      budget,
      priority: spec.priority ?? 'strong',
      order: spec.order ?? 'queue',
      share,
    };
    this.fit = spec.fit ?? defaultFit;
    this.spill = spec.spill ?? 'instant';
    this.end = Number.isFinite(budget) ? budget : 0;
    this.report = Object.freeze({ budget, length: 0, over: 0, skipped: 0, fell: false });
  }
}

/** Refuses a voice a span cannot fit: one it would not own the timing of, or one with no end. */
export function checkChild<I, O>(spec: Cued<I, O>, child: Voice<I, O>): void {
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
export function checkPatchChild<I, O>(spec: Cued<I, O>): void {
  unplaced(spec);
  const length =
    spec.remap === undefined ? spec.patch.duration : remapLength(spec.remap, spec.patch.duration);
  if (!Number.isFinite(spanOf(length, passesOf(spec.loop)))) throw endless();
}

function unplaced<I, O>(spec: Cued<I, O>): void {
  if (spec.start !== undefined || spec.anchor?.start !== undefined || spec.anchor?.in !== undefined)
    throw new Error('blits: a span places the voices it holds, so one takes no start of its own');
  if ((spec.rate ?? 1) < 0)
    throw new Error(
      'blits: a span lays out its children forward, so one is not cued backward; its handle turns it once it plays',
    );
}

const endless = (): Error => new Error('blits: a span cannot fit a voice that never ends');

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
  retirement = false,
  sample = mix.sampled,
  seq = mix.transport.seq,
): void {
  if (span.state === 'done') return;
  inFitFrame(from === sample ? seq : Number.NaN, () =>
    fit(mix, span, from, historical, retirement, sample, seq),
  );
}

/** Finish fits interrupted after their child's retirement before visiting another child. */
export function retryFits<I, O>(mix: Mixer<I, O>): void {
  if (!mix.owesFit) return;
  for (const span of mix.owners ?? []) {
    const owed = span.fitting?.owed;
    if (owed !== undefined)
      refit(mix, span, owed.from, owed.historical, true, owed.sample, owed.seq);
  }
  mix.owesFit = false;
}

function fit<I, O>(
  mix: Mixer<I, O>,
  span: Voice<I, O>,
  from: number,
  historical: boolean,
  retirement: boolean,
  sample: number,
  seq: number,
): void {
  const fitting = span.fitting as Fitting;
  const local = clockOf(span, from, historical);
  if (ranBackOver(mix, span, local)) {
    fitting.owed = undefined;
    return;
  }
  const by = from < sample ? local : Number.NEGATIVE_INFINITY;
  let result: ReturnType<typeof planFit<I, O>>;
  try {
    result = planFit(mix, span, local, by);
  } catch (error) {
    if (retirement) {
      fitting.owed = { from, historical, sample, seq };
      mix.owesFit = true;
    }
    throw error;
  }
  fitting.owed = undefined;
  const { kids, waiting, seen, claim, claims, limits, plan, fell } = result;
  // Only once the fit has answered: after one that throws, the next sync still finds the floor moved.
  for (const [c, floor, at] of seen) {
    c.floorSeen = floor;
    c.floorSeenAt = at;
  }
  const afters: (After | undefined)[] = [];
  const { at } = laidOut(claim, claims, plan, afters);
  const relaid = new Set<Voice<I, O>>();
  let length = 0;
  let unresolved = waiting.length !== 0;
  kids.forEach((c, i) => {
    unresolved ||= c.fitting?.waiting === true;
    const playing = begun(c, by);
    const skipped = plan.skip[i] === true;
    const k = claims[i] as Claim;
    const time = at[i] as number;
    const duration = plannedLength(k, plan, i, time);
    const limit = limits?.[i];
    if (!sameLimit(c.fitLimit, limit)) {
      c.fitLimit = limit;
      noteControls(mix, c);
    }
    length = Math.max(length, time + duration);
    if (playing && goingBack(c)) return;
    const rate = k.pinned ? c.rate : (c.spec.rate ?? 1) * (plan.rate[i] as number);
    const ramp = k.pinned ? c.ramp : null;
    const initial = c.openingElapsed;
    const was = playing ? standing(c) : null;
    c.skipped = skipped;
    let moved = false;
    if (!playing) {
      const after = afters[i];
      if (
        layAfter(
          c,
          after && {
            after: (kids[after.i] as Voice<I, O>).id,
            at: local + after.at,
            jumped: after.jumped,
          },
          local,
        )
      )
        relaid.add(c);
      const start = local + time;
      const elapsed = skipped ? c.span + staggersOf(mix, c).latest : initial;
      const startFloor =
        after !== undefined && !after.jumped && at[after.i] === time
          ? Math.max(c.floorSeenAt, (kids[after.i] as Voice<I, O>).startFloor)
          : c.floorSeenAt;
      if (
        c.startFloor !== startFloor ||
        c.start !== start ||
        c.rate !== rate ||
        c.anchorElapsed !== elapsed ||
        c.ramp !== ramp
      ) {
        c.start = start;
        c.startFloor = startFloor;
        c.anchorNow = start;
        c.clockSince = undefined;
        c.anchorElapsed = elapsed;
        c.rate = rate;
        c.lastWay = Math.sign(rate) || c.lastWay;
        c.ramp = ramp;
        unlisted(c);
        outdate(c);
        moved = true;
      }
    } else {
      if (skipped || c.rate !== rate || c.ramp !== ramp) c.clockSince = local;
      if (skipped) {
        c.rebase(local);
        c.anchorElapsed = c.span + staggersOf(mix, c).latest;
        c.seeks++;
        moved = true;
      }
      if (c.rate !== rate || c.ramp !== ramp) {
        retime(c, local, rate, 0);
        moved = true;
      }
      if (moved) entered(c, was as Standing, local, from, skipped);
    }
    if (moved) replaced(mix, c);
    // One cued in this frame plays in it from where the fit puts it, as a voice cued at its start
    // does: a fit skipping it shows its last frame. Placed later by a later cue's fit, it waits.
    if (!cuedInFit(c)) return;
    const t = ownerReading(span, mix.sampled);
    if (c.state === 'pending' && starts(c, t, mix.sampled)) begin(mix, c, mix.sampled);
    else if (c.state !== 'pending' && !starts(c, t, mix.sampled)) unbegin(mix, c);
  });
  const chained = claim.order !== 'together';
  let before = chained ? lastInOrder(kids, afters) : undefined;
  for (const c of waiting) {
    if (
      layAfter(c, before && { after: before.id, at: Number.NaN, jumped: false }, local) &&
      c.start === Number.POSITIVE_INFINITY
    )
      relaid.add(c);
    if (chained) before = c;
    if (cuedInFit(c) && c.state !== 'pending') unbegin(mix, c);
    if (c.start === Number.POSITIVE_INFINITY && c.startFloor === -Infinity) continue;
    c.startFloor = -Infinity;
    c.start = Number.POSITIVE_INFINITY;
    c.anchorNow = Number.POSITIVE_INFINITY;
    c.anchorElapsed = c.openingElapsed;
    c.skipped = false;
    unlisted(c);
    outdate(c);
    replaced(mix, c);
  }
  for (const c of relaid) noteControls(mix, c);
  for (const c of kids) noteFit(mix, c);
  for (const c of waiting) noteFit(mix, c);
  if (kids.length > 0) mix.lanes?.refill();
  const reach = kids.length > 0 ? local + length : reached(span, local, mix.sampled);
  const over = Number.isFinite(fitting.budget) ? Math.max(0, reach - fitting.budget) : 0;
  const within = over < 1e-6;
  const end = endOf(fitting.budget, reach);
  const was = fitting.report;
  const report = Object.freeze({
    budget: fitting.budget,
    length: reach,
    over: within ? 0 : over,
    skipped: plan.skip.filter((s, i) => s && kids[i]?.holding === null).length,
    fell,
  });
  fitting.report = report;
  if (end !== fitting.end || unresolved !== fitting.waiting) {
    if (end !== fitting.end) {
      fitting.end = end;
      cutMoved(mix, span);
    }
    fitting.waiting = unresolved;
    noted(mix, span);
    if (span.owner?.fitting) refit(mix, span.owner, from, historical, retirement, sample, seq);
  } else if (
    report.length !== was.length ||
    report.over !== was.over ||
    report.skipped !== was.skipped ||
    report.fell !== was.fell
  )
    noted(mix, span);
}

/** The last child laid out in the span's order, not jumped past it. */
function lastInOrder<T>(kids: readonly T[], afters: readonly (After | undefined)[]): T | undefined {
  for (let i = kids.length - 1; i >= 0; i--) if (afters[i]?.jumped !== true) return kids[i];
  return undefined;
}

/**
 * Keeps what a fit laid a child still to start after; whether that changed. Once the one before it has
 * left, a fit no longer counts that one, and its child goes on from where it was let go.
 */
function layAfter<I, O>(c: Voice<I, O>, next: Laid | undefined, local: number): boolean {
  const was = c.laid;
  const laid =
    next ?? (was === null ? null : was.at <= local ? was : { ...was, at: local, jumped: false });
  if (
    laid === was ||
    (laid !== null &&
      was !== null &&
      laid.after === was.after &&
      Object.is(laid.at, was.at) &&
      laid.jumped === was.jumped)
  )
    return false;
  c.laid = laid;
  return true;
}

/**
 * Where the children a span played have ended, or will where one is still fading, with none left to
 * lay out: at the span's start where it played none, and no later than `local` but for such a fade.
 */
function reached<I, O>(span: Voice<I, O>, local: number, now: number): number {
  let last = (span.fitting as Fitting).left;
  for (const c of (span.holding as Holding<Voice<I, O>>).children) {
    if (c.begunSeq === Number.POSITIVE_INFINITY || c.state === 'pending') continue;
    const { out } = c;
    if (out?.rest === true) return local;
    const at = out === null ? Math.min(c.endsAt(now), now) : out.at + out.over;
    last = Math.max(last, clockOf(span, at, true));
  }
  return Math.max(0, last);
}

/** Notes where a child that played leaves its span, at mix time `at`. */
export function leftAt<I, O>(
  span: Voice<I, O>,
  child: Voice<I, O>,
  at: number,
  historical = false,
): void {
  const fitting = span.fitting as Fitting;
  if (child.begunSeq === Number.POSITIVE_INFINITY) return;
  fitting.left = Math.max(fitting.left, clockOf(span, at, historical));
}

/**
 * Makes what a child's records computed at this mix time stale, for a fit that places it afresh. A
 * touch, not a seek: a record keeping state is not sent back, and a booker counts no hit again.
 */
function outdate<I, O>(c: Voice<I, O>): void {
  c.seeks++;
  c.touches++;
}

/** A fit moved a child's clock, and with it the clock of everything the child holds. */
function replaced<I, O>(mix: Mixer<I, O>, c: Voice<I, O>): void {
  mix.frame = nextFrame();
  reorigin(mix, c, mix.sampled);
  noted(mix, c);
  if (c.holding === null) return;
  mix.markIx.clockMoved(mix, c);
  descendants(c, (v) => {
    reorigin(mix, v, mix.sampled);
    scoreTouched(mix, v, true);
  });
}

/**
 * Records what a child's `earliest` answered at a fit that did not move it, so a seek back puts back
 * the answer `refloor` compares the next with.
 */
function noteFit<I, O>(mix: Mixer<I, O>, c: Voice<I, O>): void {
  if (c.boundsHistory !== null) {
    const bounds = staggersOf(mix, c);
    if (!sameBounds(c.fitBounds, bounds)) {
      c.fitBounds = { latest: bounds.latest, soonest: bounds.soonest };
      noteControls(mix, c);
      return;
    }
  }
  const last = anchoredEarliest(c.spec) ? c.log?.at(-1) : undefined;
  if (
    last !== undefined &&
    (!Object.is(last.floorSeen ?? Number.NaN, c.floorSeen) ||
      (last.floorSeenAt ?? -Infinity) !== c.floorSeenAt)
  )
    noteControls(mix, c);
}

/** A child started by its cue this frame, which a later fit placed ahead: it waits again. */
function unbegin<I, O>(mix: Mixer<I, O>, child: Voice<I, O>): void {
  child.state = 'pending';
  child.begunSeq = Number.POSITIVE_INFINITY;
  mix.frame = nextFrame();
  reorigin(mix, child, mix.sampled);
  noted(mix, child);
}

/**
 * Whether a span has a child still to start whose anchored `earliest` answers differently than at its
 * last fit: an anchor that has come to have an answer, or moved. Without `keep`, as `resolve` has it.
 */
function floorMoved<I, O>(mix: Mixer<I, O>, span: Voice<I, O>, keep: boolean): boolean {
  if (span.fitting === null || span.state === 'done') return false;
  return (span.holding?.children ?? []).some((c) => {
    const e = c.spec.earliest;
    if (c.state !== 'pending' || e === undefined || typeof e === 'number') return false;
    const answer = resolve(mix, e, c, Number.NEGATIVE_INFINITY, 'earliest', keep);
    return (
      !Object.is(answer.time ?? Number.NaN, c.floorSeen) ||
      (answer.floor ?? -Infinity) !== c.floorSeenAt
    );
  });
}

/**
 * Whether a cue that places by anchors could have a host's fit asked by a child's bounds moving:
 * the mix holds a span with a fit of the host's, and a child, there or in `cued`, that follows an
 * anchor. A span is fitted again by any it holds, so the two need not be the same.
 */
export function spanAnchorsMayMove<I, O>(mix: Mixer<I, O>, cued: readonly Voice<I, O>[]): boolean {
  const follows = (child: Voice<I, O>): boolean => {
    const end = child.spec.anchor?.out ?? child.spec.anchor?.end;
    return (
      (child.state === 'pending' && anchoredEarliest(child.spec)) ||
      (end !== undefined && typeof end !== 'number')
    );
  };
  const spans = (mix.owners ?? []).filter((s) => s.fitting !== null && s.state !== 'done');
  return (
    spans.some((s) => (s.fitting as Fitting).fit !== defaultFit) &&
    (cued.some(follows) || spans.some((s) => s.holding?.children.some(follows)))
  );
}

/** Whether the next sync would fit a span again for a child's `earliest`. Asking changes nothing. */
export function misfitted<I, O>(mix: Mixer<I, O>): boolean {
  if (mix.endFits !== null) for (const child of mix.endFits) if (endMoved(mix, child)) return true;
  if (mix.staggerFits !== null)
    for (const child of mix.staggerFits) if (staggerMoved(mix, child)) return true;
  return mix.anchored > 0 && (mix.owners ?? []).some((span) => floorMoved(mix, span, false));
}

/** A handle moved an authored exit, so the span's next placement must account for it. */
export function trackEndFit<I, O>(mix: Mixer<I, O>, child: Voice<I, O>): void {
  if (child.owner?.fitting == null) return;
  mix.endFits ??= new Set();
  mix.endFits.add(child);
}

function endMoved<I, O>(mix: Mixer<I, O>, child: Voice<I, O>): boolean {
  return (
    child.state !== 'done' &&
    child.owner?.state !== 'done' &&
    !sameLimit(child.fitLimit, spanLimit(mix, child))
  );
}

export function refitEnds<I, O>(mix: Mixer<I, O>): boolean {
  const pending = mix.endFits;
  if (pending === null) return false;
  let any = false;
  for (const child of pending) {
    if (endMoved(mix, child) && child.owner !== null) {
      refit(mix, child.owner);
      any = true;
    }
    pending.delete(child);
  }
  if (pending.size === 0) mix.endFits = null;
  return any;
}

function staggerMoved<I, O>(mix: Mixer<I, O>, child: Voice<I, O>): boolean {
  return boundsMoved(mix, child) && leadsPending(child);
}

function boundsMoved<I, O>(mix: Mixer<I, O>, child: Voice<I, O>): boolean {
  return (
    child.state !== 'done' &&
    child.owner?.state !== 'done' &&
    !sameBounds(child.fitBounds, staggersOf(mix, child))
  );
}

/**
 * Whether a child's end can move another still to start, in its span or in one above. With none, a fit
 * could only skip or hurry what already plays, because a read met a subject.
 */
function leadsPending<I, O>(child: Voice<I, O>): boolean {
  for (let span = child.owner; span?.fitting; span = span.owner)
    if (span.holding?.children.some((c) => c !== child && c.state === 'pending')) return true;
  return false;
}

/** Apply newly known stagger bounds before any successor starts this frame. */
export function restagger<I, O>(mix: Mixer<I, O>): void {
  const pending = mix.staggerFits;
  if (pending === null) return;
  for (const child of pending) {
    // Let go of, not asked again each frame: a child cued after it has the span fitted anyway.
    if (boundsMoved(mix, child) && !leadsPending(child)) {
      pending.delete(child);
      continue;
    }
    if (boundsMoved(mix, child) && child.owner !== null)
      refit(
        mix,
        child.owner,
        mix.sampled,
        false,
        false,
        mix.sampled,
        mix.projecting ? Number.NaN : mix.transport.seq,
      );
    const latest = child.boundsHistory?.at(-1);
    if (
      child.state === 'done' ||
      child.owner?.state === 'done' ||
      (latest !== undefined && sameBounds(child.fitBounds, latest))
    )
      pending.delete(child);
  }
  if (pending.size === 0) mix.staggerFits = null;
}

/** Fits again each span `floorMoved` finds. Whether it fit any. */
export function refloor<I, O>(mix: Mixer<I, O>): boolean {
  let any = false;
  for (const span of mix.owners ?? [])
    if (floorMoved(mix, span, true)) {
      refit(mix, span);
      any = true;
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
    if (lapses(span, now)) release(mix, span, lapseAt(span, now));
  }
}

/** Whether a span's budget is out by `now` with no child of it still playing. */
export function lapses<I, O>(span: Voice<I, O>, now: number): boolean {
  const f = span.fitting;
  return (
    f !== null &&
    span.state === 'live' &&
    span.out === null &&
    Number.isFinite(f.budget) &&
    ownerReading(span, now) >= f.budget &&
    !keeps(span, now)
  );
}

/** When an expiring span reached its budget, after `lapses` has found it eligible. */
export function lapseAt<I, O>(span: Voice<I, O>, now: number): number {
  return endReached(span, (span.fitting as Fitting).budget, now);
}
