import { losesAnchor, waitsOnSelfIn } from './anchor';
import {
  type Composition,
  type Expr,
  inPass,
  periodOf,
  spanPatchFault,
  type Voice,
} from './composition';
import { sameJson } from './same';

/**
 * What `mix.blend` takes once for all its voices, so every member of a blend holds the same value.
 * A member keeps its own `id`, `hue`, and the `patch`, `name`, `tags`, and `hits` blits lets a
 * `BlendMember` carry; its `weight` is the blend's signal's. `marks` is shared since a member has none.
 */
const SHARED = [
  'start',
  'rate',
  'seek',
  'stepMs',
  'catchUp',
  'loop',
  'stagger',
  'target',
  'freeze',
  'fade',
  'from',
  'anchor',
  'owner',
  'hints',
  'score',
  'marks',
] as const satisfies readonly (keyof Voice)[];

export interface Blend {
  role: string;
  by: Expr;
  /** In cue order; the first one's fields are the spec `mix.blend` is given. */
  members: Voice[];
}

/** The signal role `role` is blended by, if it is blended; never one `Object` lends every object. */
export const blendBy = (c: Composition, role: string | undefined): Expr | undefined =>
  role !== undefined && c.blends !== undefined && Object.hasOwn(c.blends, role)
    ? c.blends[role]
    : undefined;

/** The blend voice `v` is a member of, if its role is one. */
export function blendOf(c: Composition, v: Pick<Voice, 'role'>): Blend | undefined {
  const by = blendBy(c, v.role);
  if (v.role === undefined || by === undefined) return undefined;
  return { role: v.role, by, members: c.voices.filter((x) => x.role === v.role) };
}

/** Where member `i` of `n` is the whole blend: its signal's value there. */
export const stopOf = (i: number, n: number) => (n > 1 ? i / (n - 1) : 0);

const gcd = (a: number, b: number): number => (b === 0 ? a : gcd(b, a % b));

/**
 * Where member `i` of `n` is the whole blend, in words. The stop is exact, a fraction where two
 * decimals would round it, so it can be typed into the signal as it reads.
 */
export function stopText(i: number, n: number): string {
  if (n === 1) return 'the only voice: always full';
  const at = stopOf(i, n);
  const by = gcd(i, n - 1);
  const exact = Number(at.toFixed(2)) === at ? `${at}` : `${i / by}/${(n - 1) / by}`;
  return `stop ${i + 1} of ${n}: full at ${exact}`;
}

/** The first shared field `v` holds differently from `lead`, or null when it matches. */
export function strayOf(lead: Voice, v: Voice): (typeof SHARED)[number] | null {
  return SHARED.find((k) => !sameJson(lead[k], v[k])) ?? null;
}

const follow = (v: Voice, lead: Voice): Voice => {
  if (strayOf(lead, v) === null) return v;
  const next: Record<string, unknown> = { ...v };
  for (const k of SHARED) {
    if (lead[k] === undefined) delete next[k];
    else next[k] = lead[k];
  }
  return next as unknown as Voice;
};

/** `c` with every blend's members holding voice `from`'s shared fields, and no blend left without voices. */
export function syncBlend(c: Composition, from?: string): Composition {
  const lead = c.voices.find((v) => v.id === from);
  const blend = lead && blendOf(c, lead);
  let voices = c.voices;
  if (lead && blend) {
    const next = voices.map((v) => (v.role === lead.role ? follow(v, lead) : v));
    if (next.some((v, i) => v !== voices[i])) voices = next;
  }
  const roles = new Set(voices.map((v) => v.role));
  const kept = Object.entries(c.blends ?? {}).filter(([role]) => roles.has(role));
  const had = c.blends === undefined ? 0 : Object.keys(c.blends).length;
  const emptied = c.blends !== undefined && kept.length === 0;
  if (voices === c.voices && had === kept.length && !emptied) return c;
  const { blends: _, ...rest } = c;
  return { ...rest, voices, ...(kept.length > 0 ? { blends: Object.fromEntries(kept) } : {}) };
}

/** Why this role cannot take a first voice's current-value capture as a shared option. */
function blendFromFault(c: Composition, role: string | undefined): string | null {
  const members = c.voices.filter((voice) => voice.role === role);
  return members[0]?.from === 'current' && members.some((v) => v.patch.kind !== 'keys')
    ? "every blend member needs a keys patch to use from: 'current'"
    : null;
}

/** A shared mark must fit the shortest finite pass in the blend. */
export function blendMarkPass(members: readonly Voice[]): number | undefined {
  let min = Number.POSITIVE_INFINITY;
  for (const member of members) {
    const pass = periodOf(member.patch);
    if (pass !== undefined && pass > 0 && pass < min) min = pass;
  }
  return Number.isFinite(min) ? min : undefined;
}

function blendMarkFault(c: Composition, role: string | undefined): string | null {
  const members = c.voices.filter((voice) => voice.role === role);
  const pass = blendMarkPass(members);
  const marks = members[0]?.marks ?? {};
  return Object.values(marks).some((at) => !inPass(at, pass))
    ? `shared marks must fit every member's pass (shortest: ${pass} ms)`
    : null;
}

function blendSpanFault(c: Composition, role: string | undefined): string | null {
  const members = c.voices.filter((v) => v.role === role);
  const owner = c.groups?.find((g) => g.id === members[0]?.owner);
  if (owner?.kind !== 'span') return null;
  if (owner.span?.order !== 'together')
    return 'a span must play its children together to hold a blend';
  for (const member of members) {
    if (member.rate < 0) return 'a span cannot cue a blend backward';
    const fault = spanPatchFault(member.patch);
    if (fault !== null) return fault;
  }
  return null;
}

const blendFaults = [blendFromFault, blendMarkFault, blendSpanFault];

export function blendActivationFault(c: Composition, role: string | undefined): string | null {
  if (role === undefined) return null;
  const next = withBlendSignal(c, role, { code: '0' });
  for (const check of blendFaults) {
    const fault = check(next, role);
    if (fault !== null) return fault;
  }
  if (waitsOnSelfIn(c, next)) return 'a voice would wait on its own mark';
  return losesAnchor(c, next) ? 'a voice would lose an anchor target' : null;
}

/** Whether a blend edit introduces a shared option that one of its patches cannot play. */
export function introducesBlendFault(
  before: Composition,
  next: Composition,
  role: string | undefined,
): boolean {
  if (blendBy(next, role) === undefined) return false;
  const hadBlend = blendBy(before, role) !== undefined;
  return blendFaults.some(
    (fault) => fault(next, role) !== null && (!hadBlend || fault(before, role) === null),
  );
}

/** Role `role` blended by `by`, its voices taking the first one's shared fields; undefined unblends it. */
export function setBlend(c: Composition, role: string, by: Expr | undefined): Composition {
  if (by !== undefined && blendBy(c, role) === undefined && blendActivationFault(c, role) !== null)
    return c;
  const synced = withBlendSignal(c, role, by);
  return losesAnchor(c, synced) || waitsOnSelfIn(c, synced) ? c : synced;
}

function withBlendSignal(c: Composition, role: string, by: Expr | undefined): Composition {
  // Built from entries, so a role such as `__proto__` is a key of its own, not the prototype.
  const blends = Object.fromEntries([
    ...Object.entries(c.blends ?? {}).filter(([r]) => r !== role),
    ...(by === undefined ? [] : [[role, by] as const]),
  ]);
  const lead = c.voices.find((v) => v.role === role);
  return syncBlend({ ...c, blends }, lead?.id);
}

/**
 * `c` with voice `next` in place of the one it edits. A blend it is in follows the edit; one it
 * has just joined gives it the fields its voices already share.
 */
export function withVoice(
  c: Composition,
  next: Voice,
  cued?: (id: string) => boolean,
): Composition {
  const was = c.voices.find((v) => v.id === next.id);
  const placed = { ...c, voices: c.voices.map((v) => (v.id === next.id ? next : v)) };
  const joined = was?.role !== next.role;
  const lead = joined ? placed.voices.find((v) => v.role === next.role && v.id !== next.id) : next;
  const synced = syncBlend(placed, (lead ?? next).id);
  if (introducesBlendFault(c, synced, next.role)) return c;
  if (
    (blendBy(synced, next.role) !== undefined || blendBy(c, was?.role) !== undefined) &&
    (losesAnchor(c, synced) || waitsOnSelfIn(c, synced, cued))
  )
    return c;
  return synced;
}
