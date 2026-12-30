import type { HistoryOptions } from './history.js';
import type { Mix, ProbeOptions } from './mix.js';
import type { Sent } from './patch.js';
import type { Marked } from './place.js';
import type { Ball, Finder, Handle } from './voice.js';

/**
 * Every listed mix made on the page, for a debugger. It is shared by every copy of blits loaded, so a
 * mix one copy made is listed by another. `watched()` returns it.
 *
 * @category mix
 */
export interface Registry {
  /** The mixes still alive and listed, in the order they were made. */
  entries(): Watched[];
  /** Hears each mix made and each mix closed or collected. Returns an unsubscribe. */
  on(fn: (change: RegistryChange) => void): () => void;
  /**
   * The history new mixes keep when they name none, so a debugger present before the page's mixes
   * can scrub them. It applies to a mix made from now on whose options name no history and no
   * transport and permits listing, and to a transport made from now on whose options name no
   * history. A mix on a
   * transport keeps whatever history that transport was made with. Set a store on the owning mix
   * or transport, since archive keys and cuts belong to one clock. Undefined by default.
   */
  history: (Omit<HistoryOptions, 'store'> & { store?: never }) | undefined;
}

/**
 * What `Registry.on` hears. It is a mix made, with its entry, or a mix closed or collected, by its
 * entry's {@link Watched.id | `id`}.
 *
 * @category mix
 */
export type RegistryChange = { kind: 'add'; entry: Watched } | { kind: 'gone'; id: number };

/**
 * One mix as a debugger sees it. Built by the copy of blits that made the mix, so a debugger
 * reads mixes from other releases through it alike.
 *
 * @category mix
 */
export interface Watched<I = unknown, O = unknown> {
  /** Numbers mixes in the order they were made, across copies; what a `gone` change names. */
  readonly id: number;
  /** The release of the copy that made it. */
  readonly release: string;
  readonly name: string | undefined;
  readonly mix: Mix<I, O>;
  /** What history it keeps, and whether the registry's `history` gave it; undefined for none. */
  readonly history: WatchedHistory | undefined;
  /** The earliest mix time in recorded history, or `mix.now` when no history reaches back. */
  readonly reach: number;
  /**
   * The time the mix samples at: `mix.now` rounded down onto its {@link Mix.grid | `grid`}, and
   * `mix.now` itself with none. Older copies of blits may omit this.
   */
  readonly sampled?: number;
  /**
   * The time the mix samples at when its clock reads mix time `at`: `at` rounded down onto the grid in
   * force then, which {@link Watched.read | `read`} reads at. A copy of blits older than this one
   * leaves it out.
   */
  sampledAt?(at: number): number;
  /** The kit's channel names, in kit order. */
  readonly channels: readonly string[];
  /**
   * Each channel's `kind`, in kit order. A vector channel with none is given as `vec(n)`, `n` its
   * numbers per value; any other channel with none is undefined.
   */
  readonly kinds: readonly (string | undefined)[];
  /**
   * How many numbers each position has, 1, 2 or 3, as {@link Mix.plot | `plot`} was last given them. A
   * bound is over that many axes: one its ball leaves out is 0, and one past them is not read.
   * Undefined before the mix has positions. A copy of blits older than this one leaves it out.
   */
  readonly axes?: number | undefined;
  /**
   * What a voice was cued with that its handle does not carry. Undefined for a handle not on this
   * mix.
   */
  voice(handle: Handle<I>): WatchedVoice | undefined;
  /** What to call a subject. It is the mix's `labelOf`, else a guess from the subject itself. */
  label(subject: I): string;
  /**
   * While anyone watches, the mix records what {@link Mix.probe | `probe`}, `pull`, and `drain`
   * give the host in each open frame. The next sync, seek, or held step hands those reads to `fn`
   * before moving the mix and closes that frame. A numbered seek to the current frame leaves it
   * open. If the move then throws before a new frame begins,
   * reads where the mix still stands are left out until a new frame begins. Each watcher receives
   * its own frame records. Subjects, voice handles, and event payloads retain their
   * identity. If `fn` throws, its error is thrown again on a microtask and the host and other
   * watchers continue. Returns a function that stops watching. Throws once the mix is closed,
   * which an entry kept from before can outlive. Set `selection.picked` to request pose and
   * voice weights for a subject before the frame is handed to any watcher.
   */
  watch(
    fn: (frame: WatchedFrame<I, O>) => void,
    selection?: {
      readonly picked: { readonly subject: I } | null;
      /** Optional synchronous scope around a projected read, for deferring reentrant commands. */
      capture?(read: () => void): void;
    },
  ): () => void;
  /**
   * The subjects named by its voices that have not finished, those yet to start included. It also
   * lists those the host read in the last two frames while watched.
   */
  subjects(): I[];
  /**
   * Whether the mix has met `subject`: read it through `probe` or `pull`, or holds a voice naming
   * it. A `probe` given a {@link ProbeOptions | `role`} does not count, as it keeps nothing, though
   * {@link Watched.subjects | `subjects`} lists what it read while watched. A subject read only before the mix
   * first synced is known until then, and after only if the mix reads it again or a voice reaches
   * it. Unlike `subjects`, it knows a subject the host reads without the mix being watched. A copy
   * of blits older than this one leaves it out.
   */
  knows?(subject: I): boolean;
  /**
   * One subject's pose at mix time `at`, default now. Inspection leaves the mix unchanged.
   * Before the first sync, the default is the initial pose. A dropped mix can be inspected where
   * it stopped. Earlier reads follow the rules of {@link Mix.project | `project`}, which allows
   * some stateless reads without history.
   */
  read(subject: I, at?: number): O;
  /**
   * Every mark from mix time `from` to `to`, inclusive, earliest first, as {@link Mix.marks | `marks`}
   * lists those between two host timestamps, each with its mix time. A mark ahead is listed only
   * where the clock as it now runs gets there, so one past the end of a ramp to 0 is left out.
   * One the mix played past before its clock turned back is still listed, though it is ahead of
   * `now` and the clock runs away from it: its `timestamp` is when it was passed, not one to come.
   * Where `marks` throws a `HistoryMiss`, an announced mark only the store has is left out until
   * {@link Mix.prepare | `prepare`} loads it. Empty before the first sync. A copy of blits older than
   * this one leaves it out.
   */
  marks?(from: number, to: number): WatchedMark[];
  /**
   * Takes the clock from the host. See `Hold`. Throws while another hold has it, once the mix is
   * closed, and for a mix dropped from its transport, whose clock a hold there would not move.
   */
  hold(): Hold;
  /** Whether a debugger holds this mix’s transport clock. Older copies of blits may omit this. */
  readonly held?: boolean;
  /** Whether the mix can be held once its transport clock is free. */
  readonly canHold?: boolean;
  /**
   * Whether the mix's clock moves, or comes to a call its tape recorded, as frames go by: under a hold, at
   * a `rate` above 0. A clock stopped at rate 0 can still play if it can reach a recorded call.
   * A dropped mix always reports false. One with a rate that has
   * never synced plays from its first sync. A rate the host sets under a hold counts once the hold is
   * freed. A copy of blits older than this one leaves it out.
   */
  readonly canPlay?: boolean;
  /**
   * Whether a grid written to `mix.grid` is this mix's alone: false once dropped, and while its shared
   * transport has a grid of its own, which any other throws against. Under a hold ask `Hold.canSetGrid`.
   * A copy of blits older than this one leaves it out.
   */
  readonly canSetGrid?: boolean;
}

/**
 * A mark as `Watched.marks` lists it, with where it falls on the mix clock. That clock can read one
 * mix time at several host times, and stands at another for many.
 *
 * @category mix
 */
export interface WatchedMark extends Marked {
  /** Mix time. */
  at: number;
}

/**
 * What history a watched mix keeps, as `Watched.history` reports it.
 *
 * @category mix
 */
export interface WatchedHistory {
  /** How much stays in memory, ms of mix time. */
  readonly ms: number;
  /** Whether it records a tape. */
  readonly tape: boolean;
  /** Whether the registry's {@link Registry.history | `history`} gave it. */
  readonly added: boolean;
}

/**
 * What a voice was cued with that its handle does not carry. `Watched.voice` reports it.
 *
 * @category mix
 */
export interface WatchedVoice {
  readonly name: string | undefined;
  readonly tags: readonly string[];
  readonly track: string | undefined;
  /**
   * What it is bounded to, by `within` or an `around` weight. It is a ball, read live, or the
   * host's finder; undefined for none.
   */
  readonly within: Readonly<Ball> | Finder | undefined;
}

/**
 * What the host read in one frame.
 *
 * @category mix
 */
export interface WatchedFrame<I, O> {
  seq: number;
  /** The sample time of the first recorded read in this visit. */
  now: number;
  /**
   * Host time: the host's timestamp at its last sync by the frame. A frame a {@link Hold}'s own `step` or
   * `seek` made reports it too, never the hold's clock, which {@link Mix.timestamp | `Mix.timestamp`} reads.
   */
  timestamp: number;
  /** Each probe, in order, with a copy of the pose it returned. */
  probed: Probed<I, O>[];
  /** Each pull, with copies of the columns it wrote. */
  pulled: Pulled<I>[];
  /** What `drain` handed the host. */
  sent: Sent<I, unknown>[];
  voices: Handle<I>[];
  /** Captures for requested subjects. Older copies of blits may omit them. */
  observed?: Map<
    I,
    {
      sampled: number;
      weights: Record<number, number>;
      /** A pose filled in by the engine where the host did not read every channel. */
      pose?: Cloned<O>;
    }
  >;
}

/**
 * One probe a watched frame recorded.
 *
 * @category mix
 */
export interface Probed<I, O> {
  subject: I;
  /**
   * A copy of the pose the probe returned. Later writes to shared memory still show in the copy
   * through a copied `SharedArrayBuffer` or view over one. What cannot be copied, as a function, is
   * the host's own value, and a channel value that is a class instance normally comes back without
   * its class: see {@link Cloned}.
   */
  pose: Cloned<O>;
  /** The role it asked for alone, as {@link ProbeOptions | `role`} gives it; absent for a probe of the whole pose. */
  role?: string;
  /**
   * Its place among the frame's reads, which {@link WatchedFrame.probed | `probed`} and
   * {@link WatchedFrame.pulled | `pulled`} number together. Older copies of blits may omit this.
   */
  order?: number;
  /** The mix time sampled by this read. Older copies of blits may omit this. */
  sampled?: number;
}

type MayBeCallable<T> = 0 extends 1 & T
  ? false
  : [Extract<T, (...args: never[]) => unknown>] extends [never]
    ? false
    : true;

/**
 * A debugger's copy of a `T`. Arrays, typed arrays, dates, maps, and sets keep their kind, and a plain
 * record or array keeps its enumerable symbol keys. A value that cannot be copied, as a function, is
 * kept as it is, and a field whose getter throws is left out. A `SharedArrayBuffer` or a view over
 * one is copied as an object and shares the same bytes, as with `structuredClone`.
 *
 * A class instance is copied as `structuredClone` copies it, to its own fields without its class, or
 * kept as it is where `structuredClone` refuses it. So a callable field may be absent: a function a
 * record holds is kept, and a method of a class is lost, which the type cannot tell apart. Nor can it
 * tell a getter a class defines from a field: one is typed here, but absent from the copy. An
 * Error is copied as a native Error without fields its subclass adds.
 *
 * @category mix
 */
export type Cloned<T> = T extends
  | ((...args: never[]) => unknown)
  | (abstract new (
      ...args: never[]
    ) => unknown)
  ? T
  : T extends Map<infer K, infer V>
    ? Map<Cloned<K>, Cloned<V>>
    : T extends ReadonlyMap<infer K, infer V>
      ? ReadonlyMap<Cloned<K>, Cloned<V>>
      : T extends Set<infer V>
        ? Set<Cloned<V>>
        : T extends ReadonlySet<infer V>
          ? ReadonlySet<Cloned<V>>
          : T extends ArrayBufferView
            ? T extends DataView
              ? DataView
              : T extends { readonly [Symbol.toStringTag]: infer K }
                ? Extract<
                    | Int8Array
                    | Uint8Array
                    | Uint8ClampedArray
                    | Int16Array
                    | Uint16Array
                    | Int32Array
                    | Uint32Array
                    | Float32Array
                    | Float64Array
                    | BigInt64Array
                    | BigUint64Array,
                    { readonly [Symbol.toStringTag]: K }
                  > extends infer V
                  ? [V] extends [never]
                    ? T
                    : V
                  : never
                : T
            : T extends Date
              ? Date
              : T extends RegExp
                ? RegExp
                : T extends ArrayBuffer
                  ? ArrayBuffer
                  : T extends SharedArrayBuffer
                    ? SharedArrayBuffer
                    : (
                          T extends Error
                            ? 'stack' extends keyof T
                              ? true
                              : false
                            : false
                        ) extends true
                      ? Error
                      : T extends readonly unknown[]
                        ? { [K in keyof T]: Cloned<T[K]> }
                        : T extends object
                          ? {
                              [K in keyof T as MayBeCallable<T[K]> extends true
                                ? never
                                : K]: Cloned<T[K]>;
                            } & {
                              [K in keyof T as MayBeCallable<T[K]> extends true ? K : never]?:
                                | Cloned<T[K]>
                                | undefined;
                            }
                          : T;

/**
 * One pull a watched frame recorded.
 *
 * @category mix
 */
export interface Pulled<I> {
  subjects: I[];
  /**
   * Copies of the columns it wrote, by channel. Each has the channel's own values, even where the
   * host gave two channels arrays that overlap, which keep only what was written last. A channel
   * the host pulled no array for is absent.
   */
  columns: { [channel: string]: Float64Array | undefined };
  /** Numbers per subject in each column. Older copies of blits may omit this. */
  axes?: { [channel: string]: number | undefined };
  /**
   * Whether each channel's value in a pose is an array, which one number wide the column cannot say.
   * Older copies of blits may omit this.
   */
  arrays?: { [channel: string]: boolean | undefined };
  /** Its place among the frame's reads, as {@link Probed.order | `Probed.order`} numbers them. */
  order?: number;
  /** The mix time sampled by this read. Older copies of blits may omit this. */
  sampled?: number;
}

/**
 * A mix's clock in a debugger's hands, and every mix's on the same transport. The host's {@link Mix.sync | `sync`}
 * still begins each frame, but the frame's gap counts at `rate`, so the mix moves at `rate` times
 * its own rate. Host changes to that clock wait for `free`: {@link Mix.seek | `seek`},
 * {@link Mix.rate | `rate`}, {@link Mix.ramp | `ramp`}, and {@link Mix.rebase | `rebase`}.
 * For a shared transport, the host makes those calls on the transport itself.
 * Nothing done through a hold is recorded on the tape or in the mix's rate, and each change wakes
 * a host sleeping on {@link Mix.inert | `inert`}.
 *
 * @category mix
 */
export interface Hold {
  /**
   * Mixes on the clock. Their timestamps and the host times of marks and bookings follow the
   * hold's clock, which stands still at rate 0. Freeing it rebases to the host.
   */
  readonly mixes: Mix<unknown, unknown>[];
  /** The mix clock. */
  readonly now: number;
  /** The earliest mix time `seek` reaches. It is `now` without history and a tape. */
  readonly reach: number;
  /** How much of each of the host's frames the held mix plays; 0 pauses it. Starts at 0. */
  rate: number;
  /**
   * Moves the mixes to mix time `to`, back within `reach` or ahead, or to the frame `{ frame }`
   * names, as `Mix.seek` takes it.
   */
  seek(to: number | { readonly frame: number }): void;
  /**
   * Plays the mixes `ms` of mix time further on. A step that moves the clock counts as one watched
   * frame unless a callback begins another. The engine can play several frames along the way, so
   * `seq` can advance by more than one. With a tape it can seek forward when the underlying clock
   * cannot advance that far, as when its own rate is 0.
   */
  step(ms: number): void;
  /**
   * Whether the held clock can make `step(ms)`. False once freed or for an invalid `ms`. A step of
   * 0 goes nowhere and can be made even before the first sync. For positive `ms`, false before the
   * first sync or without a tape where the mix's own clock, at its rate or down its ramp to 0,
   * stops short of `ms` on. It does not ask whether a step may be made from here: one inside a read
   * or a {@link Mix.call | `Mix.call`} is refused whatever this says. A copy of blits older than this one
   * leaves it out.
   */
  canStep?(ms: number): boolean;
  /**
   * The held transport's grid, as `Transport.grid` reads it. Written here, it is set at once, as
   * the hold's own seek is, and kept off the tape; the host's grid writes wait for `free`.
   * Older copies of blits may omit this. Check `'grid' in hold` before writing it.
   */
  grid?: number;
  /**
   * Sets the grid of `mix` alone, one of `mixes`, at once and off the tape as writing `grid` does.
   * With no `mix`, or on a transport with a grid of its own, it sets the transport's. Older copies of blits may omit this.
   */
  setGrid?<I, O, H>(grid: number, mix?: Mix<I, O, H>): void;
  /**
   * Whether `setGrid(grid, mix)` sets the grid `mix` reads by, to any grid, and no other mix's. False once freed, for a
   * mix not on the clock, and on a transport with a grid of its own that other mixes share. A copy of
   * blits older than this one leaves it out.
   */
  canSetGrid?<I, O, H>(mix: Mix<I, O, H>): boolean;
  /**
   * Gives the clock back to the host. The host's next sync carries on from where the hold left the
   * mix, and its clock calls made meanwhile are made, in order. A call made while the tape holds
   * later calls acts on the mix but is not recorded, so those calls still play. A seek to a frame
   * the hold's own seek let go goes to that frame's mix time instead.
   */
  free(): void;
}
