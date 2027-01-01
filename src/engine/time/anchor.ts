import type { Anchor, MarkName, Placement, Query, VoiceSpec } from '../../types.js';
import { type CueLayer, cueLayer } from './cue-layer.js';

/**
 * An anchor as the engine reads it, its form told once, where the host gave it. `shift` is how far
 * past the mark it answers, which `before` counts back; `by` is as it was written.
 */
export type Target =
  | { readonly form: 'all'; readonly members: readonly Target[] }
  | { readonly form: 'any'; readonly members: readonly Target[] }
  | {
      readonly form: 'of' | 'after' | 'with' | 'before';
      readonly query: string | Query;
      readonly mark: MarkName;
      readonly by: number | undefined;
      readonly shift: number;
    };

/** A placement with its anchors read. It sets one of `start` and `in`, and one of `out` and `end`. */
export type Placed = { readonly [K in keyof Placement]: number | Target };

/** A voice's spec as the engine keeps it: what the host gave, with its anchors read. */
export type Cued<I, O> = Omit<VoiceSpec<I, O>, 'anchor' | 'earliest'> & {
  readonly anchor?: Placed;
  readonly earliest?: number | Target;
};

const FORMS = ['of', 'after', 'with', 'before', 'all', 'any'] as const;
const SIDES = ['start', 'in', 'out', 'end'] as const;

/** The public fields of a query, each read by name so one a prototype getter gives is copied too. */
export function copyQuery(query: string | Query): string | Query {
  if (typeof query === 'string') return query;
  const { score, name, tag, writes, resolver } = query;
  return {
    ...(score === undefined ? {} : { score }),
    ...(name === undefined ? {} : { name }),
    ...(tag === undefined ? {} : { tag }),
    ...(writes === undefined ? {} : { writes }),
    ...(resolver === undefined ? {} : { resolver }),
  };
}

/** A query's copy for the engine, with the cue layer it is private to. */
function captured(query: string | Query): string | Query {
  const copy = copyQuery(query);
  const layer = typeof query === 'string' ? undefined : (query as Query & CueLayer)[cueLayer];
  return layer === undefined ? copy : Object.assign(copy, { [cueLayer]: layer });
}

/**
 * Reads the form of an anchor the host gave as `side`, and refuses one that has none, has two, sets a
 * field its form does not take, or lists no members, which would name no time and never answer. A field left undefined is one left out. The only place an
 * `Anchor`'s fields are told apart.
 */
export function readAnchor(a: Anchor, side: string): Target {
  let form: (typeof FORMS)[number] | undefined;
  if (typeof a === 'object' && a !== null)
    for (const f of FORMS) {
      if (a[f] === undefined) continue;
      if (form !== undefined)
        throw new Error(`blits: an anchor takes one form, not both ${form} and ${f}`);
      form = f;
    }
  if (form === undefined)
    throw new TypeError(
      `blits: ${side}: an anchor takes one of of, after, with, before, all and any`,
    );
  const { mark, by } = a;
  if (form === 'all' || form === 'any') {
    for (const [field, value] of [
      ['mark', mark],
      ['by', by],
    ])
      if (value !== undefined)
        throw new Error(`blits: an anchor with ${form} takes no ${field}; give it to its members`);
    const members = a[form] as readonly Anchor[];
    if (members.length === 0)
      throw new Error(
        `blits: ${side}: an anchor with ${form} lists no anchors, so it names no time; leave the anchor out where there is nothing to wait for`,
      );
    return { form, members: members.map((m) => readAnchor(m, side)) };
  }
  if (form === 'of' && mark === undefined) throw new Error('blits: an anchor with of names a mark');
  if (form !== 'of' && mark !== undefined)
    throw new Error(`blits: an anchor with ${form} takes no mark; use of to name one`);
  if (by !== undefined && !Number.isFinite(by))
    throw new RangeError(`blits: a placement's ${side} is offset by a finite ms, not ${by}`);
  return {
    form,
    query: captured(a[form] as string | Query),
    mark: form === 'of' ? (mark as MarkName) : form === 'after' ? 'end' : 'start',
    by,
    shift: form === 'before' ? -(by ?? 0) : (by ?? 0),
  };
}

export function readTime(a: number | Anchor, side: string): number | Target {
  if (typeof a !== 'number') return readAnchor(a, side);
  if (Number.isNaN(a))
    throw new RangeError(`blits: a placement's ${side} is a time in ms or an anchor, not NaN`);
  return a;
}

/** The anchor a target was read from, for a host to read or cue again. */
export function anchorOf(t: Target): Anchor {
  if (t.form === 'all' || t.form === 'any')
    return { [t.form]: t.members.map(anchorOf) } as unknown as Anchor;
  const { form, by } = t;
  return {
    [form]: captured(t.query),
    ...(form === 'of' && { mark: t.mark }),
    ...(by !== undefined && { by }),
  } as unknown as Anchor;
}

/** Public fields a voice spec may supply through non-enumerable properties. */
const VOICE_FIELDS = [
  'patch',
  'as',
  'target',
  'subjects',
  'start',
  'rate',
  'seek',
  'stepMs',
  'catchUp',
  'loop',
  'remap',
  'stagger',
  'freeze',
  'weight',
  'muted',
  'axes',
  'within',
  'fade',
  'role',
  'from',
  'tags',
  'replaces',
  'track',
  'name',
  'score',
  'hits',
  'marks',
  'owner',
  'faster',
  'slower',
  'overlap',
  'ballast',
  'priority',
  'rank',
] as const satisfies readonly (keyof VoiceSpec<unknown, unknown>)[];

/**
 * Whether a spread of `given` copies every field it has: a plain object's, each enumerable. A field
 * `Object.prototype` itself holds is read through the copy as it was through `given`.
 */
function spreads(given: object): boolean {
  if (Object.getPrototypeOf(given) !== Object.prototype) return false;
  // Counted rather than listed, as every cue asks. One `Object.prototype` holds must not be counted:
  // it would make up for a hidden field of the spec's own, which would then be copied short.
  let enumerable = 0;
  for (const key in given) {
    if (!Object.hasOwn(given, key)) return false;
    enumerable++;
  }
  return Object.getOwnPropertyNames(given).length === enumerable;
}

/**
 * Reads what a spec's host gave it: the anchors of its placement and its `earliest`, refusing two
 * starts, two ends, and two ways of naming its subjects. Every spec a voice is made from comes
 * through here, whether cued, blended, or revived by a history store.
 */
export function readSpec<I, O>(given: VoiceSpec<I, O>): Cued<I, O> {
  const { anchor, earliest } = given;
  if (given.subjects !== undefined && given.target !== undefined)
    throw new Error('blits: a voice takes target or subjects, not both');
  const whole = spreads(given);
  if (whole && anchor === undefined && earliest === undefined) return { ...given } as Cued<I, O>;
  let placed: Placed | undefined;
  if (anchor !== undefined) {
    if (anchor.start !== undefined && anchor.in !== undefined)
      throw new Error('blits: a placement anchors start or in, not both');
    if (anchor.out !== undefined && anchor.end !== undefined)
      throw new Error('blits: a placement anchors out or end, not both');
    if (given.start !== undefined && (anchor.start !== undefined || anchor.in !== undefined))
      throw new Error('blits: a voice takes start or an anchored start, not both');
    for (const side of SIDES) {
      const a = anchor[side];
      if (a === undefined) continue;
      // Spread, so a show's private length stays on it. With no side set, nothing places the voice.
      placed ??= { ...anchor } as Placed;
      (placed as Record<string, unknown>)[side] = readTime(a, side);
    }
  }
  const spec: Cued<I, O> = {
    ...given,
    anchor: placed,
    earliest: earliest === undefined ? undefined : readTime(earliest, 'earliest'),
  };
  if (whole) return spec;
  for (const key of VOICE_FIELDS) {
    if (Object.hasOwn(spec, key)) continue;
    const value = given[key];
    if (value !== undefined) Reflect.set(spec, key, value);
  }
  return spec;
}
