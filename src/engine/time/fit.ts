/**
 * How hard a claim on time holds when it meets another. The weaker gives way.
 *
 * @category score
 */
export type Strength = 'weak' | 'strong' | 'required';

/**
 * How a span lays its children out. Each after the one before has ended, partway through it, or all
 * at once.
 *
 * @category score
 */
export type Order = 'queue' | 'stagger' | 'together';

/**
 * One child of a span as a fit sees it. What is left of it, and the ways it may give way.
 *
 * @category score
 */
export interface Claim {
  /** Span ms left of it at its own rate. */
  natural: number;
  /** Span ms already played, in the same rate units as `natural`. */
  played?: number;
  /** A playing child has started, and stays at the front. */
  state: 'pending' | 'playing';
  /** How many times faster it may play; 1 for no faster. */
  faster: number;
  /** How many times slower it may play; 1 for no slower. */
  slower: number;
  /**
   * Whether it may run alongside the one before it. It may where the span's order would not have
   * it.
   */
  overlap: boolean;
  /** Whether it may jump to its end instead of playing. */
  ballast: boolean;
  /** Whether a jump can play this child’s last frame. */
  canSkip?: false;
  /** Its rate was written on its handle, so it plays at its own rate whatever the plan gives it. */
  pinned?: true;
  priority: Strength;
  /**
   * Span ms from now before which it may not start. From its {@link SpanHints.earliest | `earliest`}; absent for none. Below 0
   * where it has passed, which places the child there.
   */
  floor?: number;
  /** An authored exit on the span clock. Times are from now, except a length from the child's start. */
  limit?:
    | { kind: 'end'; at: number }
    | { kind: 'out'; at: number; over: number }
    | { kind: 'length'; over: number };
}

/**
 * The span as a fit sees it.
 *
 * @category score
 */
export interface SpanClaim {
  /** Span ms left of its budget; Infinity for a span with none. */
  left: number;
  /** Its whole budget. */
  budget: number;
  priority: Strength;
  order: Order;
  /** How far through the one before a staggered child starts, 0..1. */
  share: number;
}

/**
 * What a fit decides for each child. A rate over its own, and whether it is skipped, per child in
 * the order given. `share` is how far through the one before a child that may overlap starts, and
 * `allow` the span ms the span may run past its budget.
 *
 * @category score
 */
export interface FitPlan {
  rate: number[];
  skip: boolean[];
  share: number;
  allow: number;
  /**
   * How each skipped child jumps, per child in the order given. `floor` jumps it as early as its own
   * floor allows and `now` jumps it at once, neither waiting for the child before it nor holding back
   * the one after. Absent, a skipped child keeps its place in the span's order.
   */
  jump?: readonly ('floor' | 'now' | undefined)[];
}

/**
 * A strategy for fitting a span's children into its budget. It goes from the plan so far to a new
 * one.
 *
 * @category score
 */
export type Fit = (span: SpanClaim, kids: readonly Claim[], plan: FitPlan) => FitPlan;

/** How far through the one before a child starts under each order, before any fit. */
export function shareOf(order: Order, stagger: number): number {
  return order === 'queue' ? 1 : order === 'together' ? 0 : stagger;
}

/**
 * The plan before any fit. Every child at its own rate, played, in the span's order.
 *
 * @category score
 */
export function plain(span: SpanClaim, kids: readonly Claim[]): FitPlan {
  return {
    rate: kids.map(() => 1),
    skip: kids.map(() => false),
    share: shareOf(span.order, span.share),
    allow: 0,
  };
}

/**
 * Where `layout` puts a span's children.
 *
 * @category score
 */
export interface Layout {
  /** Where each child starts, span ms from now, in the order given. */
  at: number[];
  /** How long they take together, span ms from now. */
  length: number;
}

/** Remaining time at the rate it will play at, ending where an authored exit caps it. */
export function plannedLength(kid: Claim, plan: FitPlan, i: number, start: number): number {
  if ((kid.canSkip !== false && plan.skip[i]) || kid.natural === 0) return 0;
  const length =
    kid.natural === Infinity ? Infinity : kid.natural / (kid.pinned ? 1 : (plan.rate[i] as number));
  return kid.limit === undefined ? length : Math.min(length, lengthLimit(kid.limit, start));
}

function lengthLimit(limit: NonNullable<Claim['limit']>, start: number): number {
  if (limit.kind === 'length') return limit.over;
  const left = Math.max(0, limit.at - start);
  return limit.kind === 'out' ? left + limit.over : left;
}

/**
 * Where a plan puts each child, and how long they take together. Times are span ms from now. A
 * playing child is where it is, at 0; each pending one starts its share through the one before it,
 * or at its floor where that is later. A floor already past places a child before now, so it starts
 * partway through; one without a floor starts no sooner than now. A skipped child the plan has
 * {@link FitPlan.jump | `jump`} is placed by its floor alone, and the next is laid out as if it were not there.
 *
 * @category score
 */
export function layout(span: SpanClaim, kids: readonly Claim[], plan: FitPlan): Layout {
  return laidOut(span, kids, plan);
}

/** What `laidOut` laid a child after: which child, and when that one lets it go, span ms from now. */
export interface After {
  readonly i: number;
  readonly at: number;
  readonly jumped: boolean;
}

/** As `layout`, putting into `afters` what each child was laid after, undefined for none. */
export function laidOut(
  span: SpanClaim,
  kids: readonly Claim[],
  plan: FitPlan,
  afters?: (After | undefined)[],
): Layout {
  const base = shareOf(span.order, span.share);
  const at: number[] = [];
  let length = 0;
  let prevAt = 0;
  let prevLen = 0;
  let prevRate = 1;
  let prevNatural = 0;
  let prevPlayed = 0;
  let prevLimited = false;
  let placed = false;
  let prev = -1;
  kids.forEach((k, i) => {
    const share = k.overlap ? Math.min(plan.share, base) : base;
    const after =
      prevAt +
      (share === 1
        ? prevLen
        : shareDelay(share, prevNatural, prevPlayed, prevRate, prevLimited ? prevLen : Infinity));
    const jump = k.canSkip !== false && plan.skip[i] ? plan.jump?.[i] : undefined;
    const t =
      k.state === 'playing' || jump === 'now'
        ? 0
        : jump === 'floor'
          ? (k.floor ?? 0)
          : Math.max(
              placed && span.order !== 'together' ? after : Number.NEGATIVE_INFINITY,
              k.floor ?? 0,
            );
    const len = plannedLength(k, plan, i, t);
    at.push(t);
    afters?.push(
      placed && span.order !== 'together'
        ? { i: prev, at: after, jumped: jump !== undefined }
        : undefined,
    );
    length = Math.max(length, t + len);
    if (jump === undefined) {
      prev = i;
      prevAt = t;
      prevLen = len;
      prevLimited = k.limit !== undefined;
      prevNatural = k.canSkip !== false && plan.skip[i] ? 0 : k.natural;
      prevPlayed = k.played ?? 0;
      prevRate = k.pinned ? 1 : (plan.rate[i] as number);
      placed = true;
    }
  });
  return { at, length };
}

/** Delay from now until a playing predecessor reaches the requested share. */
function shareDelay(
  share: number,
  left: number,
  played: number,
  rate = 1,
  limit = Infinity,
): number {
  if (share === 0 || left === 0) return 0;
  if (limit < Infinity) {
    if (share === 1) return limit;
    const scaledPlayed = played === 0 ? 0 : played / rate;
    const capped = Math.max(0, share * limit - (1 - share) * scaledPlayed);
    return Math.min(capped, shareDelay(share, left, played, rate));
  }
  if (left === Infinity) return Infinity;
  const distance = share === 1 ? left : Math.max(0, share * left - (1 - share) * played);
  return distance === 0 ? 0 : distance / rate;
}

const fits = (span: SpanClaim, kids: readonly Claim[], plan: FitPlan): boolean =>
  kids.length === 0 || layout(span, kids, plan).length <= span.left + plan.allow + 1e-9;

/** Search a monotone boundary, returning the requested side when both sides exist. */
function least(lo: number, hi: number, ok: (x: number) => boolean, below = false): number {
  if (ok(lo)) return lo;
  if (!ok(hi)) return hi;
  const cap = hi;
  // Start near the natural rate so precision follows the boundary, even with huge finite hints.
  hi = Math.min(cap, Math.max(lo, 1) * 2);
  while (!ok(hi)) {
    lo = hi;
    hi = Math.min(cap, hi * 2);
  }
  for (let i = 0; i < 60; i++) {
    const mid = hi === Infinity ? Number.MAX_VALUE : lo + (hi - lo) / 2;
    if (mid === lo || mid === hi) break;
    if (ok(mid)) hi = mid;
    else lo = mid;
  }
  return below ? lo : hi;
}

/** The largest speed hint among children that can use it. */
function maxHint(kids: readonly Claim[], hint: 'faster' | 'slower'): number {
  let top = 1;
  for (const k of kids) {
    if (hint === 'faster' || k.natural > 0) top = Math.max(top, k[hint]);
  }
  return top;
}

/** Whether any child ending at the limit takes longer at every finite rate. */
function growsAtLimit(
  span: SpanClaim,
  kids: readonly Claim[],
  plan: FitPlan,
  shortest: Layout,
): boolean {
  const base = shareOf(span.order, span.share);
  let prevEnd = 0;
  let prevRate = 1;
  let prevNatural = 0;
  let prevPlayed = 0;
  let prevLimited = false;
  let prevAt = Number.NEGATIVE_INFINITY;
  let growsAt = false;
  let growsEnd = false;
  let growing: Claim | undefined;
  for (const [i, k] of kids.entries()) {
    const t = shortest.at[i] as number;
    const skip = k.canSkip !== false && plan.skip[i];
    const jump = skip ? plan.jump?.[i] : undefined;
    const share = k.overlap ? Math.min(plan.share, base) : base;
    const waits: boolean =
      k.state === 'pending' &&
      jump === undefined &&
      span.order !== 'together' &&
      ((share === 1 ? growsEnd : growsAt) ||
        (growing !== undefined && shareDelay(share, growing.natural, growing.played ?? 0) > 0)) &&
      prevAt +
        (share === 1
          ? prevEnd
          : shareDelay(
              share,
              prevNatural,
              prevPlayed,
              prevRate,
              prevLimited ? prevEnd : Infinity,
            )) >=
        (k.floor ?? 0);
    const len = plannedLength(k, plan, i, t);
    const takesTime =
      !skip &&
      !k.pinned &&
      plan.rate[i] === Infinity &&
      k.natural > 0 &&
      Number.isFinite(k.natural) &&
      (k.limit === undefined || lengthLimit(k.limit, t) > 0);
    const endsAtLimit =
      k.limit !== undefined &&
      k.limit.kind !== 'length' &&
      t < k.limit.at &&
      len === lengthLimit(k.limit, t);
    const endsLater: boolean = takesTime || (waits && !endsAtLimit);
    if (t + len === shortest.length && endsLater) return true;
    if (jump === undefined) {
      prevAt = t;
      prevEnd = len;
      prevLimited = k.limit !== undefined;
      growsEnd = endsLater;
      prevNatural = skip ? 0 : k.natural;
      growsAt = waits;
      growing = takesTime ? k : undefined;
      prevPlayed = k.played ?? 0;
      prevRate = k.pinned ? 1 : (plan.rate[i] as number);
    }
  }
  return false;
}

/**
 * Moves every child's rate by one factor toward the budget, before the span's fit: faster where
 * they run past it, each no faster than its `faster` allows, and slower where they leave room in
 * it, each no slower than its `slower` allows, so they fill it.
 */
export function rescale(span: SpanClaim, kids: readonly Claim[], plan: FitPlan): FitPlan {
  if (!fits(span, kids, plan)) {
    let top = maxHint(kids, 'faster');
    const at = (f: number): FitPlan => ({
      ...plan,
      rate: kids.map((k, i) => Math.max(plan.rate[i] as number, Math.min(f, k.faster))),
    });
    // An unbounded hint that no finite factor makes fit goes only as fast as still shortens the
    // layout, to within 1 ms: past that it gains nothing, and rate Infinity plays a child in no time.
    // A budget the shortest layout just meets fits at a finite one only where the layout gets there.
    if (top === Number.POSITIVE_INFINITY) {
      const limit = at(top);
      const shortest = layout(span, kids, limit);
      const budget = span.left + plan.allow;
      if (finiteFit(limit, shortest)) top = Number.MAX_VALUE;
      else {
        top = least(1, top, (f) => layout(span, kids, at(f)).length <= shortest.length + 1);
        // Leave enough room for condensation when it can fit at a finite rate.
        if (kids.some((k) => k.overlap)) {
          const condensed = { ...limit, share: 0 };
          if (finiteFit(condensed, layout(span, kids, condensed))) {
            top = least(top, Number.MAX_VALUE, (f) => fits(span, kids, { ...at(f), share: 0 }));
          }
        }
        return at(top);
      }

      function finiteFit(candidate: FitPlan, laid: Layout): boolean {
        return (
          laid.length < budget ||
          (laid.length === budget && !growsAtLimit(span, kids, candidate, laid))
        );
      }
    }
    return at(least(1, top, (f) => fits(span, kids, at(f))));
  }
  if (!Number.isFinite(span.left)) return plan;
  // A child with no time left fills none however slow it plays, and slowing it without end is rate 0.
  const top = maxHint(kids, 'slower');
  if (top === 1) return plan;
  const at = (f: number): FitPlan => ({
    ...plan,
    rate: kids.map((k, i) => (plan.rate[i] as number) / Math.min(f, k.natural > 0 ? k.slower : 1)),
  });
  // The largest factor that still fits: `least` over the factors that do not.
  return at(least(1, top, (x) => !fits(span, kids, at(x)), true));
}

/**
 * Starts children that may overlap sooner, until they fit. Each moves closer after the one before,
 * toward all at once.
 *
 * @category score
 */
export function condense(): Fit {
  return (span, kids, plan) => {
    if (fits(span, kids, plan) || !kids.some((k) => k.overlap)) return plan;
    const at = (s: number): FitPlan => ({ ...plan, share: s });
    // `least` finds the smallest x that fits; the share wanted is the largest, so search how far
    // under the plan's it is.
    const x = least(0, plan.share, (d) => fits(span, kids, at(plan.share - d)));
    return at(plan.share - x);
  };
}

/**
 * Jumps children that may be skipped to their end, latest first, until they fit.
 *
 * @category score
 */
export function shed(): Fit {
  return (span, kids, plan) => {
    const { at, length } = layout(span, kids, plan);
    if (length <= span.left + plan.allow + 1e-9) return plan;
    const candidates: number[] = [];
    kids.forEach((k, i) => {
      if (k.ballast && k.canSkip !== false && !plan.skip[i]) candidates.push(i);
    });
    candidates.sort((a, b) => (at[b] as number) - (at[a] as number) || b - a);
    if (candidates.length === 0) return plan;
    const skipping = (count: number): FitPlan => {
      const skip = plan.skip.slice();
      for (let i = 0; i < count; i++) skip[candidates[i] as number] = true;
      return { ...plan, skip };
    };
    // A jump can remove a link from the chain and bring a different floor into play.
    if (candidates.some((i) => plan.jump?.[i] !== undefined)) {
      const skip = plan.skip.slice();
      const next = { ...plan, skip };
      for (const i of candidates) {
        skip[i] = true;
        if (fits(span, kids, next)) break;
      }
      return next;
    }
    let lo = 0;
    let hi = candidates.length;
    while (hi - lo > 1) {
      const mid = lo + Math.floor((hi - lo) / 2);
      if (fits(span, kids, skipping(mid))) hi = mid;
      else lo = mid;
    }
    return skipping(hi);
  };
}

/**
 * Jumps each remaining child to its end as early as its floor allows.
 *
 * @category score
 */
export function conclude(): Fit {
  return (_span, kids, plan) => ({
    ...plan,
    skip: kids.map((k) => k.canSkip !== false),
    jump: kids.map((k) => (k.canSkip === false ? undefined : 'floor')),
  });
}

/**
 * What `overrun` and `lax` take.
 *
 * @category score
 */
export interface OverrunOptions {
  /** The most the span may run, as a multiple of its budget. Default: no limit. */
  cap?: number;
}

/**
 * Lets the span run past its budget. Up to {@link OverrunOptions.cap | `cap`} times it, or without limit.
 *
 * @category score
 */
export function overrun(opts: OverrunOptions = {}): Fit {
  return (span, _kids, plan) => {
    const cap = opts.cap;
    const allow =
      cap === undefined || cap === Number.POSITIVE_INFINITY
        ? Number.POSITIVE_INFINITY
        : cap <= 1 || !Number.isFinite(span.budget)
          ? 0
          : (cap - 1) * span.budget;
    return { ...plan, allow: Math.max(plan.allow, allow) };
  };
}

/**
 * Tries each fit in turn, handing the plan on, and stops once the children fit.
 *
 * @category score
 */
export function pipe(...fits_: readonly Fit[]): Fit {
  return (span, kids, plan) => {
    let p = plan;
    for (const f of fits_) {
      if (fits(span, kids, p)) break;
      p = f(span, kids, p);
    }
    return p;
  };
}

/**
 * Every way of giving way, overrunning only once the rest are spent. It applies after the span's
 * retiming.
 *
 * @category score
 */
export function lax(opts: OverrunOptions = {}): Fit {
  return pipe(condense(), shed(), overrun(opts));
}

/** The fit a span takes without one of its own. */
export const defaultFit: Fit = pipe(condense(), shed());

const rank = { weak: 0, strong: 1, required: 2 } as const;

/**
 * A span's fit settled: the plan, and what it had to do past the strategy, which starts from the
 * children retimed toward the budget. Where the children still
 * do not fit, a span weaker than `strong` lets them run long; otherwise `spill` either skips
 * every child weaker than the span (`instant`), now where its floor lies past what is left of the
 * budget, or lets them run long (`overrun`). The plan is the one that plays, and the one judged.
 */
export function settle(
  span: SpanClaim,
  kids: readonly Claim[],
  fit: Fit,
  spill: 'instant' | 'overrun',
): { plan: FitPlan; fell: boolean } {
  const asked = fit(span, kids, rescale(span, kids, plain(span, kids)));
  const plan: FitPlan = {
    ...asked,
    rate: kids.map((k, i) => (k.pinned ? 1 : (asked.rate[i] as number))),
    skip: kids.map((k, i) => k.canSkip !== false && asked.skip[i] === true),
  };
  if (fits(span, kids, plan) || rank[span.priority] === 0 || spill === 'overrun')
    return { plan, fell: !fits(span, kids, plan) && rank[span.priority] > 0 };
  const spills = (k: Claim) => k.canSkip !== false && rank[k.priority] < rank[span.priority];
  return {
    plan: {
      ...plan,
      skip: kids.map((k, i) => plan.skip[i] === true || spills(k)),
      jump: kids.map((k, i) =>
        spills(k)
          ? (plan.skip[i] && plan.jump?.[i] === 'now') || (k.floor ?? 0) > span.left
            ? 'now'
            : 'floor'
          : plan.jump?.[i],
      ),
    },
    fell: true,
  };
}
