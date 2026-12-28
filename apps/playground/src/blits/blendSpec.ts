import { blendBy, type Composition, type Expr, type Voice } from './composition';
import { sameJson } from './same';

/**
 * What `mix.blend` takes once for all its voices, so every member of a blend holds the same value.
 * A member keeps its own `id`, `hue`, and the `patch`, `name`, `tags`, and `hits` blits lets a
 * `BlendMember` carry; its `weight` is the blend's signal's. `marks` is shared since a member has none.
 */
export const SHARED = [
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

/** The blend voice `v` is a member of, if its role is one. */
export function blendOf(c: Composition, v: Pick<Voice, 'role'>): Blend | undefined {
  const by = blendBy(c, v.role);
  if (v.role === undefined || by === undefined) return undefined;
  return { role: v.role, by, members: c.voices.filter((x) => x.role === v.role) };
}

/** The first shared field `v` holds differently from `lead`, or null when it matches. */
export function strayOf(lead: Voice, v: Voice): (typeof SHARED)[number] | null {
  return SHARED.find((k) => !sameJson(lead[k], v[k])) ?? null;
}
