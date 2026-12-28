import { anchorsFault } from './anchor';
import { newBlendFault, syncBlend } from './blend';
import type { Announced } from './composition';
import {
  type Attempt,
  type Composition,
  type Group,
  isMotion,
  spanPatchFault,
  type Voice,
} from './composition';
import { groupsFull } from './edit';
import { ancestorsOf, rowsOf } from './groups';
import { withKey, without } from './keyed';

type Member = Voice | Group;

/**
 * `x` fitted to sit under `parent`: a span places it and needs it to end, and only a span reads its
 * hints. A motion voice under a span keeps its error: nothing here can make it end.
 */
function placedUnder<T extends Member>(x: T, parent: Group | undefined): T {
  let out = withKey<Member, 'owner'>(x, 'owner', parent?.id);
  if (parent?.kind === 'span') {
    if (out.rate < 0) out = { ...out, rate: -out.rate };
    if ('loop' in out && out.loop === true && !isMotion(out.patch)) out = { ...out, loop: 1 };
    const anchor = out.anchor && without(without(out.anchor, 'start'), 'in');
    out = withKey(
      { ...out, start: 0 },
      'anchor',
      anchor && Object.keys(anchor).length > 0 ? anchor : undefined,
    );
  } else out = withKey(out, 'hints', undefined);
  return out as T;
}

/**
 * Why group `id` cannot become a span for what it holds, or null when it can: a span holds no owner,
 * and cannot fit a motion voice, which never ends.
 */
export function spanFault(c: Composition, id: string): string | null {
  if (c.groups?.some((x) => x.owner === id && x.kind === 'owner'))
    return 'a span cannot hold an owner';
  for (const v of c.voices) {
    if (v.owner !== id) continue;
    const fault = spanPatchFault(v.patch);
    if (fault !== null) return fault;
  }
  return null;
}

/** Each member of group `id` refitted under it, as it now is, which `spanFault` lets it hold. */
function refit(c: Composition, id: string): Composition {
  const g = c.groups?.find((x) => x.id === id);
  if (!g) return c;
  const fit = <T extends Member>(x: T) => (x.owner === id ? placedUnder(x, g) : x);
  return { ...c, voices: c.voices.map(fit), groups: c.groups?.map(fit) };
}

/** `voices` put in the order `rowsOf` gives, so they stay in cue order after the tree changes. */
function inCueOrder(c: Composition): Composition {
  const at = new Map(rowsOf(c).map((r, i) => [r.id, i]));
  const voices = [...c.voices].sort((a, b) => (at.get(a.id) ?? 0) - (at.get(b.id) ?? 0));
  return { ...c, voices };
}

let made = 0;
function freshId(c: Composition): string {
  const used = new Set([...c.voices, ...(c.groups ?? [])].map((x) => x.id));
  let id: string;
  do id = `g${++made}`;
  while (used.has(id));
  return id;
}

/** A new empty group of `kind` at the top, or `c` itself when it holds `MAX_GROUPS` already. */
export function addGroup(c: Composition, kind: Group['kind']): Composition {
  if (groupsFull(c)) return c;
  const groups = c.groups ?? [];
  const names = new Set([...c.voices, ...groups].map((x) => x.name));
  let n = groups.length + 1;
  while (names.has(`group ${n}`)) n++;
  const g: Group = {
    id: freshId(c),
    name: `group ${n}`,
    hue: ((c.voices.length + groups.length) * 67 + 31) % 360,
    start: 0,
    rate: 1,
    weight: 1,
    fade: {},
    ...(kind === 'span' ? { kind, span: {} } : { kind }),
  };
  const next = { ...c, groups: [...groups, g] };
  return anchorsFault(c, next) === null ? next : c;
}

/** Changes the host marks while preserving targets for existing anchors. */
export function setAnnounced(c: Composition, marks: Announced[]): Composition {
  const next = withKey(c, 'announced', marks.length > 0 ? marks : undefined);
  return anchorsFault(c, next) === null ? next : c;
}

/** Voice `id` removed, and its blend with the last of its voices. Refused where an anchor would break. */
export function tryDeleteVoice(c: Composition, id: string): Attempt {
  if (!c.voices.some((x) => x.id === id)) return { comp: c, refused: null };
  const voices = c.voices.filter((x) => x.id !== id);
  const next = syncBlend({ ...c, voices });
  const refused = anchorsFault(c, next);
  return refused === null ? { comp: next, refused } : { comp: c, refused };
}

/** Group `id` removed, promoting its children only where blends and anchors remain valid. */
export function tryDeleteGroup(c: Composition, id: string): Attempt {
  const g = c.groups?.find((x) => x.id === id);
  if (!g) return { comp: c, refused: null };
  const parent = c.groups?.find((x) => x.id === g.owner);
  const up = <T extends Member>(x: T) => (x.owner === id ? placedUnder(x, parent) : x);
  const groups = (c.groups ?? []).filter((x) => x.id !== id).map(up);
  const next = { ...c, voices: c.voices.map(up), groups };
  for (const v of c.voices) {
    const fault = v.owner === id ? newBlendFault(c, next, v.role) : null;
    if (fault !== null) return { comp: c, refused: fault };
  }
  const refused = anchorsFault(c, next);
  return refused === null ? { comp: inCueOrder(next), refused } : { comp: c, refused };
}

/** The composition `tryDeleteVoice` comes to: `c` itself where it refuses. */
export const deleteVoice = (c: Composition, id: string): Composition => tryDeleteVoice(c, id).comp;

/** The composition `tryDeleteGroup` comes to: `c` itself where it refuses. */
export const deleteGroup = (c: Composition, id: string): Composition => tryDeleteGroup(c, id).comp;

/**
 * Voice or group `id` moved under group `to`, or to the top for null. Refuses (returning `c`) an
 * unknown id, an owner into a span, and a move that would make a cycle.
 */
export function joinGroup(c: Composition, id: string, to: string | null): Composition {
  const target = to === null ? undefined : c.groups?.find((x) => x.id === to);
  if (to !== null && !target) return c;
  const v = c.voices.find((x) => x.id === id);
  const g = v ? undefined : c.groups?.find((x) => x.id === id);
  const self = v ?? g;
  if (!self || (self.owner ?? null) === to) return c;
  if (g && target) {
    if (g.kind === 'owner' && target.kind === 'span') return c;
    if (target.id === g.id || ancestorsOf(c, target.id).some((x) => x.id === g.id)) return c;
  }
  if (v && target?.kind === 'span' && spanPatchFault(v.patch) !== null) return c;
  const next = v
    ? syncBlend(
        { ...c, voices: c.voices.map((x) => (x.id === id ? placedUnder(x, target) : x)) },
        id,
      )
    : { ...c, groups: c.groups?.map((x) => (x.id === id ? placedUnder(x, target) : x)) };
  if (v && newBlendFault(c, next, v.role) !== null) return c;
  const ordered = inCueOrder(next);
  return anchorsFault(c, ordered) === null ? ordered : c;
}

/**
 * Group `next` in place of the one with its id, its new kind and owner judged together as the tree
 * they make. A span keeps its settings and an owner has none; a kind switch refits its members. A
 * changed `owner` moves it as `joinGroup` does. Refused where a span would hold an owner or a motion
 * voice, run back, or play a blend's voices apart, where the move would make a cycle, or where an
 * anchor would break.
 */
export function tryGroup(c: Composition, next: Group, cued?: (id: string) => boolean): Attempt {
  const refuse = (refused: string): Attempt => ({ comp: c, refused });
  const was = c.groups?.find((x) => x.id === next.id);
  if (!was) return refuse('it is no longer in the composition');
  const g: Group =
    next.kind === 'span' ? { ...next, span: next.span ?? {} } : without(next, 'span');
  if (g.kind === 'span' && g.rate < 0 && (was.kind !== 'span' || was.rate !== g.rate))
    return refuse('a span cannot run back');
  const moved = (g.owner ?? null) !== (was.owner ?? null);
  const parent = g.owner === undefined ? undefined : c.groups?.find((x) => x.id === g.owner);
  if (moved && g.owner !== undefined && !parent)
    return refuse('that group is no longer in the composition');
  if (g.kind === 'owner' && parent?.kind === 'span') return refuse('a span cannot hold an owner');
  if (
    moved &&
    parent &&
    (parent.id === g.id || ancestorsOf(c, parent.id).some((x) => x.id === g.id))
  )
    return refuse('a group cannot hold itself');
  const placed = moved ? placedUnder(g, parent) : g;
  const swapped = { ...c, groups: c.groups?.map((x) => (x.id === g.id ? placed : x)) };
  const turned = g.kind !== was.kind;
  const unfit = turned && g.kind === 'span' ? spanFault(swapped, g.id) : null;
  if (unfit !== null) return refuse(unfit);
  const fitted = turned ? refit(swapped, g.id) : swapped;
  const ordered = moved ? inCueOrder(fitted) : fitted;
  for (const v of c.voices) {
    const fault = v.owner === g.id ? newBlendFault(c, ordered, v.role) : null;
    if (fault !== null) return refuse(fault);
  }
  const broken = anchorsFault(c, ordered, cued);
  return broken === null ? { comp: ordered, refused: null } : refuse(broken);
}

/** The composition `tryGroup` comes to: `c` itself where it refuses. */
export const setGroup = (
  c: Composition,
  next: Group,
  cued?: (id: string) => boolean,
): Composition => tryGroup(c, next, cued).comp;
