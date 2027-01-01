import type { Fit, Order, Strength } from '../engine/time/fit.js';
import type { Described } from './history.js';
import type { Doubt } from './mix.js';
import type { Motion, Value } from './motion.js';
import type { Easing, PatchFor, Signal } from './patch.js';
import type { Anchor, Hit, Placement } from './place.js';

/**
 * A voice's own ramps in and out, in ms, and the curve both take.
 *
 * @category blending
 */
export interface FadeSpec {
  in?: number;
  out?: number;
  ease?: Easing;
}

/**
 * How a span's child may give way so the span keeps its budget. A child is a voice, a span, or an arc with a finite hold
 * held by a span, and the span's fit reads this. Anything it does not allow, it will not do. Read only under a span.
 *
 * @category score
 */
export interface SpanHints {
  /** How many times faster than its own rate it may play. Default 1, no faster. */
  faster?: number;
  /** How many times slower than its own rate it may play. Default 1, no slower. */
  slower?: number;
  /** Whether it may start before the one before it ends, even where the span's order would not. */
  overlap?: boolean;
  /** Whether it may jump to its end instead of playing. An arc or span is never skipped. */
  ballast?: boolean;
  /** How hard its own length holds against the span's budget. Default `weak`. */
  priority?: Strength;
  /**
   * The soonest it may start, as a time on the span's clock or an anchor. The fit never places it
   * sooner during play, and under `queue` or `stagger` the children after it are laid out from where it starts. An instant spill
   * can jump to the end immediately when the earliest time lies outside the remaining budget. One already past when it is
   * cued places it there, partway through. One whose anchor has no answer yet waits, and under `queue` or
   * `stagger` so does every child after it. Its span waits with it, past the budget too, until the
   * anchor answers or either is dropped or faded.
   */
  earliest?: number | Anchor;
  /**
   * Where it plays among the span's children still to start. Lower goes first, and ties go as cued.
   * Default 0.
   */
  rank?: number;
}

/**
 * A ball by its center, `x`, `y` and `z`, and radius `r`, in the units of the positions `plot` gave.
 * It is read by field over the axes `plot` gave: a field it leaves out is 0, and one past those axes
 * is not read, so `{ x, r }` is a span on 1 axis and `{ x, y, r }` a circle on 2.
 *
 * @category voice
 */
export interface Ball {
  x: number;
  y?: number;
  z?: number;
  r: number;
}

/**
 * A {@link Ball} on 2 axes, by its center, `x` and `y`, and radius `r`.
 *
 * @category voice
 */
export interface Circle extends Ball {
  y: number;
}

/**
 * The host's own answer to where a {@link VoiceSpec.within | `within`} signal can be above 0. It works over any axes or
 * none. Once a
 * frame, `find` writes into `out`, from 0, the indices `place` or `plot` gave the subjects the
 * signal can be above 0 for, and returns how many it wrote. `out` has room for every index handed
 * out; a repeat is read once, and an index no subject holds is skipped.
 *
 * @category voice
 */
export interface Finder {
  find(out: Int32Array): number;
}

/**
 * What `cue` takes. That is a patch, and the clock, weight and reach it plays with.
 *
 * @category voice
 */
export interface VoiceSpec<I, O, H = unknown> extends SpanHints {
  /**
   * The patch this voice plays, for every subject type the mix has. A patch written for only some of
   * them needs the voice limited to those, as {@link NarrowSpec} says.
   */
  patch: PatchFor<I, O, H>;
  /**
   * What `history.revive` rebuilds this spec from. It lets a history {@link HistoryOptions.store | `store`} page the voice out
   * once it has left. A voice without a descriptor, an owner or its child, and a blend member
   * stay in memory while history reaches them. A voice whose placement retains anchor answers
   * also stays in memory.
   */
  as?: Described;
  /**
   * Which subjects this voice reaches. Default: all of them. The predicate is fixed at `cue`; it
   * runs per subject the first time the mix sees that subject, and the answer is kept. Every
   * voice's predicate meets every subject, so voices that each reach a known few cost the square
   * of their number in time; name those with `subjects` instead. A no is kept as a bit by the
   * number lanes give the subject, but with `lanes: false` as a map entry per voice per subject
   * asked (about 37 MB for 1,000 such voices over 1,000 subjects).
   */
  target?: (subject: I) => boolean;
  /**
   * The subjects this voice reaches, fixed at `cue` and matched by identity. A probe of any other
   * never asks this voice. Takes the place of `target`, and a cue giving both is refused, since a
   * predicate over a fixed list is that list filtered, which the host can do before cueing.
   */
  subjects?: readonly I[];

  /**
   * When the voice starts. With an owner, this is in ms on the owner's clock, and defaults
   * to where that clock is now. Otherwise this is in ms on the host's clock. That is the clock it passes {@link Mix.sync | `sync`}: a rAF
   * timestamp and `performance.now()` share an origin, `Date.now()` does not. Default: the time the mix last
   * synced to, and 0 for a voice cued before the first sync, which that sync finds already as far
   * in as its timestamp. Where the host read {@link Mix.inert | `inert`} as true since the last sync, its frame loop
   * may be asleep, and the default is the next sync instead, so a voice cued after a long pause
   * starts there rather than that far in.
   */
  start?: number;
  /**
   * Playback rate. 1 is real time; 0 freezes; below 0 plays backward, to end where the voice
   * starts as a voice playing forward ends where its last pass does: {@link Handle.played | `played`} resolves, and it
   * leaves over `fade.out` or, freezing before, holds its first frame.
   */
  rate?: number;
  /**
   * Where in itself the voice starts, in voice ms, as `seek` on its handle sets. Default 0, or
   * for a voice cued backward its end: its pass length after any remap, times its number of passes.
   * A voice with no end cued
   * backward (a loop for good, or a patch with no duration) starts at 0 and has no first pass
   * either: it plays into the pass before, `setting.pass` and `setting.elapsed` below 0, for
   * every subject from the voice's start whatever its stagger. A motion's stretches begin at 0,
   * so one cued backward with no `seek` has ended as it starts.
   */
  seek?: number;
  /**
   * The interval this voice's {@link Patch.step | `step`} runs at, in ms of mix time. It takes the place of the mix's
   * `stepMs`. 0 steps it once a frame by the frame's gap, whatever the mix sets. Default: the mix's.
   */
  stepMs?: number;
  /**
   * How a stateful subject first probed after its delay ran out starts stepping. `exact` steps it
   * from that origin, in one step or on the `stepMs` grid. {@link MixOptions.maxDt | `maxDt`} limits
   * both kinds of catch-up, so a late first probe can skip earlier steps. `fresh` starts it from the probe that first meets it,
   * with fresh state and no catch-up, on the `stepMs` grid counted from the origin: cheaper for a
   * subject met long after its voice started, and probe-dependent by design. A subject met on time,
   * and a handle `seek`'s rebuild, step the same either way. `frames` replays each unread frame
   * its {@link MixOptions.history | `history`} still holds, using that frame’s timing and the
   * `stepMs` grid when set. This lets it read what
   * it would have read had it been asked for every frame: see {@link CatchUp}. Default: the mix's
   * {@link MixOptions.catchUp | `catchUp`}.
   */
  catchUp?: CatchUp;
  /**
   * How many passes the voice plays. true loops for good, false plays one pass, n plays n passes.
   * A finite loop leaves at its last subject’s end when running forward, or at its first
   * subject’s start when running back. It leaves over `fade.out` if set, otherwise at once,
   * unless it freezes at that edge. Until then a subject that finished its passes holds its
   * frame: its last running forward, its first running back. Default: false.
   */
  loop?: boolean | number;
  /**
   * A remap of its clock: each pass plays `window` of its patch's time along `curve`, over
   * `length` ms of the voice's own clock, so `loop` repeats the window and `rate` runs through it.
   * A window from a later time to an earlier plays the patch backward, a curve that turns back
   * scrubs it, and a window of one time freezes a frame. The patch phase is held to its one pass.
   * `setting.elapsed` is the unclamped source time from the remap. `setting.pass`, `marks`, `hits`
   * and `seek` count on the voice's own clock. Not for a motion, which runs by its own laws.
   */
  remap?: Remap;
  /**
   * Per-subject delay in voice ms. It is klieg's stagger grammar reduced to the one thing the mix
   * needs. It runs once per subject and the answer is kept: at `cue` for every subject a voice
   * names in `subjects`, else, like `target`, on first sight. So a voice naming its subjects ends by
   * all of them, and one reaching them by `target` ends by those the mix met before its end. A
   * subject first read after that sees a finite loop already over, and moves its end no more. The
   * mix keeps the end it reached through a seek back, so a replay or a read ahead ends the voice
   * where the live mix did, whichever subjects it reads. A subject that finished its passes while
   * others play on holds its frame until the voice ends: its last running forward, its first
   * running back.
   */
  stagger?: (subject: I) => number;
  /**
   * Which frames a subject is shown while the voice is not playing. `before` holds the opening
   * frame while the voice is pending, including a reverse cue’s end position or a seek. It holds
   * the first frame while the subject waits out its `stagger`. `after` shows the last frame of the
   * last pass after a finite loop plays out. `both`
   * shows both. A frozen subject's clock stands still: {@link Patch.at | `at`} is asked for the edge frame and {@link Patch.step | `step`}
   * does not run, past one last step to the end of the last pass. `fade.in` counts from the first
   * frame the voice shows. A voice freezing after becomes `frozen` when its passes end running
   * forward. Turning the clock back or seeking into its passes can resume playback. Use
   * `fade()` or an anchored {@link Placement.out | `out`} to take it out while it holds. Does
   * nothing to a motion patch, which keeps its target already. Default: neither.
   */
  freeze?: 'before' | 'after' | 'both';

  /** Steady weight, or a signal read per subject per frame. Default 1. */
  weight?: number | Signal<I, H>;
  /**
   * Runs the voice and leaves its output out of the pose. Its patch is called and stepped at its real
   * weight, and it sends, books, answers anchors, rests and ends as it would aloud, which a voice at
   * weight 0 may not where its patch reads `setting.weight`. In a role it takes no share. It still
   * lends its velocity to `replaces` and {@link Mix.velocity | `mix.velocity`}, which no weight
   * scales. Fixed at `cue`; such a voice runs off lanes and the GPU. Default: false.
   */
  muted?: boolean;
  /**
   * A weight for each axis of a `vec` channel the patch writes, from 0 to 1, multiplied into
   * `weight` axis by axis: `{ pos: [0, 1, 0] }` moves only a position's y. An axis at 0 takes
   * nothing from this voice, and in a role it is left to the members that weigh it, as a channel a
   * member does not write is. Channels it leaves out take `weight` whole. Such a voice runs off
   * lanes. A grouped vector member such as a quaternion takes the same weight on all of its
   * components. Only channels with a rest support axis weights.
   */
  axes?: { readonly [K in keyof O]?: readonly number[] };
  /**
   * Where the `weight` signal can be above 0. It is a ball the host moves by writing to it, read
   * once a frame, over the positions `plot` or `put` gave, or a `Finder` the host answers by index.
   * Outside
   * it the voice gives a subject nothing and the signal is not read, so a frame visits only the
   * subjects within rather than all of them. The signal has to be 0 outside already, or the bound
   * cuts it off: outside production, every few frames, the mix reads it for a few subjects just
   * outside and warns once if one is above 0.
   * A patch that steps still steps outside, and a `from: 'current'` voice still takes its base,
   * as each does at weight 0. Needs `place` or `plot` first, and a signal `weight`.
   */
  within?: Ball | Finder;
  /** Ramp in and out, ms. Out applies on `fade()` and when a finite loop ends. */
  fade?: FadeSpec;
  /**
   * The role this voice plays; voices in one role are alternatives. Whichever plays it, the subject
   * shows one performance, not two stacked. The mix folds them through each channel's `lerp`.
   */
  role?: string;

  /**
   * A `keys` voice whose first stop reads wherever this subject is now. It leaves at the subject's
   * speed in mix time, whatever its `rate`; a channel its `delayBy` holds stands still for the
   * delay first, then leaves at that speed. When speed comes from pull history, the mix uses
   * the last two frames in which any pull ran. A subject not pulled in both has no speed from pull.
   */
  from?: 'current';
  /**
   * Words a source attaches to this voice. They let its events and its handle be taken as a set.
   */
  tags?: readonly string[];
  /**
   * A tag whose voices this one takes over from, carrying on at their speed. On each subject it
   * names, every voice cued before it with this tag leaves at the cue, and this voice's patch
   * starts that subject moving at the sum of the velocities those voices' motions on the same
   * channel had at the latest frame, added to the patch's own `velocity`. Velocities add axis by
   * axis whatever the channel folds by, since a rate is not a value, except a rotation's (a `quat`,
   * or a `vec`'s quaternion member): each rate `q'` read at its voice's `q` adds as the angular
   * velocity `2 conj(q) ⊗ q'`, and this voice turns at their sum `ω` from where it starts, at the
   * rate `½ q ⊗ [ω, 0]`. A voice of the tag that is
   * neither a motion nor a function patch with a {@link Patch.velocity | `velocity`}, writes another
   * channel, or has not met the subject yet leaves and adds nothing. A motion or such a
   * function patch that starts for that subject at the replacement cue contributes the velocity it
   * starts at, before its first probe.
   * Weights and fades do not scale inherited velocity. {@link Mix.velocity | `mix.velocity`} reads
   * the latest frame’s sum. Only replacement counts a voice starting for the subject at this
   * cue before its first frame. A replaced voice left reaching none of its
   * subjects leaves whole; one reaching others plays on for them. Where the subject starts stays the
   * patch's `from`.
   *
   * Needs a `spring` or a `glide` met by no subject yet and `subjects`, and a voice that starts at
   * its cue: one with a `start` ahead, an anchor or a span's fit is refused, as is a blend. A
   * `stagger` holds each subject's start back as it does any motion's, at the velocity read at the
   * cue. A seek that plays the cue again takes the same voices out and reads the same velocities.
   */
  replaces?: string;
  /**
   * The track it plays on: the row a tool that draws the score puts it on, where the voices sharing
   * one are a part, as the lines a lead sings are. A label blits never reads; without one, a voice
   * is a track of its own.
   */
  track?: string;
  /** What other voices call this one by, including when placing an anchor. */
  name?: string;
  /**
   * The plan this voice belongs to. Each source keeps its own, so two sources can use one name
   * without meeting: a bare name in an anchor means a voice in the same score, and a query names
   * `score` to reach into another. Default: the mix's one unnamed score.
   */
  score?: string;
  /**
   * Where it sits relative to the clock or to other voices. An anchored start replaces `start`;
   * an out-only anchor can accompany it.
   */
  anchor?: Placement;
  /**
   * Events at times on this voice's clock, which `book` hands a host ahead of time. Patch-sent
   * events are not known ahead, so they stay drain-only; these are the plan.
   */
  hits?: readonly Hit[];
  /**
   * Named marks inside the voice, beside its five. Each is at voice ms into a pass, as a hit's {@link Hit.at | `at`}
   * is: `{ drop: 340 }`. An anchor names one as it names the five, `{ of: 'lead', mark: 'drop' }`, and
   * `marks` lists it and `book` books it under its name. Each is reached once: on the first pass
   * that reaches it from where the voice starts, while its clock runs forward and before it ends.
   * A name cannot be one of the five.
   */
  marks?: Readonly<Record<string, number>>;
  /**
   * The owner this voice plays under, as a handle `owns` returned. Its `start` and `anchor` are then on
   * the owner's clock, in ms from when the owner starts, and default to where that clock is now; a
   * bare name in an anchor means a sibling, another voice the owner holds. Its clock runs on the
   * owner's, so the owner's rate, ramp and seeks move it, and its weight is multiplied by the
   * owner's weight and fade. Without a `freeze` of its own it takes the owner's.
   */
  owner?: OwnerHandle<I> & { release?: never };
}

/**
 * What `cue` takes for a patch written for only some of the mix's subjects, `J`: a voice's spec with
 * `subjects` of that type, or a `target` that is a type guard for it.
 *
 * @category voice
 */
export type NarrowSpec<I, J extends I, O, H = unknown> = Omit<
  VoiceSpec<J, O, H>,
  'subjects' | 'target' | 'owner'
> &
  Pick<VoiceSpec<I, O, H>, 'owner'> &
  NarrowTo<I, J>;

/**
 * The subjects a voice is limited to, in a way its type shows.
 *
 * @category voice
 */
export type NarrowTo<I, J extends I> =
  | { subjects: readonly J[]; target?: never }
  | { target: (subject: I) => subject is J; subjects?: never };

/**
 * A list whose members are checked one at a time. Given a plain array type, a compiler first merges a
 * literal's members into one type, and a patch for some subjects can vanish into one for all of them.
 *
 * @category voice
 */
export type Each<T> = readonly T[] | readonly [];

/**
 * A voice's patch and its subjects, where a list holds voices for different kinds of subject, as an
 * arc's part does. A patch for only some of the mix's subjects has to come with `subjects` or a
 * `target`; whether they are the ones it was written for is not checked.
 *
 * @category voice
 */
export type Limited<I, O, H = unknown> =
  | Pick<VoiceSpec<I, O, H>, 'patch' | 'subjects' | 'target'>
  // biome-ignore lint/suspicious/noExplicitAny: the subject restriction is supplied by subjects or target
  | { patch: PatchFor<any, O, H>; subjects: readonly I[]; target?: never }
  // biome-ignore lint/suspicious/noExplicitAny: the subject restriction is supplied by subjects or target
  | { patch: PatchFor<any, O, H>; target: (subject: I) => boolean; subjects?: never };

/**
 * One of `mix.blend`'s members, with the labels it carries in place of the spec's. Each set here
 * replaces the spec's for this member alone. The rest of the spec times and places every member
 * alike, so they stay one blend.
 *
 * @category blending
 */
export interface BlendMember<I, O, H = unknown> {
  patch: PatchFor<I, O, H>;
  /** What other voices call this member by. Default: the spec's `name`. */
  name?: string;
  /** The member's tags. Default: the spec's `tags`. */
  tags?: readonly string[];
  /** Events at times on this member's clock, as a voice's `hits`. Default: the spec's. */
  hits?: readonly Hit[];
  /** The track this member plays on, as a voice's `track`. Default: the spec's. */
  track?: string;
  /** Leaves this member's output out of the blend, as a voice's `muted` does. Default: the spec's. */
  muted?: boolean;
}

/**
 * How a patch that steps catches a subject up over mix time it was not read in. `exact` takes the gap
 * in one step, or on the `stepMs` grid. `fresh` starts a subject first met late from that read, and is
 * `exact` for one read before. `frames` replays each frame between, using that frame's gap
 * and timing. Without `stepMs` it steps once per frame. With `stepMs` it uses the fixed grid: for a patch whose state turns on the
 * gaps it was stepped by, read only now and then. It needs `history`, whose frames it takes; mix time
 * older than those is one step. A frame the tape plays again partway through a sync is not one of them. Signals and host fields are read at the frame that reads, as
 * `stepMs` steps read them, so a weight that follows its input is not carried through the frames.
 *
 * @category voice
 */
export type CatchUp = 'exact' | 'fresh' | 'frames';

/**
 * A clock run through a curve. On a voice it says which stretch of its patch's time each pass plays,
 * and how; on an owner, the clock its children run on.
 *
 * @category voice
 */
export interface Remap {
  /**
   * The stretch played, `[from, to]` in ms of the source's time: the patch's for a voice, the
   * children's clock for an owner. `to` below `from` plays it backward. Default for a voice: its
   * patch's whole pass, `[0, duration]`; a patch with no duration, and an owner, need one.
   */
  window?: readonly [from: number, to: number];
  /**
   * How a pass runs through the window: 0 at `from`, 1 at `to`. Any easing, one that turns back or
   * holds included, so a curve sampled from keyframes scrubs. An owner’s curve must run from 0 to 1
   * without turning back. For a function easing this is checked by sampling. Default: straight.
   */
  curve?: Easing;
  /**
   * How long a pass lasts on its own clock, ms. Default: the window's width. 0 only for a window of
   * one time, which the voice then holds with no end.
   */
  length?: number;
}

/**
 * What `owns` takes. An owner has no patch, and plays only through the voices it holds.
 *
 * @category voice
 */
export interface OwnerSpec<I, H = unknown> extends SpanHints {
  /**
   * When the owner starts, on its own owner's clock. That is the host's clock for an owner on the
   * mix, as a voice's `start` is. Default: now.
   */
  start?: number;
  /**
   * Its clock's rate, multiplied into every child's own. Default 1. Below 0 its clock runs back,
   * and so does every child's: a child plays backward to its start and leaves there, as a voice cued
   * backward does, and the owner leaves with its last child. Under {@link MixOptions.history | `history`} a child that already
   * left runs back too: a child leaves only when its owner does. A span is not cued backward, since
   * it lays out its children forward from its start; its handle's `rate` turns it once it plays.
   */
  rate?: number;
  /**
   * Where its clock starts, ms, as `seek` on its handle sets. Its children play as far in as that
   * puts them. Default 0, cued backward too, since an owner has no end of its own to start from; one
   * cued at a rate below 0 with no seek runs back from 0, before any child placed on its clock,
   * so its children leave at once and it leaves with them.
   */
  seek?: number;
  /**
   * Multiplied into every child's weight per subject. It applies as the child's own fade does,
   * before the child's role folds it: a number, or a signal read per subject per frame. Default 1.
   */
  weight?: number | Signal<I, H>;
  /** One ramp in and out over every child, multiplied into their weights as `weight` is. */
  fade?: FadeSpec;
  /** The freeze every child without one of its own takes. */
  freeze?: 'before' | 'after' | 'both';
  /**
   * Runs the clock its children read through a remap: as its own clock goes from 0 to `length`,
   * theirs goes from `from` to `to` along `curve`, and before and after that on at the window's
   * average speed. Their `start`s count on that clock; its handle's `seek` and `elapsed`, and its
   * own `hits` and `marks`, count on its own. It runs them forward: a window from a lower time to a
   * higher, a curve that may hold but never turns back. Runs them back by `rate`. Not on a span or
   * an arc, which lay their children out on their own clocks.
   */
  remap?: Remap & { window: NonNullable<Remap['window']> };
  /** Words a source attaches to it, as a voice's. */
  tags?: readonly string[];
  /** What other voices call it by, among its siblings. */
  name?: string;
  /** The track it plays on, as a voice's {@link VoiceSpec.track | `track`}. A label blits never reads. */
  track?: string;
  /** The plan it belongs to, as a voice's. */
  score?: string;
  /**
   * Where it sits relative to its own owner's clock or to other voices. An anchored start replaces
   * `start`; an out-only anchor can accompany it.
   */
  anchor?: Placement;
  /**
   * Events at times on the owner's unremapped clock, which `book` hands a host ahead of time. A
   * child's `start` counts on the remapped clock when there is a remap. Hits go with the owner's
   * `score` and `tags`. Each is booked once while it plays forward, up to where the owner leaves.
   */
  hits?: readonly Hit[];
  /** Named marks at times on its own clock, as a voice's `marks`. */
  marks?: Readonly<Record<string, number>>;
  /** The owner it plays under. A span accepts spans and finite arcs but refuses plain owners. */
  owner?: OwnerHandle<I> & { release?: never };
}

/**
 * What `span` takes, an owner with a budget. It lays out the voices it holds in an order and fits
 * them into the budget.
 *
 * @category score
 */
export interface SpanSpec<I, H = unknown> extends OwnerSpec<I, H> {
  /** A span lays out its children on its own clock and takes no remap. */
  remap?: never;
  /** Its budget, ms on its own clock. Default: none, so its children only keep their order. */
  duration?: number;
  /** How hard the budget holds against its children's own lengths. Default `strong`. */
  priority?: Strength;
  /** How strongly this span holds its length in its parent’s fit. Defaults to its own priority. */
  parentPriority?: Strength;
  /**
   * How its children are laid out. Children that have started keep their order. Pending children
   * are ordered by ascending rank, with cue order breaking ties. Default `queue`.
   */
  order?: Order;
  /** How far through the one before a child starts under `stagger`, 0..1. Default 0.5. */
  share?: number;
  /**
   * How the children are fitted once they are retimed toward the budget. They are retimed faster
   * or slower as their hints allow. Default `pipe(condense(), shed())`.
   */
  fit?: Fit;
  /**
   * What happens where the fit leaves the children too long for a span at least `strong`.
   * `instant` skips children weaker than the span, and `overrun` lets them run long. An arc or span
   * plays on through a spill. Default `instant`.
   */
  spill?: 'instant' | 'overrun';
}

/**
 * How a span's last fit came out.
 *
 * @category score
 */
export interface FitResult {
  /** Its budget, ms on its own clock; Infinity for none. */
  readonly budget: number;
  /** Where its children end, ms on its own clock from its start. */
  readonly length: number;
  /** How far `length` runs past the budget, 0 where it does not. */
  readonly over: number;
  /** How many children it jumps to their end. */
  readonly skipped: number;
  /** Whether the fit failed and {@link SpanSpec.spill | `spill`} decided. */
  readonly fell: boolean;
}

/**
 * An owner handle. A fade applies to the owner and all its children together.
 *
 * @category score
 */
export interface OwnerHandle<I = unknown> extends Handle<I> {
  /** Identifies a handle that can own other voices. */
  readonly ownerHandle: true;
  fade(opts?: { over?: number; at?: number; subject?: never; deadline?: never }): void;
}

/**
 * A span's handle. It is an owner's, and reports how its children were last fitted.
 *
 * @category score
 */
export interface SpanHandle<I = unknown> extends OwnerHandle<I> {
  readonly result: FitResult;
}

/**
 * How a voice leaves when it is faded. It fades the whole voice, or one subject. An option left
 * undefined is one left out, except that `{ subject: undefined }` throws: leave `subject` out to
 * fade the whole voice.
 *
 * @category blending
 */
export type FadeOptions<I = unknown> = VoiceFade | SubjectFade<I>;

/**
 * A fade of the whole voice, as `FadeOptions` takes it.
 *
 * @category blending
 */
export type VoiceFade =
  | {
      /** The ramp, ms. Defaults to the voice's own `fade.out`. */
      over?: number;
      /**
       * Mix time the fade begins at. A future time fixes the out mark and leaves the voice
       * untouched until then. {@link Handle.rise | `rise`} can cancel the scheduled fade.
       * At or behind now, the fade begins at that time, or at the start of an already-live voice
       * if that is later. Default now.
       */
      at?: number;
      deadline?: never;
      subject?: never;
    }
  | {
      over?: never;
      /**
       * Leave per subject when its contribution first comes to rest. A frame decides it, so a
       * `project` ahead, which skips the frames between the events it reads at, cannot see the
       * frame a subject rests on, and calls the voice's channels `held`.
       */
      at: 'rest';
      /** Ms after which the voice leaves even if a subject has yet to rest. */
      deadline?: number;
      subject?: never;
    };

/**
 * What {@link Mix.mute | `mute`} takes: a fade of every whole voice. At rest it also takes `over`,
 * the owners' ramp, since an owner has no pose to come to rest.
 *
 * @category blending
 */
export type MuteOptions =
  | VoiceFade
  | {
      /** The owners' ramp, ms, which begins at once. Defaults to each owner's own `fade.out`. */
      over?: number;
      at: 'rest';
      /** As a {@link VoiceFade}'s, for every voice but the owners. */
      deadline?: number;
      subject?: never;
    };

/**
 * What {@link Handle.rise | `rise`} takes.
 *
 * @category blending
 */
export interface RiseOptions {
  /** Ms for the whole curve back up. Defaults to the voice's own `fade.in`, else its `fade.out`. */
  over?: number;
}

/**
 * A fade of one subject out of a voice, as `FadeOptions` takes it.
 *
 * @category blending
 */
export interface SubjectFade<I = unknown> {
  /**
   * The one subject to fade out of this voice, which plays on for the rest. Once the ramp ends
   * the voice forgets the subject and reaches it no more, until a motion patch's `to` or {@link Moving.push | `push`}
   * or the mix's {@link Mix.drop | `drop`} brings it back, met afresh: {@link VoiceSpec.from | `from`} and {@link VoiceSpec.target | `target`} asked again, and
   * {@link VoiceSpec.stagger | `stagger`} too unless the voice names its `subjects`.
   */
  subject: I;
  at?: never;
  deadline?: never;
  /** The ramp, ms. Defaults to the voice's own `fade.out`; 0 takes the subject out at once. */
  over?: number;
}

/**
 * The live controls on one voice, returned by `cue`. Once the voice is done, a write to them is
 * ignored.
 *
 * @category voice
 */
export interface Handle<I = unknown> {
  readonly id: number;
  /**
   * Where the voice is in its life. `frozen`: a voice freezing after has played every pass and shows
   * its last frame. Turning back or seeking into its passes can make it live again. `done` once it has left, and where a mix seek went back to before its
   * cue and the tape's path no longer makes that cue, which picking that branch again undoes. A voice
   * cued inside {@link Mix.call | `call`} is `done` after such a seek, as the call made again cues a new one.
   */
  readonly state: 'pending' | 'live' | 'frozen' | 'fading' | 'done';
  /** The handle of the owner this voice plays under. Undefined for one on the mix clock. */
  readonly owner: OwnerHandle<I> | undefined;
  /**
   * The voice's weight now, which can be written while it plays. A write shows at the next probe.
   * On a voice whose {@link VoiceSpec.weight | `weight`} is a signal, this reads 1 until written,
   * and is multiplied into the signal's read for every subject, the product held to 0..1 with the
   * fade as a number weight is.
   */
  weight: number;
  /**
   * Playback rate now. Setting it changes speed at once; `ramp` eases into a new one. On a voice
   * still pending, a rate or a ramp applies from the voice's start, which stays where it is: at
   * rate 0 it starts on time and holds its first frame. Nothing has played yet, so it starts from
   * the end its rate at the start says: from 0 going forward, from its end going back, unless
   * its cue gave `seek`. Under an owner that runs back, a write made as it ran forward is undone once
   * it runs back past it, and one made as it runs back holds, as a `seek` does.
   */
  rate: number;
  /**
   * Where the voice's clock is now, in voice ms: what `seek` moves. It counts every pass of a looping
   * voice. For a repeating pass of positive duration `pass`, use
   * `((elapsed % pass) + pass) % pass` to wrap backward playback as well. A voice under an owner
   * reads its own clock. A pending voice reads where it will start. A finished voice or one parked
   * by a mix seek or held by a history store reads NaN.
   */
  readonly elapsed: number;
  /**
   * Moves the rate to `rate` linearly over `over` ms on the owner's clock, or on the mix clock for
   * a top-level voice. A pause or a slow-motion then eases in
   * rather than snapping. The voice clock integrates the ramp, so its position stays continuous and
   * its speed does too. A later `rate` write or `ramp` replaces it; `seek` keeps it.
   */
  ramp(rate: number, over: number): void;
  /**
   * Moves this voice's clock, forward or back, and for an owner every clock it holds. By default
   * each subject's state (a patch's `state`, what `setting.keep` holds) is made fresh and stepped
   * again from the voice's start up to `elapsed` on its next probe; `state: 'keep'` leaves it where
   * it was. Answers how sure the state now is: `exact` for a voice with neither state nor external dependencies, or rebuilt under
   * `stepMs` with no {@link MixOptions.maxDt | `maxDt`}; `stepped` where it was caught up in one step or holds signal state;
   * `held` where it was kept, or depends on host fields or an input weight the rebuild cannot know.
   * A voice still pending starts on time, already at `elapsed`, and one that freezes before shows
   * that frame while it waits. Throws a `RangeError` for a time that isn't a finite number.
   */
  seek(elapsed: number, opts?: SeekOptions): Doubt;
  /**
   * Fades the whole voice or one subject, as `FadeOptions` says. A whole-voice fade leaves an
   * existing fade in place, and subject fades can still start during it. An untimed ramp counts
   * from the mix's latest frame, or from its next sync after the host read
   * {@link Mix.inert | `inert`} as true. A zero-duration fade with no future start takes effect
   * immediately.
   */
  fade(opts?: FadeOptions<I>): void;
  /**
   * Turns a fade out around, so the voice plays on as if never faded. It climbs back from where its
   * fade had got to, up the same curve, over `over` ms for the whole curve (default its `fade.in`, else its `fade.out`). A fade waiting for rest is taken back at once; a voice not fading
   * is left as it is. A voice whose own end began the fade starts it again at its next frame. A
   * voice faded before its start goes back to `pending` and starts on time.
   */
  rise(opts?: RiseOptions): void;
  /**
   * The weight this voice gave `subject` the last frame that subject was probed. That is after its
   * fades and its weight signal, before a role folds it with its alternatives. 0 for a subject it does
   * not reach, has not started on and does not freeze before, has left at rest, or has never been
   * probed for; 0 once done, and 0 after `mix.seek` goes back until the subject is probed again.
   * Costs nothing until it is asked.
   */
  weightOf(subject: I): number;
  /**
   * Heads `subject` for `target`, for a voice playing a `spring` or a `tween`. It is the patch's own
   * `to`, reached without holding the patch. Throws for any other voice, and does nothing once
   * this one is done.
   */
  to(subject: I, target: Value, at?: number): void;
  /**
   * Sets `subject` moving at `velocity`, for a voice playing a `spring` or a `glide`. The velocity
   * is in units per second, and this is the patch's own `push`. Throws for any other voice, and
   * does nothing once this one is done.
   */
  push(subject: I, velocity: Value, at?: number): void;
  /**
   * Puts `subject` at `value`, keeping its velocity, for a voice playing any motion patch. It is the
   * patch's own `set`. Throws for any other voice, and does nothing once this one is done.
   */
  set(subject: I, value: Value, at?: number): void;
  /**
   * Where `subject` is and how fast it moves, for a voice playing a motion patch, where it is the
   * patch's own `read`, or a function patch with a {@link Patch.velocity | `velocity`}, where it is
   * `at`'s value and that velocity on the first channel the patch writes, in units per second of
   * voice time (0 while frozen), the patch asked with the subject's state as of its latest step.
   * A current-frame read needs the subject to have been met and started. An explicit time can
   * read a stateless function patch before its first probe if the voice reaches the subject.
   * Returns undefined after a function voice is gone, for excluded subjects, and for a motion
   * patch wherever its own `read` does.
   */
  read(subject: I, at?: number): Motion<Value> | undefined;
  /**
   * Whether every subject this voice's motion patch reaches has landed where it heads, as of the
   * latest frame: on its target and still, within the patch's `settle`, with no `to`, `push` or
   * `set` still waiting. Reading it fades nothing and takes no subject off its lane, as
   * `fade({ at: 'rest' })` does, and it costs next to nothing once every subject has landed. False
   * for a voice playing no motion patch, and for one still pending or done.
   */
  readonly landed: boolean;
  /**
   * The fewest ms of voice time after the latest frame before {@link Handle.landed | `landed`} can
   * turn true, so a host waiting on it reads nothing until then: exact for a coast, a bound from
   * its energy for a spring, a tween's time left. 0 where it is landed, may land at the next frame,
   * or cannot be told (a change waiting, a glide with bounds, a channel in a space); Infinity where
   * it never can (no damping, no motion patch, done). Reads each subject's stretch once: ask it on
   * a frame that found the voice moving, not on every frame.
   */
  readonly landsIn: number;
  /**
   * Resolves when the voice has been removed from the mix, however that happened, or when a seek took
   * it back and a new branch replaced its cue. A seek that brings it back gives a fresh promise.
   */
  readonly done: Promise<void>;
  /**
   * For a voice running forward, resolves true at the end of its last pass for its latest-staggered
   * subject. Running back, it resolves true at the first frame of its earliest-staggered subject
   * if it has a first pass. {@link VoiceSpec.stagger | `stagger`} says which subjects count.
   * A plain owner resolves true when all its children have played. A span with children resolves
   * true at its coast, or as it leaves if earlier, if all its children have played. An arc resolves
   * true when its clock takes it to an end. A handle that leaves without reaching its completion
   * condition resolves false. The promise never rejects.
   */
  readonly played: Promise<boolean>;
}

/**
 * What `Handle.seek` does with each subject's state. `rebuild` (the default) makes it fresh and
 * steps it to the new position; `keep` leaves it as it was, except for a subject the seek sends back
 * before its start, which starts afresh there.
 *
 * @category voice
 */
export interface SeekOptions {
  state?: 'rebuild' | 'keep';
}
