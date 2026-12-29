import {
  type Easing,
  type Fit,
  type FitPlan,
  gate,
  input,
  lag,
  layout,
  level,
  peak,
  plain,
  type Signal,
  share,
  slew,
} from '@msb235/blits';
import { parse } from 'acorn';
import { expressionBody, expressionSource, freeOf, parseExpression } from './ast';
import type { Expr, Level } from './composition';
import type { Subject } from './stage';

export interface Faults {
  count: number;
  first: string | null;
}

export interface Around {
  (r: number, opts?: { ease?: Easing }): Signal<Subject>;
  /** A ball that follows the pointer, for dependencies of functions that create circles lazily. */
  watch?(): Signal<Subject>;
  /** Captures custom curves made while compiling a weight or blend expression. */
  capture?<T>(make: () => T): {
    result: T;
    guarded(signal: object, faults: Faults): Signal<Subject> | undefined;
  };
}

export interface Scope {
  level(name: string): Signal<Subject>;
  /** The mix's `around` over a circle `r` dots wide that follows the stage's pointer; see `pointer.ts`. */
  around?: Around;
  /** Every level `level` reads, so code calling it is an input a read back replays. */
  levels?: ReadonlyMap<string, Signal<Subject>>;
}

/** Functions compiled code may return as they are, so the mix still knows them: `around`'s signals. */
export const bare = new WeakSet<object>();

type LevelSignal = Signal<Subject> & { set(v: number): void };

/** A scope reading the composition's levels; a name it lacks reads 0. */
export function scopeOf(
  list: readonly Level[],
): Omit<Scope, 'levels'> & { levels: Map<string, LevelSignal> } {
  const levels = new Map(list.map((l) => [l.name, level<Subject>(l.value)]));
  return { levels, level: (name) => levels.get(name) ?? level<Subject>(0) };
}

export type Compiled<F> = { fn: F; faults: Faults } | { error: string; line: number | null };

/** What `err` says; a thrown value with no conversion to text still gets its kind named. */
export function message(err: unknown): string {
  try {
    return String(err instanceof Error ? err.message : err);
  } catch {
    try {
      return Object.prototype.toString.call(err);
    } catch {
      return 'expression threw';
    }
  }
}

/** The line `new Function` reports, less the three it adds above the author's code. */
function lineOf(err: unknown): number | null {
  try {
    const at = err instanceof Error ? /<anonymous>:(\d+):\d+/.exec(err.stack ?? '') : null;
    return at ? Math.max(1, Number(at[1]) - 3) : null;
  } catch {
    return null;
  }
}

/** The author line of a syntax error, which V8's stack does not carry; acorn's parse does. */
function syntaxLineOf(code: string): number | null {
  try {
    parse(expressionSource(code), { ecmaVersion: 'latest' });
    return null;
  } catch (err) {
    const loc = (err as { loc?: { line: number } }).loc;
    // An unfinished last line fails on the wrapper's closing line; that is still the author's last.
    return loc
      ? Math.min(Math.max(1, loc.line - 1), code.split(/\r\n|[\r\n\u2028\u2029]/).length)
      : null;
  }
}

/** A synchronous author-code boundary owns the rejection of any promise it refuses. */
export function synchronous(value: unknown, reason: string): unknown {
  if (!(value instanceof Promise)) return value;
  value.catch(() => {});
  throw new Error(reason);
}

const ASYNC: unknown = Object.getPrototypeOf(async () => {});
// These two prototypes identify generators without reading a user-defined constructor.
const GENERATOR: unknown = Object.getPrototypeOf(function* () {});
const ASYNC_GENERATOR: unknown = Object.getPrototypeOf(async function* () {});

function syncFunction(value: unknown): void {
  if (typeof value !== 'function') return;
  const proto: unknown = Object.getPrototypeOf(value);
  if (proto === ASYNC || proto === GENERATOR || proto === ASYNC_GENERATOR)
    throw new Error('must not be async or a generator');
}

/** Check raw functions at signal construction without replacing the signals they pass in. */
function signalMaker<Args extends unknown[], Out>(make: (...args: Args) => Out) {
  return (...args: Args): Out => {
    for (const arg of args) {
      syncFunction(arg);
      if (Array.isArray(arg)) for (const part of arg) syncFunction(part);
    }
    return make(...args);
  };
}

/**
 * `fn` itself, marked an input where any of `of` is one. `input` answers a signal, which hands on
 * only a subject and a setting, and a step or a fit takes more than those.
 */
export function markInput<F extends (...args: never[]) => unknown>(
  fn: F,
  of: readonly unknown[],
): F {
  const signal: Signal<unknown> = input(() => 0, of as readonly Signal<unknown>[]);
  return signal.input ? Object.assign(fn, { input: true }) : fn;
}

/** `code` compiled with `scope`'s names bound; a throw when it runs answers `fallback(...args)`. */
function compileIn<F extends (...args: never[]) => unknown>(
  code: string,
  scope: Record<string, unknown>,
  fallback: (...args: Parameters<F>) => ReturnType<F>,
  reads?: () => readonly object[],
  capture?: Around['capture'],
  mark: (fn: F, of: readonly unknown[]) => F = markInput,
  curveReads?: () => readonly object[],
): Compiled<F> {
  let body: (...args: unknown[]) => unknown;
  try {
    body = new Function(...Object.keys(scope), expressionBody(code)) as typeof body;
  } catch (err) {
    return { error: message(err), line: syntaxLineOf(code) };
  }
  let made: unknown;
  let captured: ReturnType<NonNullable<Around['capture']>> | undefined;
  try {
    const make = () => body(...Object.values(scope));
    captured = capture?.(make);
    made = synchronous(captured ? captured.result : make(), 'must be a function');
    if (typeof made !== 'function') return { error: 'must be a function', line: null };
    const proto: unknown = Object.getPrototypeOf(made);
    if (proto === ASYNC || proto === GENERATOR || proto === ASYNC_GENERATOR)
      return { error: 'must not be async or a generator', line: null };
  } catch (err) {
    return { error: message(err), line: lineOf(err) };
  }
  const faults: Faults = { count: 0, first: null };
  const checked = captured?.guarded(made, faults);
  if (checked) {
    try {
      const levels = curveReads?.() ?? [];
      const fn = checked as unknown as F;
      const registered = levels.length ? mark(fn, levels) : fn;
      bare.add(registered);
      return { fn: registered, faults };
    } catch (err) {
      return { error: message(err), line: lineOf(err) };
    }
  }
  if (bare.has(made)) return { fn: made as F, faults };
  const inner = made as (...args: unknown[]) => unknown;
  const fn = ((...args: Parameters<F>) => {
    try {
      return synchronous(inner(...args), 'must answer now, not with a promise');
    } catch (err) {
      faults.count++;
      faults.first ??= message(err);
      return fallback(...args);
    }
  }) as unknown as F;
  try {
    // The wrapper has to stay an input where `inner` is one, or a read back trusts it.
    return { fn: mark(fn, [inner, ...(reads?.() ?? [])]), faults };
  } catch (err) {
    return { error: message(err), line: lineOf(err) };
  }
}

/** The names compiled code sees, reading `scope`. */
const namesOf = (scope: Scope) => ({
  slew: signalMaker(slew),
  lag: signalMaker(lag),
  peak: signalMaker(peak<Subject>),
  gate: signalMaker(gate),
  input: signalMaker(input),
  share: signalMaker(share),
  level: (name: string) => scope.level(name),
  around: (r: number, opts?: { ease?: Easing }) => {
    if (scope.around === undefined) throw new Error('around needs a mix');
    return scope.around(r, opts);
  },
});

export const compileExpr = <F extends (...args: never[]) => unknown>(
  expr: Expr,
  scope: Scope,
  fallback: ReturnType<F>,
): Compiled<F> =>
  compileIn<F>(
    expr.code,
    namesOf(scope),
    () => fallback,
    () => readsBy(expr.code, scope),
  );

/** A faulted read gives zero weight or a position outside every blend member’s share. */
export function compileNumberSignal(
  expr: Expr,
  scope: Scope,
  field: 'weight' | 'blend',
): Compiled<Signal<Subject>> {
  const rest = field === 'blend' ? -1 : 0;
  const made = compileIn<Signal<Subject>>(
    expr.code,
    namesOf(scope),
    () => rest,
    () => readsBy(expr.code, scope),
    scope.around?.capture,
    // The mix looks through a weight to the signals under it, which only `input` records.
    (fn, of) => input(fn, of as readonly Signal<Subject>[]),
    () => readsBy(expr.code, scope, false),
  );
  // A pointer signal answers a weight already, and a wrapper would hide the circle that bounds its voice.
  if ('error' in made) return made;
  const direct = bare.has(made.fn);
  if (direct && field === 'weight') return made;
  const fn = input<Subject>(
    (subject, setting) => {
      const count = made.faults.count;
      const value = made.fn(subject, setting);
      if (direct && made.faults.count !== count) return rest;
      if (Number.isFinite(value)) return value;
      made.faults.count++;
      made.faults.first ??= `${field} takes a number`;
      return rest;
    },
    [made.fn],
  );
  return { ...made, fn };
}

/** A stand-in for the levels code reads when its scope does not list them. */
const SOME_LEVEL = level<Subject>(0);

/**
 * The levels and pointer that `code` may read: it can call `level` when it runs, as `s => level("a")(s)` does, which
 * its function's own input mark never shows.
 */
function readsBy(code: string, scope: Scope, watchPointer = true): readonly object[] {
  const parsed = parseExpression(code);
  if (parsed === null) return [];
  const free = freeOf(parsed.root);
  const reads = free.has('level') ? [...(scope.levels?.values() ?? [])] : [];
  if (free.has('level') && reads.length === 0) reads.push(SOME_LEVEL);
  const pointer = watchPointer && free.has('around') ? scope.around?.watch?.() : undefined;
  if (pointer !== undefined) reads.push(pointer);
  return reads;
}

/** Every field of a plan, so one added to `FitPlan` fails to type until `planOf` copies it. */
type PlanFields = { [K in keyof Required<FitPlan>]: FitPlan[K] };

/** A plan of its own from `fields`, sharing no array with them. */
function planOf(fields: PlanFields): FitPlan {
  const { jump, ...rest } = {
    rate: [...fields.rate],
    skip: [...fields.skip],
    share: fields.share,
    allow: fields.allow,
    jump: fields.jump && [...fields.jump],
  } satisfies PlanFields;
  return jump === undefined ? rest : { ...rest, jump };
}

/** Snapshot the fields so fit consumers never need to read a user-defined getter again. */
function fitPlanOf(x: unknown, count: number): FitPlan | null {
  if (typeof x !== 'object' || x === null) return null;
  const { rate, skip, share, allow, jump } = x as Partial<FitPlan>;
  if (
    !Array.isArray(rate) ||
    !Array.isArray(skip) ||
    rate.length !== count ||
    skip.length !== count ||
    typeof share !== 'number' ||
    typeof allow !== 'number' ||
    (jump !== undefined && !(Array.isArray(jump) && jump.length === count))
  )
    return null;
  const plan = planOf({ rate, skip, share, allow, jump });
  if (
    plan.rate.length !== count ||
    plan.skip.length !== count ||
    !plan.rate.every((r) => Number.isFinite(r) && r > 0) ||
    !plan.skip.every((s) => typeof s === 'boolean') ||
    !(plan.jump ?? []).every((j) => j === undefined || j === 'floor' || j === 'now') ||
    !Number.isFinite(share) ||
    share < 0 ||
    share > 1 ||
    !(allow >= 0)
  )
    return null;
  return plan;
}

/**
 * A span's fit, `(span, kids, plan) => plan`, with blits' `plain` and `layout` in scope. One that
 * throws or returns no plan hands back the plan it was given.
 */
export function compileFit(code: string): Compiled<Fit> {
  const r = compileIn<Fit>(code, { plain, layout }, (_span, _kids, plan) => plan);
  if ('error' in r) return r;
  const fit: Fit = (span, kids, plan) => {
    try {
      const draft = planOf({ ...plan, jump: plan.jump });
      const faults = r.faults.count;
      const out: unknown = r.fn(
        { ...span },
        kids.map((kid) => ({ ...kid })),
        draft,
      );
      if (r.faults.count !== faults) return plan;
      const valid = fitPlanOf(out, kids.length);
      if (valid !== null) return valid;
      throw new TypeError('a fit returns a plan');
    } catch (err) {
      r.faults.count++;
      r.faults.first ??= message(err);
      return plan;
    }
  };
  return { fn: fit, faults: r.faults };
}
