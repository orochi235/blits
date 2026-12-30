import type { Hit, Keyframe, Order, Placement, Strength, WaveShape } from '@msb235/blits';
import type { Ease } from './easing';
import type { ChannelName, Mixed, Pose, Rules, SwingName } from './kit';

/** Source of a function: `(s) => …` for a subject, a signal such as `slew(level('x'), …)`. */
export interface Expr {
  code: string;
}

/** A level's value from score ms `at` on, as a recorded slider set it. */
export interface Move {
  at: number;
  value: number;
}

export interface Level {
  name: string;
  value: number;
  min: number;
  max: number;
  /** Slider moves recorded against the score, in time order; before the first, `value` holds. */
  moves?: Move[];
}

export type StageSpec =
  | { kind: 'dots'; cols: number; rows: number }
  | { kind: 'letters'; text: string };

/** One stop of a keys patch, its ease as data. */
type AuthoredPose = Omit<Pose, 'offset'> & { offset: readonly [number, number] };
export type Stop = Omit<Keyframe<AuthoredPose>, 'ease' | 'handles'> & {
  ease?: Ease;
  handles?: Keyframe<Mixed>['handles'];
};

export type MotionOption = number | number[] | [number[], number[]] | Expr;

export type PatchSource =
  | {
      kind: 'keys';
      period: number;
      stops: Stop[];
      ease?: Ease;
      /** A curve for one channel, where it differs from `ease`. */
      easeBy?: Partial<Record<ChannelName, Ease>>;
      /** Milliseconds a channel waits before it starts moving. */
      delayBy?: Partial<Record<ChannelName, number>>;
    }
  | { kind: 'fn'; period: number; writes: ChannelName[]; at: string; state?: string; step?: string }
  | {
      kind: 'wave';
      period: number;
      shape: WaveShape;
      cycles: number;
      phase: number;
      depth: Partial<Record<SwingName, number>>;
    }
  | {
      kind: 'spring' | 'glide';
      channel: ChannelName;
      opts: Record<string, MotionOption>;
      /** Spring and glide move by their own laws, with no curve. */
      ease?: never;
    }
  | {
      kind: 'tween';
      channel: ChannelName;
      opts: Record<string, MotionOption>;
      ease?: Ease;
    };

export interface Voice {
  id: string;
  name: string;
  hue: number;
  patch: PatchSource;
  start: number;
  rate: number;
  /** Where in itself it starts, voice ms. Unset: 0, or its end at a rate below 0. */
  seek?: number;
  /** Its own interval for `step`, ms, in place of the mix's; 0 steps by the frame's gap. */
  stepMs?: number;
  /** How a stateful subject met late starts stepping. Unset: `exact`. */
  catchUp?: 'exact' | 'fresh';
  loop: boolean | number;
  stagger?: Expr;
  target?: Expr;
  freeze?: 'before' | 'after' | 'both';
  weight: number | Expr;
  fade: { in?: number; out?: number; ease?: Ease };
  role?: string;
  from?: 'current';
  anchor?: Placement;
  /** The group's id it plays under. */
  owner?: string;
  /** Read only when its group is a span. */
  hints?: Hints;
  tags?: string[];
  score?: string;
  hits?: Hit<string>[];
  /** Named marks at voice ms into a pass, which anchors name beside the five. */
  marks?: Record<string, number>;
}

/** A mark the host puts on a score with `mix.announce`, at a host time from the opening frame. */
export interface Announced {
  name: string;
  at: number;
  score?: string;
  tags?: string[];
}

/** blits' `SpanHints`. */
export interface Hints {
  faster?: number;
  slower?: number;
  overlap?: boolean;
  ballast?: boolean;
  priority?: Strength;
}

export type FitStep =
  | { kind: 'condense' }
  | { kind: 'shed' }
  | { kind: 'conclude' }
  | { kind: 'overrun'; cap?: number }
  /** `(span, kids, plan) => plan`, with `plain` and `layout` in scope. */
  | { kind: 'code'; code: string };

export interface SpanSettings {
  duration?: number;
  priority?: Strength;
  order?: Order;
  share?: number;
  spill?: 'instant' | 'overrun';
  /** Unset: blits' default fit. */
  fit?: FitStep[];
}

/** An owner (`mix.owns`) or a span (`mix.span`), holding the voices and groups that name it. */
interface GroupBase {
  id: string;
  name: string;
  hue: number;
  /** The parent group's id. */
  owner?: string;
  start: number;
  /** Below 0 its clock runs back, and its members' with it; a span takes none. */
  rate: number;
  /** Where its clock starts, ms. Unset: 0, at any rate. */
  seek?: number;
  weight: number | Expr;
  fade: { in?: number; out?: number; ease?: Ease };
  freeze?: 'before' | 'after' | 'both';
  anchor?: Placement;
  /** Read only when the parent is a span. */
  hints?: Hints;
  tags?: string[];
  score?: string;
  /** Events at ms on its own clock, booked once while it plays. */
  hits?: Hit<string>[];
  /** Named marks at ms on its own clock. */
  marks?: Record<string, number>;
}

export type Group = GroupBase &
  ({ kind: 'owner'; span?: never } | { kind: 'span'; span?: SpanSettings });

export const FIT_PRESETS = {
  default: [{ kind: 'condense' }, { kind: 'shed' }],
  lax: [{ kind: 'condense' }, { kind: 'shed' }, { kind: 'overrun' }],
} as const satisfies Record<string, FitStep[]>;

/** Smallest fixed mix step accepted by the playground, in ms. */
export const MIN_STEP_MS = 0.1;

/** blits' `MixOptions` a composition may set; each unset one keeps the default `compile` gives. */
export interface MixSettings {
  /** A fixed interval for every `step`, ms, or `'off'` to step by the frame's gap. Defaults to 1000/60 ms. */
  stepMs?: number | 'off';
  maxDt?: number;
  reduce?: boolean;
  lanes?: boolean;
}

/** How the player's `mix.book` reads the score; unset, `AHEAD` in `events.ts`. */
export interface BookSettings {
  /** How far ahead of the host clock it books, ms, from 0 to `MAX_AHEAD`. */
  ahead?: number;
  /**
   * A clock of its own to book on in place of the host's, running `rate` times as fast, above 0 and
   * up to `MAX_CLOCK_RATE`, as an audio clock drifts from the display's.
   */
  clock?: { rate: number };
}

export interface Composition {
  version: 1;
  title: string;
  stage: StageSpec;
  length: number;
  levels: Level[];
  voices: Voice[];
  groups?: Group[];
  /** Each role `mix.blend` cues, with the signal its voices' weights split. */
  blends?: Record<string, Expr>;
  announced?: Announced[];
  mix?: MixSettings;
  book?: BookSettings;
  /** Each channel's fold rule, where it differs from `DEFAULT_RULES`. */
  rules?: Partial<Rules>;
  /**
   * `(s, t) => [x, y]`: where subject `s` stands at score ms `t`, in dots (column, then row), in
   * place of its grid place. `around` reads it, and the stage draws `offset` from it.
   */
  place?: Expr;
}

/** A patch that moves one channel toward a target rather than playing a fixed pass. */
export type Motion = Extract<PatchSource, { kind: 'spring' | 'glide' | 'tween' }>;

export const isMotion = (p: PatchSource): p is Motion =>
  p.kind === 'spring' || p.kind === 'glide' || p.kind === 'tween';

/** Every expression a patch holds, by the field its errors name. */
export function patchExprs(p: PatchSource): [field: string, code: string][] {
  if (p.kind === 'fn')
    return (['at', 'state', 'step'] as const).flatMap((k) => {
      const code = p[k];
      return code === undefined ? [] : [[k, code]];
    });
  if (!isMotion(p)) return [];
  return Object.entries(p.opts).flatMap(([k, v]) => (isExpr(v) ? [[`opts.${k}`, v.code]] : []));
}

/** Whether a patch steps a state of its own, so its voice's `stepMs` and `catchUp` apply. */
export const isStepped = (p: PatchSource): boolean => p.kind === 'fn' && p.step !== undefined;

/** How long one pass of a patch runs, for the kinds that have a fixed pass. */
export const periodOf = (p: PatchSource): number | undefined =>
  p.kind === 'keys' || p.kind === 'fn' || p.kind === 'wave' ? p.period : undefined;

/** Why this patch cannot finish inside a span. */
export function spanPatchFault(p: PatchSource): string | null {
  if (isMotion(p)) return 'a span cannot fit a motion voice, which never ends';
  if (p.period <= 0) return 'a span cannot fit a patch without a finite pass';
  return null;
}

/** How long one pass of `x` runs, where it has a fixed one: a group's clock has none. */
export function passOf(x: Voice | Group): number | undefined {
  const period = 'patch' in x ? periodOf(x.patch) : undefined;
  return period === 0 ? undefined : period;
}

/** Whether ms `at` falls in a pass `pass` long, as blits checks a hit or a mark; 0 or on without one. */
export const inPass = (at: unknown, pass: number | undefined): at is number =>
  typeof at === 'number' && Number.isFinite(at) && at >= 0 && (pass === undefined || at < pass);

export const isExpr = (v: unknown): v is Expr =>
  typeof v === 'object' && v !== null && typeof (v as Expr).code === 'string';

/** The signal role `role` is blended by, if it is blended; never one `Object` lends every object. */
export const blendBy = (c: Composition, role: string | undefined): Expr | undefined =>
  role !== undefined && c.blends !== undefined && Object.hasOwn(c.blends, role)
    ? c.blends[role]
    : undefined;

/** What an edit came to: the composition it makes, or the one it was given and why it was refused. */
export type Attempt = { comp: Composition; refused: null } | { comp: Composition; refused: string };

/** The most a composition may hold; `load` refuses more, and no editor offers more. */
export const MAX_COLS = 64;
export const MAX_ROWS = 64;
export const MAX_TEXT = 200;
export const MAX_LENGTH = 120_000;
export const MAX_VOICES = 64;
export const MAX_LEVELS = 16;
export const MAX_GROUPS = 16;
export const MAX_ANNOUNCED = 32;
export const MAX_HITS = 32;
export const MAX_MARKS = 8;
export const MAX_TAGS = 8;
export const MAX_AHEAD = 5000;
/** The fastest a booker's own clock runs against the host's. */
export const MAX_CLOCK_RATE = 4;
/** The longest `place` code, characters. */
export const MAX_PLACE = 2000;
/** The most moves one level records. */
export const MAX_MOVES = 256;
