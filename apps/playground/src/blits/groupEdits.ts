import { losesAnchor, waitsOnSelfIn } from './anchor';
import { introducesBlendFault, syncBlend } from './blend';
import { type Composition, type Group, isMotion, spanPatchFault, type Voice } from './composition';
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

/** Each member of group `id` refitted under it, as it now is; null when a span cannot hold them. */
function refit(c: Composition, id: string): Composition | null {
  const g = c.groups?.find((x) => x.id === id);
  if (!g) return c;
  if (g.kind === 'span' && spanFault(c, id) !== null) return null;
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
    kind,
    start: 0,
    rate: 1,
    weight: 1,
    fade: {},
    ...(kind === 'span' ? { span: {} } : {}),
  };
  const next = { ...c, groups: [...groups, g] };
  return losesAnchor(c, next) || waitsOnSelfIn(c, next) ? c : next;
}

/** Group `id` removed; what it held moves up to its parent. */
export function deleteGroup(c: Composition, id: string): Composition {
  const g = c.groups?.find((x) => x.id === id);
  if (!g) return c;
  const parent = c.groups?.find((x) => x.id === g.owner);
  const up = <T extends Member>(x: T) => (x.owner === id ? placedUnder(x, parent) : x);
  const groups = (c.groups ?? []).filter((x) => x.id !== id).map(up);
  const next = { ...c, voices: c.voices.map(up), groups };
  return losesAnchor(c, next) || waitsOnSelfIn(c, next) ? c : inCueOrder(next);
}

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
  if (v && introducesBlendFault(c, next, v.role)) return c;
  const ordered = inCueOrder(next);
  return losesAnchor(c, ordered) || waitsOnSelfIn(c, ordered) ? c : ordered;
}

/**
 * Group `next` in place of the one with its id, its new kind and owner judged together as the tree
 * they make. A span keeps its settings and an owner has none; a kind switch refits its members. A
 * changed `owner` moves it as `joinGroup` does. Refused (returning `c`) where a span would hold an
 * owner or a motion voice or run back, or where the move would make a cycle.
 */
export function setGroup(c: Composition, next: Group, cued?: (id: string) => boolean): Composition {
  const was = c.groups?.find((x) => x.id === next.id);
  if (!was) return c;
  const g: Group =
    next.kind === 'span' ? { ...next, span: next.span ?? {} } : without(next, 'span');
  if (g.kind === 'span' && g.rate < 0 && (was.kind !== 'span' || was.rate !== g.rate)) return c;
  const moved = (g.owner ?? null) !== (was.owner ?? null);
  const parent = g.owner === undefined ? undefined : c.groups?.find((x) => x.id === g.owner);
  if (moved && g.owner !== undefined && !parent) return c;
  if (g.kind === 'owner' && parent?.kind === 'span') return c;
  if (
    moved &&
    parent &&
    (parent.id === g.id || ancestorsOf(c, parent.id).some((x) => x.id === g.id))
  )
    return c;
  const placed = moved ? placedUnder(g, parent) : g;
  const swapped = { ...c, groups: c.groups?.map((x) => (x.id === g.id ? placed : x)) };
  const fitted = g.kind === was.kind ? swapped : refit(swapped, g.id);
  if (fitted === null) return c;
  const ordered = moved ? inCueOrder(fitted) : fitted;
  if (c.voices.some((v) => v.owner === g.id && introducesBlendFault(c, ordered, v.role))) return c;
  return losesAnchor(c, ordered) || waitsOnSelfIn(c, ordered, cued) ? c : ordered;
}
