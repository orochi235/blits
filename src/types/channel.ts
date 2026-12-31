/**
 * One value a subject has, such as `x`, `scale`, or `color`, and the arithmetic for it: how two
 * voices' contributions to it combine, where it rests when nothing plays, and how a weight below 1
 * fades a contribution. `sum`, `mul`, `color`, and the rest make one.
 *
 * @category channel
 */
export interface Channel<V> {
  /**
   * Names this channel's arithmetic. A patch written against one channel can then be checked
   * against another of the same name. Two channels of one kind must fold identically; the stock
   * ones set it, as `'sum'` or `'vec(3, sum)'`. Absent, a channel matches only itself.
   */
  kind?: string;
  /**
   * The range a numeric value means anything in, such as 0..1 for an opacity. The mix clamps the
   * folded value to it, axis by axis for an array, so neither stacked voices nor a retarget that
   * carries speed can push it out; overshoot stops flat at the bound.
   */
  bounds?: readonly [min: number, max: number];
  /**
   * The value that changes nothing when folded in, such as 0 for `sum` or 1 for `mul`. Absent means
   * the channel contributes without an initial value. Its merge determines how later
   * contributions combine with the first.
   */
  rest?: V;
  /** Stored array length. Declare this when packing a custom array channel without a rest. */
  width?: number;
  /** Whether a folded value equals its rest. Defaults to the built-in rest comparison. */
  equals?(value: V, rest: V): boolean;
  /**
   * Makes an owned, bounded array value when a numeric element exceeds the bounds.
   * A channel that freezes its copies and tracks metadata by identity can preserve it here.
   */
  clamp?(value: V, bounds: readonly [min: number, max: number]): V;
  /** Fold two contributions into one. */
  merge(a: V, b: V): V;
  /** Fade toward `rest` by weight 0..1. Required when `rest` is set; absent otherwise. */
  scale?(v: V, w: number): V;
  /** Interpolate, for retargeting, for blending alternatives, and for folding a role. */
  lerp(a: V, b: V, u: number): V;
  /**
   * Folds a weighted contribution into `into` in place for a channel with a rest. It computes
   * `merge(into, scale(v, w))`, written into `into` and returned, so a channel whose values are
   * objects need not allocate per contribution. The mix only hands it a value it made.
   */
  fold?(into: V, v: V, w: number): V;
  /**
   * A fresh copy of `v`. Optional. The mix makes one of `rest` for `fold` to write into, and one of
   * each contribution or `merge` result a pose is given, which it never writes into except to clamp
   * an array that isn't frozen. Supply `clamp` when bounded, frozen arrays carry identity metadata.
   * Without a copier the mix copies arrays, typed arrays and plain objects
   * itself, and every pose uses any other object, such as a class instance, as-is. Samples kept for velocity, retargets and history don't ask for
   * it: they copy what the mix can copy itself and keep the rest by reference. A channel that mutates such values in place needs `copy`.
   * Without it, `cue` refuses a channel that has `fold` and a `rest` the mix cannot copy itself,
   * such as a class instance or a function.
   */
  copy?(v: V): V;
}

declare const replacement: unique symbol;
declare const omissible: unique symbol;
declare const storedWidth: unique symbol;

/** @internal A channel maker guarantees its result carries a stored width. */
export type StoredWidth = { readonly [storedWidth]: true };

/**
 * A channel known to have a rest, so a pose always holds its value: what {@link Kit} asks of every field the pose promises.
 * `sum`, `mul`, `color()` and the other stock makers with a rest return one. Annotate a channel of your own with it, or leave
 * the annotation off; `Channel<V>` says nothing about whether it has a rest.
 *
 * @category channel
 */
export type Resting<V> = Channel<V> & { readonly rest: V };

/**
 * A channel that can omit its field when no voice writes it.
 *
 * @category channel
 */
export type Omissible<V> = Channel<V> & { readonly [omissible]: true };

/**
 * A replacement channel returned by `last`. It may be omitted and declares no stored vector width.
 *
 * @category channel
 */
export type Replacement<V> = Omissible<V> & { readonly [replacement]: true };

/**
 * What a kit asks of a channel past {@link Channel}: that its `merge` takes every value the pose can
 * hold there. `Channel` alone lets `Channel<number>` stand for `number | string`, as TypeScript
 * compares a method's parameters both ways. A list is let off, since `vec(3, sum())` gives a
 * channel of triples for a pose of `number[]`.
 *
 * @category channel
 */
export type Merges<V> = [V] extends [readonly unknown[]]
  ? unknown
  : { readonly merge: (a: V, b: V) => V };

/**
 * Every channel a mix's subjects have, by name: the shape of a pose, with each value's arithmetic.
 * Make one with `kit`. Each channel has to take every value the pose can hold: `sum()` is refused
 * for a `number | string`. A field the pose always holds takes only a channel with a rest, a
 * {@link Resting}; one with none, as `last()` or `mean()`, needs its field optional, or typed to
 * take `undefined`.
 *
 * @category channel
 */
export type Kit<O> = {
  readonly [K in keyof O]-?: K extends symbol
    ? never
    : Record<never, never> extends Pick<O, K>
      ? Channel<Exclude<O[K], undefined>> & Merges<Exclude<O[K], undefined>>
      : undefined extends O[K]
        ? Channel<Exclude<O[K], undefined>> & Merges<Exclude<O[K], undefined>>
        : Resting<O[K]> & Merges<O[K]>;
};

/**
 * The channels a patch was written against. A patch may write fewer values than a channel takes, so
 * its channels are not held to {@link Merges}.
 *
 * @category channel
 */
export type PatchKit<O> = {
  readonly [K in keyof O]?: K extends symbol
    ? never
    : Record<never, never> extends Pick<O, K>
      ? Channel<Exclude<O[K], undefined>>
      : Channel<Exclude<O[K], undefined>> &
          ({ readonly [omissible]?: never } | { readonly rest: Exclude<O[K], undefined> });
};
