import { checkArcTiming } from './engine/marks/arc-cue.js';
import { anchorOf, readAnchor, readTime, type Target } from './engine/time/anchor.js';
import { rampTime } from './engine/time/clock.js';
import {
  type CueLayer,
  cueLayer,
  cueLayerMarks,
  cueOwner,
  cueSelectors,
} from './engine/time/cue-layer.js';
import { endLength } from './engine/time/place.js';
import type {
  Anchor,
  ArcCue,
  ArcHandle,
  ArcVoice,
  Cue,
  Ease,
  Handle,
  Json,
  Kind,
  KindCue,
  KindVoice,
  Mix,
  OwnerHandle,
  OwnerSpec,
  Patch,
  Piece,
  Placement,
  Query,
  Show,
  ShowHandle,
  VoiceSpec,
} from './types.js';
import { curve } from './values/motion/easing/easing.js';
import { patch } from './values/motion/patch.js';

export type {
  ArcCue,
  Cue,
  CueBase,
  Ease,
  Fade,
  Json,
  Kind,
  KindCue,
  KindInput,
  KindVoice,
  Piece,
  Show,
  ShowHandle,
} from './types.js';

type Kinds<I, O, H> = { readonly [kind: string]: Kind<I, O, H> };
// biome-ignore lint/suspicious/noExplicitAny: a patch naming no host fits a mix naming one
type AnyPatch<I, O, H> = Patch<I, O, any, H>;

/** `anchor` moved later by `ms`. Every form takes it: `before` counts back from its target's start. */
function shifted(anchor: Anchor, ms: number): Anchor {
  return anchorOf(later(readAnchor(anchor, 'start'), ms));
}

function later(t: Target, ms: number): Target {
  if (t.form === 'all' || t.form === 'any')
    return { form: t.form, members: t.members.map((m) => later(m, ms)) };
  const by = t.form === 'before' ? ms - (t.by ?? 0) : (t.by ?? 0) + ms;
  return { ...t, form: t.form === 'before' ? 'with' : t.form, by, shift: by };
}

/**
 * `voice` with its clock run through `ease`, as its remap's curve. A patch with no duration and no
 * window has no phase to run through it, and a motion, which the mix refuses a remap, none either.
 */
function eased<I, O, H>(voice: KindVoice<I, O, H>, ease: Ease | undefined): KindVoice<I, O, H> {
  if (ease === undefined) return voice;
  const remap = voice.remap;
  if (remap?.curve !== undefined)
    throw new Error(
      "blits: a cue's ease is its voices' remap curve, and its kind gave one already",
    );
  if (
    voice.patch.form !== 'motion' &&
    remap?.window === undefined &&
    !(voice.patch.duration > 0 && Number.isFinite(voice.patch.duration))
  )
    return voice;
  return { ...voice, remap: { ...remap, curve: ease } };
}

const isPatch = <I, O, H>(x: object): x is AnyPatch<I, O, H> => 'form' in x && 'at' in x;

/**
 * What a kind makes for `cue`, as voices with `ease` on each patch. A name that is a cue's comes off its
 * voice, since it means that cue to every anchor of the show. `check` has found the kind and length.
 */
function voicesOf<I, O, H>(
  kinds: Kinds<I, O, H>,
  cue: KindCue | Piece,
  length: number | undefined,
  where: string,
  cueNames: ReadonlySet<string>,
  isArcPiece = false,
): KindVoice<I, O, H>[] {
  const made = (kinds[cue.kind] as Kind<I, O, H>)(cue.params ?? {}, { length, cue });
  const list: readonly KindVoice<I, O, H>[] = isPatch<I, O, H>(made)
    ? [{ patch: made }]
    : Array.isArray(made)
      ? made
      : [made as KindVoice<I, O, H>];
  if (list.length === 0) throw new Error(`blits: ${where}'s kind "${cue.kind}" made no voice`);
  return list.map((voice) => {
    if (voice.score !== undefined)
      throw new Error(
        `blits: ${where}'s kind "${cue.kind}" supplied a score; use tags to route show voices`,
      );
    if (voice.duration !== undefined && !isArcPiece)
      throw new Error(`blits: ${where}'s kind supplied duration; set the cue's length`);
    if (voice.replaces !== undefined)
      throw new Error(
        `blits: ${where}'s kind "${cue.kind}" supplied replaces, which needs an unanchored cue`,
      );
    const own = eased(voice, cue.ease);
    if (own.name === undefined || !cueNames.has(own.name)) return own;
    const { name: _, ...unnamed } = own;
    return unnamed as KindVoice<I, O, H>;
  });
}

const listOf = <T>(x: T | readonly T[] | undefined): readonly T[] | undefined =>
  x === undefined ? undefined : Array.isArray(x) ? x : [x as T];

const BASE = ['name', 'start', 'fade', 'muted'];
const KIND_KEYS = new Set([...BASE, 'kind', 'params', 'length', 'end', 'ease', 'freeze']);
const ARC_KEYS = new Set([...BASE, 'enter', 'active', 'exit', 'hold', 'blend']);
const PIECE_KEYS = new Set(['kind', 'params', 'length', 'ease']);

/** Throws for a key `allowed` lacks, which data written by hand would otherwise lose unread. */
function known(
  x: object,
  allowed: ReadonlySet<string>,
  where: string,
  what: string,
  alternate?: ReadonlySet<string>,
): void {
  for (const key of Object.keys(x))
    if (
      !allowed.has(key) &&
      !(alternate?.has(key) && (x as Record<string, unknown>)[key] === undefined)
    )
      throw new Error(`blits: ${where} has "${key}", which ${what} does not take`);
}

const isKindCue = (cue: Cue): cue is KindCue => cue.kind !== undefined;

/** The length a kind cue's factory builds to and its end is placed by, as `KindInput.length` defines it. */
function lengthOf(cue: KindCue, show: Show): number | undefined {
  const start = cue.start ?? 0;
  if (cue.length !== undefined || typeof start !== 'number') return cue.length;
  // An end before the start makes an instant, as an anchored end does.
  if (typeof cue.end === 'number') return Math.max(0, cue.end - start);
  if (cue.end === undefined && show.duration !== undefined)
    return Math.max(0, show.duration - start);
  return undefined;
}

function checkLength(length: number | undefined, where: string): void {
  if (length !== undefined && !(length >= 0 && Number.isFinite(length)))
    throw new RangeError(`blits: ${where} lasts 0 ms or more, not ${length}`);
}

const PARTS = ['enter', 'active', 'exit'] as const;

function checkParams(value: Json | undefined, where: string, path = 'params'): void {
  if (typeof value === 'number' && !Number.isFinite(value))
    throw new RangeError(`blits: ${where}'s ${path} must be finite, got ${value}`);
  if (Array.isArray(value)) {
    for (let i = 0; i < value.length; i++) checkParams(value[i], where, `${path}[${i}]`);
  } else if (value !== null && typeof value === 'object') {
    for (const [key, item] of Object.entries(value))
      checkParams(item, where, `${path}[${JSON.stringify(key)}]`);
  }
}

const ANCHOR_KEYS = new Set(['of', 'after', 'with', 'before', 'all', 'any', 'mark', 'by']);
const QUERY_KEYS = new Set(['score', 'name', 'tag', 'writes', 'resolver']);
const FADE_KEYS = new Set(['in', 'out', 'ease']);

/** Refuses a key no anchor or query takes in `anchor`, whose form is as `read` found it. */
function checkAnchorKeys(anchor: Anchor, read: Target, where: string): void {
  known(anchor, ANCHOR_KEYS, where, 'an anchor');
  if (read.form === 'all' || read.form === 'any') {
    const members = anchor[read.form] as readonly Anchor[];
    read.members.forEach((member, i) => {
      checkAnchorKeys(members[i] as Anchor, member, where);
    });
    return;
  }
  const query = anchor[read.form] as string | Query;
  if (typeof query === 'object') known(query, QUERY_KEYS, where, 'a query');
}

function checkTime(time: number | Anchor | undefined, where: string): void {
  if (time === undefined) return;
  const read = readTime(time, where);
  if (typeof read === 'object') checkAnchorKeys(time as Anchor, read, where);
}

function checkCueFields(cue: Cue, where: string): void {
  checkTime(cue.start, `${where}'s start`);
  if (isKindCue(cue)) {
    checkTime(cue.end, `${where}'s end`);
    if (cue.ease !== undefined) curve(cue.ease);
  } else checkArcTiming(cue);
  const fade = cue.fade;
  if (fade === undefined) return;
  known(fade, FADE_KEYS, where, 'a fade');
  if (fade.in !== undefined) rampTime(fade.in);
  if (fade.out !== undefined) rampTime(fade.out);
  if (fade.ease !== undefined) curve(fade.ease);
}

function atCue(where: string, check: () => void): void {
  try {
    check();
  } catch (error) {
    if (!(error instanceof Error) || error.message.includes(where)) throw error;
    error.message = `blits: ${where}: ${error.message.replace(/^blits: /, '')}`;
    throw error;
  }
}

/** Refuses a cue `play` would cue part of before failing, or play as something it is not. */
function check<I, O, H>(cue: Cue, show: Show, kinds: Kinds<I, O, H>, where: string): void {
  const kind = (k: string, at: string) => {
    if (!Object.hasOwn(kinds, k) || typeof kinds[k] !== 'function')
      throw new Error(`blits: ${at} plays kind "${k}", which kinds lacks`);
  };
  if (isKindCue(cue)) {
    known(cue, KIND_KEYS, where, 'a kind cue', ARC_KEYS);
    kind(cue.kind, where);
    if (cue.length !== undefined && cue.end !== undefined)
      throw new Error(`blits: ${where} takes a length or an end, not both`);
    if (cue.end !== undefined && (cue.freeze === 'after' || cue.freeze === 'both'))
      throw new Error(
        `blits: ${where} freezes after, so it stays until the show stops and takes no end`,
      );
    checkLength(lengthOf(cue, show), where);
    checkParams(cue.params, where);
    atCue(where, () => checkCueFields(cue, where));
    return;
  }
  const arc = cue;
  // An empty part is no part, as `playArc` plays it.
  if (!PARTS.some((part) => listOf(arc[part])?.length))
    throw new Error(`blits: ${where} names no kind, and no enter, active or exit`);
  known(cue, ARC_KEYS, where, 'an arc cue', KIND_KEYS);
  atCue(where, () => checkCueFields(cue, where));
  for (const part of PARTS)
    listOf(arc[part])?.forEach((piece, i) => {
      const location = `${where}'s ${part} ${i}`;
      known(piece, PIECE_KEYS, location, 'a piece');
      kind(piece.kind, location);
      checkLength(piece.length, location);
      checkParams(piece.params, location);
      const ease = piece.ease;
      if (ease !== undefined)
        atCue(location, () => {
          curve(ease);
        });
    });
}

function holdsPastEnd(
  cue: KindCue,
  inherited: OwnerSpec<unknown>['freeze'],
  form: string,
): boolean {
  const freeze = cue.freeze ?? inherited;
  return form !== 'motion' && (freeze === 'after' || freeze === 'both');
}

function playKind<I, O, H>(
  mix: Mix<I, O, H>,
  owner: OwnerHandle<I>,
  cue: KindCue,
  show: Show,
  kinds: Kinds<I, O, H>,
  where: string,
  inheritedFreeze: OwnerSpec<I, H>['freeze'],
  cueNames: ReadonlySet<string>,
  score: string | undefined,
): Handle<I>[] {
  const start = cue.start ?? 0;
  const length = lengthOf(cue, show);
  const voices = voicesOf(kinds, cue, length, where, cueNames);
  if (cue.end !== undefined && voices.some((v) => holdsPastEnd(cue, inheritedFreeze, v.patch.form)))
    throw new Error(
      `blits: ${where} freezes after through the show or an owner above it, so it takes no end; set freeze: 'before' to give it an end`,
    );
  let anchor: Placement = { start };
  if (cue.end !== undefined) anchor.end = cue.end;
  else if (length !== undefined) {
    if (typeof start === 'number') anchor.end = start + length;
    else anchor = endLength({ start, end: shifted(start, length) }, length);
  }
  const layers: Anchor[] = [];
  // A lone voice with a name of its own keeps it, as one of several does.
  const namedLayers =
    cue.name !== undefined && (voices.length > 1 || voices[0]?.name !== undefined);
  const handles = voices.map((v) => {
    const placement = holdsPastEnd(cue, inheritedFreeze, v.patch.form) ? { start } : anchor;
    const spec: VoiceSpec<I, O, H> & CueLayer = { ...v, owner, anchor: placement };
    if (score !== undefined) spec.score = score;
    if (namedLayers) {
      const token = {};
      const query: Query & CueLayer = { [cueLayer]: token };
      layers.push({ after: query });
      Object.assign(spec, { [cueLayer]: token });
    } else if (cue.name !== undefined) {
      spec.name = cue.name;
    }
    if (cue.fade !== undefined) spec.fade = cue.fade;
    if (cue.freeze !== undefined) spec.freeze = cue.freeze;
    const handle = mix.cue(spec);
    // Through the handle, so a weight signal the kind gave stays, multiplied by what is written.
    if (cue.muted) handle.weight = 0;
    return handle;
  });
  if (namedLayers) {
    // The named boundary follows the real layers, which keep their own placement and clocks.
    const boundary: VoiceSpec<I, O, H> & CueLayer = {
      name: cue.name,
      ...(score !== undefined && { score }),
      owner,
      patch: patch<I, O, void, H>(Infinity, () => ({}), { writes: [] }),
      anchor: { start, end: { all: layers } },
      freeze: 'before',
      subjects: [],
      [cueSelectors]: voices.map((voice) => ({
        tags: voice.tags === undefined ? undefined : [...new Set(voice.tags)].sort(),
        writes: voice.patch.writes,
      })),
      [cueLayerMarks]: [...new Set(voices.flatMap((voice) => Object.keys(voice.marks ?? {})))],
    };
    mix.cue(boundary);
  }
  return handles;
}

function playArc<I, O, H>(
  mix: Mix<I, O, H>,
  owner: OwnerHandle<I>,
  cue: ArcCue,
  kinds: Kinds<I, O, H>,
  where: string,
  cueNames: ReadonlySet<string>,
  score: string | undefined,
): ArcHandle<I> {
  // An empty part is no part, so the piece before it holds rather than ending at it.
  const part = (name: 'enter' | 'active' | 'exit') => {
    const pieces = listOf(cue[name]);
    if (!pieces?.length) return undefined;
    return pieces.flatMap((piece, i) =>
      voicesOf(kinds, piece, piece.length, `${where}'s ${name} ${i}`, cueNames, true).map(
        (v): ArcVoice<I, O, H> & CueLayer => ({
          ...v,
          ...(v.name !== undefined && { [cueOwner]: owner.id }),
          ...(piece.length !== undefined && { duration: piece.length }),
          ...(score !== undefined && { score }),
        }),
      ),
    );
  };
  return mix.arc({
    owner,
    ...(score !== undefined && { score }),
    anchor: { start: cue.start ?? 0 },
    ...(cue.name !== undefined && { name: cue.name }),
    ...(cue.fade !== undefined && { fade: cue.fade }),
    ...(cue.muted && { weight: 0 }),
    ...(cue.hold !== undefined && { hold: cue.hold }),
    ...(cue.blend !== undefined && { blend: cue.blend }),
    enter: part('enter'),
    active: part('active'),
    exit: part('exit'),
  });
}

/**
 * Cues `show` on `mix` under one owner, made from `spec` and named for the show unless `spec`
 * names it. Each kind cue is its kind's voices, placed, faded and frozen as the cue says; each arc
 * cue is a `mix.arc`. All of them are on `spec`'s `score`, where it gives one. A bare name in a cue's
 * anchor means another cue of the show. Every cue is
 * checked before any is cued, kinds are called once per kind cue and once per piece of an arc cue,
 * in show order and within an arc in the order enter, active, exit, and a kind that throws
 * drops what was cued before it. The handle stops the show with `fade()`, over the longest
 * `fade.out` among its cues unless `spec.fade.out` says, or drops it at once with
 * `fade({ over: 0 })`. A show with no cues is dropped as it is played.
 *
 * @category show
 */
export function play<I, O, H = unknown, const S extends Show = Show>(
  mix: Mix<I, O, H>,
  show: S,
  kinds: Kinds<I, O, H>,
  spec: OwnerSpec<I, H> = {},
): ShowHandle<I, S['cues']> {
  const label = (cue: Cue, i: number) =>
    `cue ${i}${cue.name === undefined ? '' : ` ("${cue.name}")`} of show${show.name === undefined ? '' : ` "${show.name}"`}`;
  show.cues.forEach((cue, i) => {
    check(cue, show, kinds, label(cue, i));
  });
  const name = spec.name ?? show.name;
  let longest = 0;
  for (const c of show.cues) longest = Math.max(longest, c.fade?.out ?? 0);
  const out = spec.fade?.out ?? longest;
  return whole(mix, () => {
    const owner = mix.owns({
      ...spec,
      ...(name !== undefined && { name }),
      ...(out > 0 && { fade: { ...spec.fade, out } }),
    });
    try {
      const cues: (Handle<I>[] | [ArcHandle<I>])[] = [];
      const played = Object.assign(owner, { cues });
      // The engine's answer for the owner just made, which an owner above it may give its freeze.
      const freeze = spec.owner === undefined ? spec.freeze : mix.timing(owner).freeze;
      const cueNames = new Set(show.cues.flatMap((c) => (c.name === undefined ? [] : [c.name])));
      show.cues.forEach((cue, i) => {
        cues.push(
          isKindCue(cue)
            ? playKind(mix, owner, cue, show, kinds, label(cue, i), freeze, cueNames, spec.score)
            : [playArc(mix, owner, cue, kinds, label(cue, i), cueNames, spec.score)],
        );
      });
      if (cues.length === 0) owner.fade({ over: 0 });
      return played as ShowHandle<I, S['cues']>;
    } catch (e) {
      try {
        owner.rise({ over: 0 });
        owner.fade({ over: 0 });
      } catch {
        // What stopped the show is what its caller has to hear of, not what its cleanup met after it.
      }
      throw e;
    }
  });
}

/**
 * `fn` run as one host call: a stock mix's `onWake` listeners hear of it once it is whole, as they
 * do of a `blend`. Its transport is not part of `Mix`, so a mix another engine made runs `fn` as is.
 */
function whole<T>(mix: object, fn: () => T): T {
  const transport = (mix as { transport?: { hushed: number; unhush(): void } }).transport;
  if (typeof transport?.unhush !== 'function' || typeof transport.hushed !== 'number') return fn();
  transport.hushed++;
  try {
    return fn();
  } finally {
    transport.unhush();
  }
}
