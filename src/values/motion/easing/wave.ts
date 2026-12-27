import { inheritedKey } from '../../../engine/fold/channels.js';
import { refuse } from '../../../refuse.js';
import type { Channel, Patch, PatchKit } from '../../../types.js';
import { checkDuration, keptKit, ownNamed, patch, put } from '../patch.js';

/**
 * The shape of one cycle of a `wave`.
 *
 * @category patch
 */
export type WaveShape = 'sine' | 'triangle' | 'saw' | 'square';

/**
 * What `wave` takes besides its duration.
 *
 * @category patch
 */
export interface WaveOptions<O> {
  /** The wave's form: 'sine', 'triangle', 'saw' or 'square'. Default 'sine'. */
  shape?: WaveShape;
  /** Whole or fractional cycles per pass of the patch's duration. Default 1. */
  cycles?: number;
  /** Where in its cycle the wave starts, 0..1. Default 0. */
  phase?: number;
  /** Peak swing per channel, either side of the channel's rest. Defined entries are the patch's writes,
   *  and only a channel that can hold any number can take one: a wave writes every number between its
   *  peaks. No kit has a channel named by a symbol. */
  depth: {
    // Every key is kept, the unusable ones as `never`: a map left with no keys would take any. The
    // `as` keeps O from being inferred from the depths, so a wave written in a cue takes the mix's.
    [K in keyof O as K]?: K extends symbol
      ? never
      : NonNullable<O[K]> extends number
        ? [number] extends [O[K]]
          ? number | undefined
          : never
        : never;
  };
  /** The channels this wave was written against, which `cue` checks a mix's kit against. Each
   *  channel swings around its rest here, so a `mul` channel pulses around 1; without it, around 0. */
  kit?: PatchKit<O>;
}

/**
 * The unit wave's value at `x` cycles, from -1 to 1. It starts at 0 and rises (square: +1 for the
 * first half).
 *
 * @category patch
 */
export function waveAt(shape: WaveShape, x: number): number {
  const u = x - Math.floor(x);
  switch (shape) {
    case 'sine':
      return Math.sin(2 * Math.PI * u);
    case 'triangle':
      return u < 0.25 ? 4 * u : u < 0.75 ? 2 - 4 * u : 4 * u - 4;
    case 'saw':
      return u < 0.5 ? 2 * u : 2 * u - 2;
    case 'square':
      return u < 0.5 ? 1 : -1;
  }
}

/** A wave's options worked out once: what each call of `at` reads. */
export interface WavePlan {
  shape: WaveShape;
  cycles: number;
  start: number;
  writes: string[];
  depths: number[];
  rests: number[];
  /** Per write, the channel its rest was taken from, where the wave's kit has one. */
  channels: (Channel<unknown> | undefined)[];
}

/** A wave's options as a patch carries them. */
type Taken<O> = NonNullable<Patch<unknown, O>['wave']>;

/**
 * Where in its cycle a wave is at `phase`, in cycles, for `waveAt` to wrap. Travel run backward wraps
 * before the start is added, as the GPU's does: the start less a little rounds to the wrong side of
 * a jump. Travel run forward is only added to, which rounds to where a trace places the jump.
 */
export function cycleAt(plan: WavePlan, phase: number): number {
  const travel = phase * plan.cycles;
  return (travel < 0 ? travel - Math.floor(travel) : travel) + plan.start;
}

/** Each patch's plan, by the patch: two that share one options object each read it for themselves. */
const plans = new WeakMap<object, WavePlan>();

/** Refuses a depth the wave would leave out: one for a symbol, or one its map only inherits. */
function checkNames(depth: object): void {
  for (const key of Object.getOwnPropertySymbols(depth))
    if (depth[key as never] !== undefined)
      throw new TypeError(`blits: a wave cannot swing a symbol channel, got ${String(key)}`);
  const inherited = inheritedKey(depth);
  if (inherited !== undefined)
    throw new TypeError(`blits: wave depth.${String(inherited)} must be an own property`);
}

/**
 * A wave's options as `wave` was given them or a copy of a patch carries them, each read by name
 * once, checked, and copied, and the plan they make.
 */
function taken<O>(given: Taken<O> | WaveOptions<O>): { opts: Taken<O>; plan: WavePlan } {
  const { shape, cycles, phase, depth: depths, kit: channelsGiven } = given;
  const start = phase ?? 0;
  if (cycles !== undefined && !Number.isFinite(cycles)) refuse('wave', 'cycles', 'finite', cycles);
  if (!(start >= 0 && start <= 1)) refuse('wave', 'phase', 'from 0 to 1', phase);
  checkNames(depths);
  const depth = Object.freeze(ownNamed(depths));
  const entries = Object.entries(depth as Record<string, number | undefined>).filter(
    (entry): entry is [string, number] => entry[1] !== undefined,
  );
  for (const [channel, d] of entries)
    if (!Number.isFinite(d)) refuse('wave', `depth.${channel}`, 'finite', d);
  const writes = entries.map(([channel]) => channel);
  const kit = keptKit(channelsGiven as PatchKit<O> | undefined);
  const channels = writes.map((c) =>
    kit !== undefined && Object.hasOwn(kit, c)
      ? (kit as Record<string, Channel<unknown>>)[c]
      : undefined,
  );
  return {
    opts: Object.freeze({
      ...(shape !== undefined && { shape }),
      ...(cycles !== undefined && { cycles }),
      ...(phase !== undefined && { phase }),
      depth,
      ...(kit !== undefined && { kit }),
    }),
    plan: {
      shape: shape ?? 'sine',
      cycles: cycles ?? 1,
      start,
      writes,
      depths: entries.map(([, d]) => d),
      rests: channels.map((c) => (typeof c?.rest === 'number' ? c.rest : 0)),
      channels,
    },
  };
}

/** The plan of a patch `wave` made, read from its options on first ask, or undefined for any other patch. */
export function wavePlanOf(patch: object): WavePlan | undefined {
  const held = plans.get(patch);
  if (held !== undefined) return held;
  const opts = (patch as { wave?: Taken<unknown> }).wave;
  if (opts == null) return undefined;
  const holder = holderOf(patch);
  const plan = plans.get(holder) ?? taken(opts).plan;
  plans.set(holder, plan);
  plans.set(patch, plan);
  return plan;
}

/** The object whose own field is `patch.wave`: another patch, where this one is made over it. */
function holderOf(patch: object): object {
  for (let o: object | null = patch; o !== null; o = Object.getPrototypeOf(o)) {
    const field = Object.getOwnPropertyDescriptor(o, 'wave');
    // A getter on a class answers for each patch made of it.
    if (field !== undefined) return 'value' in field ? o : patch;
  }
  return patch;
}

/**
 * A patch that swings each channel {@link WaveOptions.depth | `depth`} names back and forth around its rest, `cycles` times per
 * `duration` (default once): a bob, a sway or a pulse. Loop the voice to keep it going.
 *
 * @category patch
 */
export function wave<I, O>(duration: number, options: WaveOptions<O>): Patch<I, O, void> {
  checkDuration('wave', duration);
  // Frozen, so what the patch says of itself stays what it plays.
  const { opts, plan: own } = taken(options);
  const made = patch<I, O, void>(
    duration,
    // A copy of the patch carries this `at` with a `wave` of its own, which it is read by.
    function at(this: Patch<I, O, void>, phase) {
      const plan = this?.wave == null || this.wave === opts ? own : (wavePlanOf(this) as WavePlan);
      const unit = waveAt(plan.shape, cycleAt(plan, phase));
      const out: Record<string, number> = {};
      for (let i = 0; i < plan.writes.length; i++)
        put(
          out,
          plan.writes[i] as string,
          (plan.rests[i] as number) + (plan.depths[i] as number) * unit,
        );
      return out as Partial<O>;
    },
    { writes: own.writes as Patch<I, O>['writes'][number][] },
  );
  const p: Patch<I, O, void> = { ...made, kit: opts.kit, wave: opts };
  plans.set(p, own);
  return p;
}
