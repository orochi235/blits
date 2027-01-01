import {
  type VoiceSpec as BlitsVoiceSpec,
  glide,
  type Keyframe,
  type Kit,
  keys,
  type OwnerSpec,
  oklab,
  type Patch,
  patch,
  spring,
  tween,
  wave,
} from '@msb235/blits';
import { placesStart } from './anchor';
import { isPackedRgb } from './color';
import {
  type Expr,
  isExpr,
  type Motion,
  type PatchSource,
  type Stop,
  type Voice,
} from './composition';
import {
  type Compiled,
  compileExpr,
  compileNumberSignal,
  type Faults,
  markInput,
  type Scope,
} from './expr';
import { FRAME } from './frame';
import { type ChannelName, COLOR_WRITTEN, KIT, type Mixed, type Pose } from './kit';
import type { Subject } from './stage';

export interface FieldError {
  voice: string | null;
  field: string;
  error: string;
  line: number | null;
}

export type Spec = BlitsVoiceSpec<Subject, Mixed>;

/** One voice's spec, or the errors that kept it from being built. */
export function specOf(
  v: Voice,
  scope: Scope,
  faults: Faults[],
  kit: Kit<Mixed>,
  /** Takes the name of each field whose expression compiled. */
  compiled?: Set<string>,
): { spec: Spec } | { errors: FieldError[] } {
  const errors: FieldError[] = [];
  /** What `r` compiled to, its faults kept for the voice, or its error reported on `field`. */
  const take = <F>(field: string, r: Compiled<F>): F | undefined => {
    if ('error' in r) {
      errors.push({ voice: v.id, field, error: r.error, line: r.line });
      return undefined;
    }
    faults.push(r.faults);
    compiled?.add(field);
    return r.fn;
  };
  const fn = <F extends (...a: never[]) => unknown>(
    field: string,
    expr: Expr,
    fallback: ReturnType<F>,
    takes?: (out: unknown) => string | null,
  ): F | undefined => {
    const r = compileExpr<F>(expr, scope, fallback);
    const made = take(field, r);
    if (made === undefined || 'error' in r || !takes) return made;
    const inner = r.fn as unknown as (...a: unknown[]) => unknown;
    const checked = (...a: unknown[]) => {
      const out = inner(...a);
      const wrong = takes(out);
      if (wrong === null) return out;
      r.faults.count++;
      r.faults.first ??= `${field} ${wrong}`;
      return fallback;
    };
    return markInput(checked as unknown as F, [inner]);
  };
  const wrote: Faults = { count: 0, first: null };
  faults.push(wrote);
  const made = patchOf(
    v.patch,
    kit,
    fn,
    (field, error) => errors.push({ voice: v.id, field, error, line: null }),
    (wrong) => {
      wrote.count++;
      wrote.first ??= wrong;
    },
  );
  const stagger = v.stagger
    ? fn<(s: Subject) => number>('stagger', v.stagger, 0, (out) =>
        finite(out) ? null : 'takes a number',
      )
    : undefined;
  const target = v.target
    ? fn<(s: Subject) => boolean>('target', v.target, false, (out) =>
        typeof out === 'boolean' ? null : 'takes true or false',
      )
    : undefined;
  const weight = isExpr(v.weight)
    ? take('weight', compileNumberSignal(v.weight, scope, 'weight'))
    : v.weight;
  if (errors.length > 0 || made === undefined || weight === undefined) return { errors };
  const spec: Spec = {
    patch: made as Patch<Subject, Mixed, unknown>,
    start: v.start,
    rate: v.rate,
    loop: v.loop,
    weight,
    fade: v.fade,
    name: v.name,
  };
  if (stagger) spec.stagger = stagger;
  if (target) spec.target = target;
  if (v.freeze) spec.freeze = v.freeze;
  if (v.role !== undefined) spec.role = v.role;
  if (v.from) spec.from = v.from;
  if (v.seek !== undefined) spec.seek = v.seek;
  if (v.stepMs !== undefined) spec.stepMs = v.stepMs;
  if (v.catchUp !== undefined) spec.catchUp = v.catchUp;
  markInto(spec, v);
  if (v.anchor) {
    spec.anchor = v.anchor;
    if (placesStart(v.anchor)) delete spec.start;
  }
  return { spec };
}

type Marks = Pick<Voice, 'tags' | 'score' | 'hits' | 'marks'>;

/** Copies a voice's or group's `tags`, `score`, `hits`, and `marks` onto its spec, leaving out empty ones. */
export function markInto(
  spec: Pick<OwnerSpec<Subject>, 'tags' | 'score' | 'hits' | 'marks'>,
  x: Marks,
) {
  if (x.tags?.length) spec.tags = x.tags;
  if (x.score !== undefined) spec.score = x.score;
  if (x.hits?.length) spec.hits = x.hits;
  if (x.marks && Object.keys(x.marks).length > 0) spec.marks = x.marks;
}

type Fn = <F extends (...a: never[]) => unknown>(
  field: string,
  expr: Expr,
  fallback: ReturnType<F>,
  takes?: (out: unknown) => string | null,
) => F | undefined;
type Fail = (field: string, error: string) => void;
type Fault = (wrong: string) => void;

const PER_SUBJECT = new Set(['to', 'from', 'velocity']);
export const OPTIONS: Record<Motion['kind'], readonly string[]> = {
  spring: ['to', 'from', 'velocity', 'stiffness', 'damping', 'mass', 'settle'],
  glide: ['from', 'velocity', 'ms', 'settle', 'bounds', 'stiffness'],
  tween: ['from', 'to', 'ms'],
} as const;
const REQUIRED = { spring: ['to'], glide: ['from'], tween: ['from', 'to', 'ms'] } as const;

const finite = (x: unknown): x is number => typeof x === 'number' && Number.isFinite(x);

/** Why blits would refuse `out` for this motion option, or null when it takes it. */
export function refusalOf(
  channel: ChannelName,
  key: string,
  kit: Kit<Mixed> = KIT,
): (out: unknown) => string | null {
  if (key === 'ms') return (out) => (finite(out) && out > 0 ? null : 'takes a positive number');
  // A channel's shape is the same under every rule, but `last` has no rest to read it from.
  const rest = kit[channel].rest ?? KIT[channel].rest;
  if (channel !== 'color' && !Array.isArray(rest))
    return (out) => (finite(out) ? null : 'takes a number');
  const n = channel === 'color' ? COLOR_WRITTEN : (rest as unknown[]).length;
  return (out) =>
    // `Array.from` reads a hole as undefined, where `every` would skip it.
    Array.isArray(out) && out.length === n && Array.from(out).every(finite)
      ? null
      : `takes ${n} numbers`;
}

/** Why blits would refuse `out` as a glide's `bounds`: a min and a max the channel takes. */
function boundsRefusalOf(channel: ChannelName, kit: Kit<Mixed>): (out: unknown) => string | null {
  const one = refusalOf(channel, 'to', kit);
  return (out) => {
    if (!Array.isArray(out) || out.length !== 2 || one(out[0]) !== null || one(out[1]) !== null)
      return 'takes a [min, max] pair of values the channel takes';
    const [min, max] = out;
    const ordered = Array.isArray(min) ? min.every((x, i) => x <= max[i]) : min <= max;
    return ordered ? null : 'takes a minimum no greater than its maximum on every axis';
  };
}

/** What a motion option gives a subject its expression throws on: a value the channel can take. */
export function fallbackOf(channel: ChannelName, key: string, kit: Kit<Mixed>): number | number[] {
  if (key === 'ms') return FRAME;
  if (channel === 'color') return Array(COLOR_WRITTEN).fill(0);
  const rest = (kit[channel].rest ?? KIT[channel].rest) as number | number[] | undefined;
  const zero = Array.isArray(rest) ? rest.map(() => 0) : 0;
  if (key === 'to' || key === 'from') return rest ?? zero;
  return key === 'velocity' ? zero : 0;
}

/** An authored stop as the mix folds it: its 0xrrggbb color in OKLab. */
export function mixedStop(k: Stop): Keyframe<Mixed> {
  const { color, offset, ...rest } = k.delta;
  return {
    ...k,
    delta: {
      ...rest,
      ...(offset === undefined ? {} : { offset: [...offset] }),
      ...(color === undefined ? {} : { color: oklab(color) }),
    },
  };
}

export const messageOf = (err: unknown) => (err instanceof Error ? err.message : String(err));

function patchOf(
  p: PatchSource,
  kit: Kit<Mixed>,
  fn: Fn,
  fail: Fail,
  fault: Fault,
): Patch<Subject, Mixed, unknown> | undefined {
  if (p.kind === 'keys') {
    try {
      const { easeBy, delayBy } = p;
      if (p.stops.some(({ delta }) => delta.color !== undefined && !isPackedRgb(delta.color))) {
        fail('stops', 'color keys take an integer from 0x000000 to 0xffffff');
        return undefined;
      }
      return keys<Subject, Mixed>(p.period, p.stops.map(mixedStop), {
        ...(p.ease ? { ease: p.ease } : {}),
        ...(easeBy ? { easeBy: (ch) => easeBy[ch] } : {}),
        ...(delayBy ? { delayBy: (ch) => delayBy[ch] ?? 0 } : {}),
      });
    } catch (err) {
      fail('stops', messageOf(err));
      return undefined;
    }
  }
  if (p.kind === 'fn') {
    const at = fn<(phase: number, s: Subject, set: never) => Partial<Pose>>(
      'at',
      { code: p.at },
      {},
    );
    const state =
      p.state !== undefined
        ? fn<(s: Subject) => unknown>('state', { code: p.state }, undefined)
        : undefined;
    const step =
      p.step !== undefined
        ? fn<(st: unknown, dt: number) => void>('step', { code: p.step }, undefined)
        : undefined;
    if (!at || (p.state !== undefined && !state) || (p.step !== undefined && !step))
      return undefined;
    try {
      const authored = at as unknown as (...a: unknown[]) => Partial<Pose>;
      const writes = [...new Set(p.writes)];
      const checks = writes.map((ch) => [ch, refusalOf(ch, 'to', kit)] as const);
      const mixed = (...a: unknown[]) => {
        const out: unknown = authored(...a);
        if (typeof out !== 'object' || out === null || Array.isArray(out)) {
          fault('at takes an object');
          return {};
        }
        const delta: Record<string, unknown> = {};
        for (const [ch, refusal] of checks) {
          try {
            const value = (out as Record<string, unknown>)[ch];
            if (value === undefined) continue;
            if (ch === 'color') {
              if (isPackedRgb(value)) delta.color = oklab(value as number);
              else fault('at color takes an integer from 0x000000 to 0xffffff');
            } else {
              const wrong = refusal(value);
              if (wrong === null) delta[ch] = value;
              else fault(`at ${ch} ${wrong}`);
            }
          } catch (err) {
            fault(`at ${ch}: ${messageOf(err)}`);
          }
        }
        return delta;
      };
      return patch<Subject, Mixed, unknown>(p.period, mixed as never, {
        writes,
        ...(state ? { state } : {}),
        ...(step ? { step: step as never } : {}),
      }) as Patch<Subject, Mixed, unknown>;
    } catch (err) {
      fail('writes', messageOf(err));
      return undefined;
    }
  }
  if (p.kind === 'wave') {
    const { period, shape, cycles, phase, depth } = p;
    if (!(phase >= 0 && phase <= 1)) {
      fail('wave.phase', 'takes a number from 0 to 1');
      return undefined;
    }
    try {
      return wave<Subject, Mixed>(period, { shape, cycles, phase, depth, kit }) as Patch<
        Subject,
        Mixed,
        unknown
      >;
    } catch (err) {
      fail('patch', messageOf(err));
      return undefined;
    }
  }
  let ok = true;
  const bad = (field: string, error: string) => {
    fail(field, error);
    ok = false;
  };
  for (const k of REQUIRED[p.kind]) if (p.opts[k] === undefined) bad(`opts.${k}`, 'is required');
  const opts: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(p.opts)) {
    if (!OPTIONS[p.kind].includes(k)) {
      bad(`opts.${k}`, `is not supported by ${p.kind}`);
      continue;
    }
    const bounds = p.kind === 'glide' && k === 'bounds';
    const check = bounds
      ? boundsRefusalOf(p.channel, kit)
      : PER_SUBJECT.has(k) || (p.kind === 'tween' && k === 'ms')
        ? refusalOf(p.channel, k, kit)
        : undefined;
    if (!isExpr(v)) {
      const wrong = check ? check(v) : finite(v) ? null : 'takes a number';
      if (wrong !== null) bad(`opts.${k}`, wrong);
      opts[k] = v;
    } else if (!check) {
      bad(`opts.${k}`, 'takes a number');
    } else {
      const fallback = fallbackOf(p.channel, bounds ? 'from' : k, kit);
      const f = fn<(s: Subject) => unknown>(
        `opts.${k}`,
        v,
        bounds ? [fallback, fallback] : fallback,
        check,
      );
      if (f) opts[k] = f;
      else ok = false;
    }
  }
  if (p.kind === 'glide' && p.opts.stiffness !== undefined && p.opts.bounds === undefined)
    bad('opts.stiffness', 'give the glide bounds to set its stiffness');
  if (!ok) return undefined;
  if (p.kind === 'tween' && p.ease) opts.ease = p.ease;
  // The validated channel chooses the shape at runtime, including for expression results.
  type MotionChannels = Record<keyof Mixed, number | number[]>;
  const maker = p.kind === 'spring' ? spring : p.kind === 'glide' ? glide : tween;
  try {
    return maker<Subject, MotionChannels, number | number[]>(
      p.channel,
      opts as never,
    ) as unknown as Patch<Subject, Mixed, unknown>;
  } catch (err) {
    fail('opts', messageOf(err));
    return undefined;
  }
}
