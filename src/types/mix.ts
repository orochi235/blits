import type { ArcHandle, ArcSpec } from './arc.js';
import type { Channel, Kit } from './channel.js';
import type { HistoryOptions, Tape } from './history.js';
import type { Value } from './motion.js';
import type { Outline } from './outline.js';
import type { Band, Easing, PatchFor, Sent, Signal } from './patch.js';
import type { Booker, BookOptions, Marked } from './place.js';
import type { Timing, TimingOptions } from './timing.js';
import type { Trace, TraceOptions } from './trace.js';
import type { Transport } from './transport.js';
import type {
  Ball,
  BlendMember,
  CatchUp,
  Each,
  Handle,
  MuteOptions,
  NarrowSpec,
  NarrowTo,
  OwnerHandle,
  OwnerSpec,
  SpanHandle,
  SpanSpec,
  VoiceSpec,
} from './voice.js';
import type { Waits } from './waits.js';

/**
 * How a mix is built. It names the engine, reduced motion, the host, and the mix's limits.
 *
 * @category mix
 */
// biome-ignore lint/suspicious/noExplicitAny: options declared without a subject can be reused across mixes
export interface MixOptions<H = unknown, I = any> {
  engine?: Engine;
  /** False keeps the mix off the debug registry and skips the registry’s default history for a standalone mix.
   * A mix on a transport still inherits the transport’s history. */
  listed?: boolean;
  /** Whether motion is reduced. Fades and warm-ups then snap, and {@link Setting.dt | `dt`} reads Infinity. */
  reduce?: boolean | (() => boolean);
  /**
   * The value every patch and signal reads from `setting.host`. Its type is the mix's `H`.
   * Until a host is given, `setting.host` is undefined, even if `H` names a host type.
   */
  host?: H;
  /**
   * The band a rest-less channel's contribution switches on and off across. Default: on at any weight
   * above 0, off at 0, so the contribution passes whole while its voice has any weight.
   */
  band?: Band;
  /**
   * Tags that act as roles. A voice carrying one folds with the others carrying it, as if its
   * {@link VoiceSpec.role | `role`} named that tag. Blend members keep their tags and fold only within their
   * private group, so a blend and a tagged voice can both contribute. See {@link Mix.blend}.
   */
  roles?: readonly string[];
  /**
   * The most {@link Setting.dt | `dt`} a {@link Patch.step | `step`} or signal is handed, however long the gap. Off by default, since a
   * patch with a closed form wants the whole gap; an integrator wants this set.
   */
  maxDt?: number;
  /**
   * A fixed interval, ms, to run every {@link Patch.step | `step`} at. Without it each {@link Patch.step | `step`} runs once by the frame's
   * gap. With `catchUp: 'frames'`, each retained frame is stepped separately, and
   * `maxDt` caps each retained gap independently. A fixed interval gives the same steps at any frame rate while the callback's inputs are
   * independent of sampling frames and `maxDt` does not drop steps. Steps that catch up to one
   * sample share its frame-level inputs, including the voice's weight. Intervals count from when a subject's delay ran out and carry the fractional remainder
   * to the next sample. When capped, the oldest whole steps due are dropped for good, so sparse
   * and dense sampling can give different results. Signals and {@link Patch.at | `at`} still see
   * the frame. Under reduced motion no interval applies: each step runs once a sampled frame, with a
   * {@link Setting.dt | `dt`} of Infinity. Off by default.
   */
  stepMs?: number;
  /**
   * How its voices' patches that step catch a subject up over mix time it was not read in, where a
   * voice does not say: see {@link CatchUp}. Default: the transport's
   * {@link TransportOptions.catchUp | `catchUp`}, else `'exact'`.
   */
  catchUp?: CatchUp;
  /**
   * Quantizes what the mix shows, in ms of mix time: every sampling read ({@link Mix.probe | `probe`},
   * `pull`, {@link Patch.at | `at`}, signals, {@link Patch.step | `step`}s and `setting.timestamp`)
   * takes the clock rounded down onto a grid of this many ms, counted from where the grid was set:
   * from 0 for a grid given here. `1000 / 12` shows 12 poses a second on any display. The clock
   * itself stays exact, so `now`, `time`, `when`, `seek`, the tape and host timestamps are not
   * rounded. A `step` is handed the gap between rounded times, 0 (no step), one grid, or several;
   * `stepMs` still steps on its own interval, at the rounded time. A frame whose rounded time has
   * not moved reuses its poses, and `project`, `trace` and `seek` round by the grid in force at the
   * time they read. Writable later as {@link Mix.grid | `grid`}. 0 or unset is no grid. On a
   * {@link MixOptions.transport | `transport`} with a grid, the mix takes the transport's, and a
   * different one throws; on one without, each mix may have its own. Throws for a grid that is not
   * 0 or a finite number above 0.
   */
  grid?: number;
  /**
   * What the mix remembers so {@link Mix.project | `project`} and {@link Mix.seek | `seek`} can read back. {@link HistoryOptions.ms | `ms`} is how far back {@link Mix.project | `project`}
   * may read, in ms of mix time, and {@link HistoryOptions.every | `every`} how often a stateful voice's state is kept per subject
   * on the way, in ms (default 200). Within it the mix remembers what it cued, every change a
   * handle made and when, the voices that have left, and those copies of state, so a read back
   * restores the nearest copy and steps forward from it. Off by default, and a mix without it keeps
   * nothing. With {@link HistoryOptions.inputs | `inputs`}, it also keeps what each input signal on a voice's weight read per
   * subject, and the host fields patches {@link Patch.reads | `reads`}, each time they changed, so a read back over a
   * `level` or a pointer is known rather than held. An {@link Mix.around | `around`} ball is read where it is now, also in a weight built on both. With {@link HistoryOptions.tape | `tape`}, the mix also records every call
   * the host makes on it, its handles and its motion patches, so {@link Mix.seek | `seek`} can move it and play those
   * calls again.
   */
  history?: HistoryOptions;
  /**
   * A subject's key, for a history {@link HistoryOptions.store | `store`}. It is unique among this mix's subjects for the session,
   * and is asked for once: a subject keeps the key it was given.
   * A string or number subject is its own key; with a store, every other defined subject needs this.
   * The mix holds paged objects weakly and retains paged symbols, bigints, booleans and null
   * for its lifetime.
   */
  keyOf?: (subject: I) => string | number;
  /**
   * What a debugger calls a subject (see `watched`). Where it gives nothing, the debugger uses the
   * subject's own `name` or `id`, a DOM element's tag, id and classes, or its class and a number.
   */
  labelOf?: (subject: I) => string | undefined;
  /**
   * Whether a channel may run as a lane. A lane computes every subject at once in flat arrays, when
   * every voice writing the channel can run that way. On by default; what a host reads is the same
   * either way ({@link Mix.probe | `probe`}, `pull`, `atRest`, {@link Handle.weightOf | `weightOf`}, {@link Mix.inert | `inert`} and {@link Mix.project | `project`}), so turning it off is
   * for ruling a lane out, or for comparing against. A voice weighted by an input signal `input`
   * did not make, or whose patch reads host fields, never runs on a lane, since a change to either
   * between two probes would not reach it. Two things differ: a stateless patch's `setting.send`
   * from {@link Patch.at | `at`} sends for every subject a lane fills, those probed this frame or the last, and a
   * patch that first calls `setting.keep` partway through playing can advance that state once more
   * for one subject probed the frame before (see `Setting.keep`).
   */
  lanes?: boolean;
  /**
   * Whether a host that probes into its own object ({@link Mix.probe | `probe(subject, out)`}) will
   * cue a voice `from: 'current'`. With it, each such probe keeps the subject's last two poses, so the
   * first of those voices starts where the subject was and leaves at its speed. Without it, the mix
   * keeps nothing until one is cued, and that first voice starts from this frame's pose, standing,
   * and from rest where the voice before it was cut off in the same frame; every later one reads the
   * poses kept since. Off by default, as it costs a 10,000-subject probe frame 8–22%. A host reading
   * through `pull`, or a probe with no `out`, needs no option.
   */
  retargets?: boolean;
  /**
   * The transport this mix plays on, shared with other mixes. They then keep one clock, and a query
   * naming a score looks in all of them. The transport's {@link Transport.sync | `sync`}, {@link Transport.rebase | `rebase`}, {@link Transport.rate | `rate`}, {@link Transport.ramp | `ramp`} and
   * {@link Transport.seek | `seek`} move it, and the mix's own throw. Call
   * {@link Transport.prepare | `prepare`} on the transport as well. A mix on a transport uses
   * the transport's history. Passing both `transport` and `history` throws.
   */
  transport?: Transport;
  /**
   * What `Marked.mix` and errors call this mix. On a {@link MixOptions.transport | `transport`} whose
   * history has a {@link HistoryOptions.store | `store`} it is also the key the mix's records are kept
   * by, so there it is required, and one that another mix on the transport has throws, as does that
   * of a dropped mix a seek could still bring back.
   */
  name?: string;
}

/**
 * How sure a projection is of one channel. It is `exact` where only the clock and known changes
 * drove it; `stepped` where state was advanced across a gap in one go, which is as good as the
 * patch's step makes it, or a signal's state was read back from a copy; `held` where it depends on
 * input from outside the clock, whose value at that time is not known, so the value it had is held,
 * or a read ahead skipped frames where a voice leaving at rest may have left.
 * For a fixed-step voice, `exact` assumes the step reads only its interval (`dt`) and state.
 * A step that reads the current weight or elapsed time falls outside that guarantee.
 *
 * @category mix
 */
export type Doubt = 'exact' | 'stepped' | 'held';

/**
 * The mix read at another time, with nothing in the live mix moved. It gives what `probe` would
 * give at that timestamp. Valid until the mix is next synced or cued.
 *
 * @category mix
 */
export interface Projection<I, O> {
  /** Mix time: the time it reads at, not a host timestamp. */
  readonly timestamp: number;
  /**
   * The merged pose for one subject at this projection's timestamp. A channel without a rest is
   * absent if no voice contributes to it. Declare its pose field optional. `out` is reset before any
   * patch is read, as {@link Mix.probe | `Mix.probe`} says, so nothing in it may be read during the probe.
   */
  probe(subject: I, out?: O): O;
  /**
   * How sure that pose is, per channel. The least sure voice that fed a channel decides. A voice
   * waiting on an anchor nothing has answered yet, to start or to leave, makes every channel it
   * writes `held` for a subject it reaches, even one it has fed nothing: when it plays, or stops, is
   * not known.
   */
  assess(subject: I): { [K in keyof O]-?: Doubt };
}

/**
 * What {@link Mix.probe | `probe`} takes beside its subject and pose.
 *
 * @category mix
 */
export type ProbeOptions =
  | {
      /**
       * Folds only the voices in this role over the rest pose, at the weights the whole fold gives
       * them, so a host can read one role's contribution without the voices outside it: a physics hand-back
       * placing a body where its role shows it, say. A role no voice plays gives the rest pose. The
       * read is a side read: it keeps nothing for later frames (the speed `from: 'current'` reads, a
       * rest, history), and the mix's own `probe` is unchanged by it. See {@link Mix.blend} for private folding groups.
       */
      role: string;
      /** Receives the contributing weights by voice ID, emptied first. Only with a `role`. */
      roleWeights?: Map<number, number>;
    }
  | { role?: string; roleWeights?: never };

/**
 * Arrays for `pull` to write, one per channel it reads. It reads any channel whose value is a
 * number or a fixed-width array of numbers, or undefined where a subject has none. A channel
 * has one layout, so a channel that can hold both a number and an array has no column. One that can be
 * null is left out, since NaN says a subject has no value, and null is one. Declare the width of a rest-less array channel
 * with `vec(n, last())` or `mean({ width, lerp })`.
 *
 * @category mix
 */
export type Columns<O> = {
  [K in O extends unknown ? keyof O : never]?: (
    O extends unknown
      ? K extends keyof O
        ? Exclude<O[K], undefined>
        : never
      : never
  ) extends infer Value
    ? [Value] extends [never]
      ? never
      : [Value] extends [number]
        ? Float64Array
        : [Value] extends [readonly number[]]
          ? Value['length'] extends infer Width extends number
            ? number extends Width
              ? Float64Array
              : false extends { [N in Width]: [Width] extends [N] ? true : false }[Width]
                ? never
                : Float64Array
            : never
          : never
    : never;
} extends infer Layout
  ? Float64Array extends Layout[keyof Layout]
    ? Layout
    : Record<PropertyKey, never>
  : never;

/**
 * What `blend` cues every member with. The blend sets each member's patch, weight, and role itself,
 * and its members replace no voice, take no bound, and do not page, so it refuses those fields.
 *
 * @category mix
 */
export type BlendSpec<I, O, H = unknown> = Omit<
  VoiceSpec<I, O, H>,
  'patch' | 'weight' | 'role' | 'within' | 'replaces' | 'as'
> & {
  patch?: never;
  weight?: never;
  role?: never;
  within?: never;
  replaces?: never;
  as?: never;
};

/**
 * The voices playing over one kit. Each frame, after `sync`, `probe` combines whatever the voices
 * contribute to a subject into that subject's pose, by the arithmetic each channel in the kit sets.
 *
 * @category mix
 */
export interface Mix<I, O, H = unknown> {
  /** Cues a voice. Throws when the engine cannot run the patch's form, or the kit lacks a channel. */
  cue(spec: VoiceSpec<I, O, H>): Handle<I>;
  /** Cues a patch written for only some of the mix's subjects, on those subjects. */
  cue<J extends I>(spec: NarrowSpec<I, J, O, H>): Handle<I>;
  /**
   * The first again: a compiler reports a bad call against the last overload, and reads
   * `Parameters` off it.
   *
   * @internal
   */
  cue(spec: VoiceSpec<I, O, H>): Handle<I>;
  /**
   * Cues N voices as alternatives in a group private to the blend, their weights split from one
   * signal. No role string names this group, so a role filter in `probe` cannot select it.
   * Role tags do not change which group a blend member folds in.
   * The members share one reading of the signal per subject per frame, on the mix clock: `elapsed`
   * is the mix time, `pass` is zero, and `state` is undefined. Each takes its share of it. The
   * signal is read again within the frame once an input reports a change, such as a `level` set or
   * an `input` touched, or a ball it reads moves, so don't count on it running once a frame. When the
   * selector’s ball bounds some members, this refresh only reaches subjects inside the frame’s ball. A
   * signal keeping state keeps it once for the blend. One `spec` cues them all, and a member given as a
   * `BlendMember` carries its own {@link BlendMember.name | `name`}, {@link BlendMember.tags | `tags`}, {@link BlendMember.hits | `hits`},
   * and {@link BlendMember.track | `track`} in place of the spec's. A span owning a blend must
   * use `order: 'together'`. A rejected member's error carries its zero-based `member` index
   * and original `cause`. Blends stay in memory and take no paging descriptor.
   */
  blend(
    members: Each<PatchFor<I, O, H> | BlendMember<I, O, H>>,
    by: Signal<I, H>,
    spec?: BlendSpec<I, O, H>,
  ): Handle<I>[];
  /** Blends patches written for only some of the mix's subjects, on those subjects. */
  blend<J extends I>(
    members: Each<PatchFor<J, O, H> | BlendMember<J, O, H>>,
    by: Signal<J, H>,
    spec: Omit<BlendSpec<J, O, H>, 'subjects' | 'target' | 'owner'> &
      Pick<BlendSpec<I, O, H>, 'owner'> &
      NarrowTo<I, J>,
  ): Handle<I>[];
  /**
   * The first again, as for `cue`.
   *
   * @internal
   */
  blend(
    members: Each<PatchFor<I, O, H> | BlendMember<I, O, H>>,
    by: Signal<I, H>,
    spec?: BlendSpec<I, O, H>,
  ): Handle<I>[];

  /**
   * Cues an owner, a voice with no patch that plays other voices on its own clock. It holds the
   * voices cued with {@link VoiceSpec.owner | `owner`} set to its handle, so they can be placed, timed and faded as one. Its
   * handle acts on all of them: {@link Handle.rate | `rate`} and {@link Handle.ramp | `ramp`} multiply into theirs, {@link Handle.seek | `seek`} moves their clocks
   * with its own and rebuilds their state as it does a voice's, and {@link Handle.weight | `weight`} and {@link Handle.fade | `fade()`} multiply
   * into their weights, by what its {@link Handle.weightOf | `weightOf`} reports; it fades as a whole, not by subject or at
   * rest. It is {@link Handle.played | `played`} once every voice it holds has finished its passes: it settles with the last
   * voice it holds then, and a voice cued into it after does not change it; a {@link Mix.span | `span`} settles at its
   * coast instead. It leaves, {@link Handle.done | `done`}, with its
   * last voice, and a fade that ends takes the rest with it. One that never holds a voice stays until
   * faded. Owners nest. Throws for a `loop`: a pass would have to restart its children.
   */
  owns(spec: OwnerSpec<I, H>): OwnerHandle<I>;
  /**
   * Cues a span, an owner that fits the voices it holds into its {@link SpanSpec.duration | `duration`}. It lays them out in
   * {@link SpanSpec.order | `order`}, again each time one joins or leaves early. A child's start and rate are the span's to
   * set, so it takes neither {@link VoiceSpec.start | `start`} nor an anchored start; its `SpanHints` say how it may give
   * way. A span with a budget stays until the budget has passed, though its children finish sooner,
   * so late ones can still join, and its `end` mark is where its children end or its budget does,
   * whichever is later. Its {@link Handle.played | `played`} settles at its `coast`, or as it leaves where a fade cuts it
   * sooner: true where every voice it held finished its passes, false where one did not. A voice
   * that loops for good cannot join one. A span accepts spans and finite arcs but refuses plain owners. Throws for a `rate` below 0: a
   * span lays its children out forward from its start, and its handle's `rate` turns it once it
   * plays. A child cued at a rate below 0 is refused for the same reason, and its handle turns it.
   */
  span(spec: SpanSpec<I, H>): SpanHandle<I>;
  /**
   * Cues an arc, an owner holding three parts that hand over in order. On its clock {@link ArcSpec.enter | `enter`} plays,
   * then {@link ArcSpec.active | `active`} for the {@link ArcSpec.hold | `hold`}, then {@link ArcSpec.exit | `exit`}, each a voice or several layered. Its marks are its
   * own: `start` as the enter begins, `in` once both its enter and its own fade-in finish,
   * `coast` as the hold ends and `out` as the exit begins, which are one time (a fade begun
   * before the hold ends gives `out` alone), and `end` as the exit ends, where it leaves and {@link ArcHandle.done | `done`}
   * resolves. While the hold is open, `release` fixes the natural `coast`, `out` and `end` marks.
   * A fade can fix `out` and `end` before release, leaving `coast` unknown. A part shows its first frame before it starts during the incoming blend.
   * During the outgoing blend it keeps sampling its patch and holds its last frame once the
   * patch ends. A part left out leaves its time to the one before it. Its {@link ArcHandle.fade | `fade`} takes it out from what it
   * shows then; {@link ArcSpec.exit | `exit`} says when that plays the exit, and where it puts `out`. An
   * arc with a finite hold may sit in a span. Throws for a `rate` below 0, a hold below 0, and an
   * {@link ArcSpec.enter | `enter`} or {@link ArcSpec.exit | `exit`} that never ends.
   */
  arc(spec: ArcSpec<I, O, H>): ArcHandle<I>;

  /**
   * The host reports the clock once a frame. A timestamp earlier than the last sync's rebases
   * the host clock automatically, leaving the backward gap uncounted. Use `seek` to move the mix.
   */
  sync(timestamp: number): void;
  /**
   * Leaves the time between the last sync and the next one uncounted. A host calls it when a hidden
   * tab comes back. Every voice, fade and subject resumes where it was left.
   */
  rebase(): void;
  /**
   * The mix's own playback rate, multiplied into every voice's. 1 is real time and 0 pauses the
   * whole mix. Below 0 the mix replays backward what it showed: each sync seeks back to where the
   * clock now reads, so everything history keeps comes back exactly. That needs `history` with a
   * tape, and throws without it or before the first sync. Running back stops at the earliest moment
   * history reaches, where the rate reads 0. A host call made meanwhile branches the tape there, but
   * for those {@link Mix.seek | `seek`} says keep it, as after any seek back; turning forward again plays the tape on rather than cutting it, and once
   * no recorded call is left ahead the mix is live and the rate is its own again. `onSeek` hears
   * each sync running back as a seek.
   * Setting it changes speed at once; `ramp` eases into a new one. It scales mix time, which
   * everything a voice owns runs on: its clock, its fades and a handle's ramp, {@link VoiceSpec.stagger | `stagger`}, an
   * anchor's `by`, {@link MixOptions.stepMs | `stepMs`}, {@link MixOptions.maxDt | `maxDt`}, `history.ms`, every {@link Setting.dt | `dt`}, and `setting.timestamp`. Timestamps
   * on the host's clock name the same moment whatever the rate does: a {@link VoiceSpec.start | `start`}, an anchor given as
   * a number, an announced mark and what `marks` reports, so a start
   * ahead of a paused mix waits for the host's clock to reach it. A weight signal is still asked at
   * every probe, so one reading host input follows it while the mix is paused.
   */
  rate: number;
  /**
   * Moves the mix's rate to `rate` linearly over `over` ms of the host's clock. It works as
   * `Handle.ramp` does on a voice's. Mix time integrates the ramp and a voice's clock integrates
   * mix time, so a ramp on both multiplies and every position stays continuous. A later `rate`
   * write or `ramp` replaces it.
   */
  ramp(rate: number, over: number): void;
  /**
   * The ramp of the rate under way: the rate it heads for and the host ms left of it, counted from
   * the last sync. Null once it has ended, and for a rate set at once.
   */
  readonly ramping: { readonly to: number; readonly left: number } | null;
  /**
   * A multiplier on every voice's clamped weight, from 0 to 1; default 1. The host sets it, as a frame
   * loop settling a demo when its page loses focus does, and the mix keeps no record of it: the
   * tape doesn't take the write, a seek doesn't restore or reset it, and a write made after a seek
   * back leaves the recorded calls ahead in place. So a seek back into a stretch played at a lower
   * gain shows it at the gain standing now. It takes effect at the next read, on every path, and a
   * patch's {@link Setting.weight | `weight`} includes it. A `mean` channel's voices all scale
   * alike, so if their contributions stay the same, the mean holds until gain reaches 0. A patch
   * reading the scaled weight can change its contribution. A `last` channel switches off where its band says. Throws for a gain outside 0 to 1, and inside a patch, easing or signal.
   */
  gain: number;
  /**
   * The grid sampling reads round mix time down onto, in ms; 0 for none. See
   * {@link MixOptions.grid | `MixOptions.grid`}. Writing it sets a new grid from the time the clock
   * stands at, its cells counted from there, and 0 turns it off; the write is a host call the tape
   * keeps, so a seek back restores the grid in force then. Made after a seek back, while recorded
   * calls lie ahead, it keeps them as a `rate` write does: it stands over the recorded grids until a
   * seek, and once the mix plays past the last recorded call it is the mix's own and taped. On a
   * shared transport it is dropped there instead where the recorded calls left the transport on a
   * grid that differs, and the transport's applies. Live on a shared transport with a grid, the mix
   * reads the transport's, and writing a different one throws, while an equal one is kept for when
   * the transport's is turned off; on one without, the write is this mix's own. Throws for a grid
   * that is not 0 or a finite number above 0.
   */
  grid: number;
  /**
   * How much history stays in memory, ms of mix time: {@link HistoryOptions.ms | `ms`} as it stands
   * now, NaN without history. Written, it changes from here on, so a mix whose run grew can keep all
   * of it: a longer one keeps what is still held and lets go later, never bringing back what was let
   * go, and a shorter one lets go at once. The tape does not record it, and a seek leaves it. On a
   * shared transport, write the transport's. Throws without history, and for a length below 0 or NaN.
   */
  historyMs: number;
  /**
   * The host timestamp, from `timestamp` on, at which the mix next samples a new time: where its
   * clock, running either way, comes to the next boundary on its grid or to where the grid was set,
   * or, after a seek back, where the next recorded call plays again.
   * `timestamp` itself with no grid, and Infinity where its clock never gets there, as while it is
   * paused, or on a mix dropped from its transport, with a grid or without. A frame loop sleeps until it, as `ticker` does.
   */
  next(timestamp: number): number;
  /**
   * The mix time at host `timestamp`. Past timestamps use the recorded pace where retained;
   * future timestamps use the rate and ramp in force at the last sync. `rebase` and `seek`
   * shift the host timestamps with the current clock. A dropped mix's clock remains at its drop time.
   */
  time(timestamp: number): number;
  /**
   * The host timestamp at which the clock reads mix time `time`, the inverse of
   * {@link Mix.time | `time`}. Before `now` it uses the earliest timestamp in the retained pace;
   * ahead it follows the current rate and ramp, returning Infinity if the clock stops short.
   */
  when(time: number): number;
  /**
   * The merged pose for one subject at the synced frame, written into `out` when given. Without
   * it, each call makes a new object, so a host reading every subject every frame passes `out` or
   * reads by `pull`. An array `out` already holds for a `vec` channel, a `quat` that
   * runs on a lane, or a `color` that averages in OKLab or runs on a lane, is written in place where it is the channel's length, so a host that
   * kept one from an earlier probe into the same `out` sees it change: copy what has to outlast the
   * next probe. `out` is reset before any patch is read, so neither it nor an array in it may be something
   * a patch, weight or signal reads during the probe, or a delta one gives. To apply a pose to its
   * own subject, probe into a separate object and copy it over.
   * A channel without a rest is absent if no voice contributes to it. Declare its
   * pose field optional.
   *
   * Given {@link ProbeOptions | `role`}, it gives that role's blend alone over the rest pose.
   */
  probe(subject: I, out?: O, opts?: ProbeOptions): O;
  /**
   * A new pose initialized with each channel's rest, in kit order. The mix copies arrays, typed
   * arrays and plain objects. It uses other rest objects as-is unless the channel defines
   * {@link Channel.copy | `copy`}, which channels that mutate such values in place need. Use it as `probe`'s
   * `out` every frame. An `out` made as `{}` or
   * a literal shares V8's shapes with the host's other small objects, which can leave each number
   * written into it boxed; this one has a shape of its own, so the mix writes numbers into it
   * without allocating.
   */
  pose(): O;
  /**
   * Writes each subject's pose into arrays, one per channel. Subjects go in the order given, each
   * as `probe(subject, out)` gives it, without a pose object per subject. A channel of `n` numbers
   * takes `n` places per subject, side by side; one with no value for a subject writes NaN there.
   * Fastest while every voice runs on a lane, and when `subjects` is an array read again in the
   * same order: the mix remembers the last array's subjects by position, holding them until the
   * next `pull`, and skips looking up any still in its place. Throws when an array is too short for
   * the subjects. Editing the subjects array while a pull is running is unsupported.
   * A first retarget with `from: 'current'` uses the last two frames in which any pull ran for its speed.
   * A subject missing from either pull frame has no velocity from pull.
   */
  pull(subjects: Iterable<I>, into: Columns<O>): void;
  /**
   * Reads the mix at another mix time without moving its playback clock or pose. A read back
   * takes records loaded by `prepare` into memory, consuming the prepared page and possibly
   * moving the history horizon back. At the mix's own time it reads what
   * `probe` does, including host changes that take effect on the next read, such as `gain`. Ahead of the mix
   * it plays what is cued forward, with the calls the tape holds after a `seek` back, and while a
   * voice could carry state (a patch that steps or keeps state, a signal weight, or a channel with
   * band hysteresis), it reads each subject asked about at every known event on the way: each call,
   * and each mark `marks` would list. It throws
   * for the two a copy cannot take: a `drop` of a subject a motion patch holds, and a retarget or
   * push made before its voice met the subject. It reads at those events, not at every frame
   * between, so it cannot see a frame where a voice fading out at rest (`fade({ at: 'rest' })`)
   * would have rested and left: {@link Projection.assess | `assess`} calls a channel such a voice
   * still writes `held`. Behind it, with {@link MixOptions.history | `history`}, it takes recorded
   * state and calls through the last frame at or before `time` and samples at `time`. It throws
   * for a time older than the history reaches. Projection uses the current `reduce` answer, with recorded
   * reduced-motion transitions governing arc handoffs at boundaries already sampled. On a transport it
   * reads every mix on it together, so anchors across them answer. A `time` that is not a finite
   * number throws.
   *
   * Without {@link MixOptions.history | `history`} it reads back only where how the mix stands now says what it showed then,
   * and throws otherwise, saying why. Every voice has to play as it was cued and read by its clock
   * alone: no state, motion, live weight input, spatial weights or bounds, host reads, `from: 'current'`, anchor or owner, no
   * write to its handle, and no channel without a rest
   * at a weight that moves. The mix's rate has never been set. And `time` is no earlier than the
   * last cue, `drop`, `touch`, `announce` or `rebase`, or the last frame a voice left in.
   *
   * Given `{ frame }`, a number `seq` read, it reads that frame as it showed, as `seek` does; it
   * needs {@link MixOptions.history | `history`}.
   */
  project(at: number | { readonly frame: number }): Projection<I, O>;
  /**
   * Reads the mix over a window of mix time, `from` to `to`, as `project` reads
   * one moment: `trace.of(subject, channel)` gives that channel as points joined by straight lines.
   *
   * Where the mix's own {@link Mix.grid | `grid`}, or its transport's, is on all through the window and
   * {@link TraceOptions.grid | `grid`} is not given, the points are the steps the mix shows: at each
   * boundary or recorded call where the value changes, two or three points at one time, for the value
   * before and after. With a {@link TraceOptions.grid | `grid`} given, or the mix's on for only part of
   * the window, all of it is sampled. With the mix's off throughout, the points come as follows.
   *
   * Where every voice feeding the channel is a `keys`, tween, spring, glide, or wave voice whose shape is known
   * through the window, the points are its own breakpoints and the lines are exact. Elsewhere it is
   * read every {@link TraceOptions.grid | `grid`} ms, as many `project` calls would read it. A stretch eased other than
   * `linear`, or a tween, spring, or glide's stretch, is known but not straight: it is read on the grid, or with
   * {@link TraceOptions.bends | `bends`} given as its two ends and a {@link Bend}. A `steps` easing is straight between its jumps, which come as breakpoints.
   *
   * Exact needs, of each voice reaching the subject and writing the channel: a `keys` patch whose
   * stops are plain numbers, eased `linear` or `steps` (or any easing, with `bends`, but a function
   * of your own that starts or ends too steeply to tell from a jump), or a `tween`
   * with no retarget timed inside the window (one with no time counts from when it was made), a
   * `spring`, `glide`, or `fling` with none either, except a glide with bounds or a spring with no
   * damping, or a square, sawtooth, or triangle wave. A sine wave needs `bends` for an exact curved run. The
   * voice needs a number weight and no owner, anchor, role, blend, {@link VoiceSpec.within | `within`},
   * {@link VoiceSpec.stepMs | `stepMs`}, or `from: 'current'`. Fades and rate ramps can be exact
   * where their shape can be represented by lines or, with `bends`, bending stretches. The channel
   * folds by `sum`, or by `mul` from one such voice, and has no `bounds`. A stretch can fit up to
   * eight overlapping bends. The
   * window lies at or after the mix's own time, and the tape holds no calls ahead.
   * A trace is valid until the mix is next synced, cued, or touched.
   */
  trace(from: number, to: number, opts?: TraceOptions): Trace<I, O>;
  /**
   * Moves the mix to mix time `time` and plays on from there. It lands as the mix stood at the end
   * of that frame; where rate 0 held the clock at `time` for several frames, the last of them.
   * Needs {@link MixOptions.history | `history`} with a `tape`, which records the host's calls by the host time they were made
   * at.
   *
   * Back, the mix restores itself: controls, records, voices and marks as they stood then. Voices
   * that left after it are back on the handles the host holds, their {@link Handle.done | `done`} and {@link Handle.played | `played`} starting
   * over where they had settled since. Voices cued after it wait as `pending` until the mix plays
   * their cue again, and a write to the handle of one waiting changes nothing. Stateful voices
   * restart from the copy {@link MixOptions.history | `history`} kept nearest before it and step once to it, exact under
   * {@link MixOptions.stepMs | `stepMs`}. A subject faded out of a voice or dropped after it comes back with the record it had,
   * a motion patch's state included. Recorded input and host fields after it are let go: after a
   * seek back, signals and host fields read live again, and `assess` reports what they fed as
   * `held`. The positions given to `plot` and `reduce` are not recorded, and always read live.
   *
   * Forward, through a sync or a later seek, the mix plays the recorded calls again in the frames
   * they were made in: cues, handle writes, fades, retargets and pushes, its rate, marks, `mute`
   * and `drop`. A call the host makes while there are recorded calls ahead starts a new branch,
   * and the tape keeps the old future beside it. Four calls keep the recorded future ahead instead:
   * a `rate` write or a `ramp` steers playback through it, a {@link Mix.grid | `grid`} write stands
   * over its grids, and a {@link Mix.gain | `gain`} write is never recorded. `tape.switchBranch` picks a saved
   * future back. Playing past a
   * time again sends its events and books its marks and hits again.
   *
   * The host goes on passing its own clock: the next `sync` reads the moment sought plus the host's
   * time since its last sync. Throws for a time older than history reaches, and before the first
   * sync. With a history {@link HistoryOptions.store | `store`}, a time older than memory needs `prepare` first, or throws
   * `HistoryMiss` before anything moves.
   *
   * Given `{ frame }`, a number `seq` read, it moves to the end of that frame instead, which is how
   * a host reaches an earlier one of several frames rate 0 held at one mix time, for as long as
   * `history.ms` of mix time keeps them. The frame has to be one history still holds: not let go
   * with age, and not after a moment an earlier seek went back to. With a store, use
   * `prepare({ frame })` first for a numbered frame older than memory.
   */
  seek(to: number | { readonly frame: number }): void;
  /**
   * As `Transport.prepare`, for a mix made alone. On a mix on a shared transport it throws: call the
   * transport's.
   */
  prepare(time: number | { readonly frame: number }): Promise<void>;
  /**
   * The earliest mix time history reaches in memory. Seeking requires a history tape. With a
   * history {@link HistoryOptions.store | `store`}, a seek to earlier times needs `prepare` first.
   * NaN before the first sync or without history.
   */
  readonly horizon: number;
  /**
   * The mix clock at the last sync or seek. It is the time `seek` and `project` take; NaN before
   * the first sync. Host time at the mix's rate, less what `rebase` took out and `seek` moved.
   */
  readonly now: number;
  /**
   * The timestamp at the last sync, NaN before the first. Under a debugger hold this is the
   * hold's host time, which stands still at rate 0. Releasing the hold rebases it to the host.
   */
  readonly timestamp: number;
  /**
   * Mix time played by syncs since the mix began, each sync counting what it moved the clock on,
   * from the last sync or the seek since, and no more than {@link MixOptions.maxDt | `maxDt`}. A seek or a {@link Mix.rebase | `rebase`} adds nothing,
   * so it never goes back. A driver owing output per mix time owes the difference since its last write.
   */
  readonly played: number;
  /**
   * The mix time each sync played since {@link Mix.played | `played`} read `total`, oldest first, for a driver that must add
   * what each frame of a host's own loop would. Each is the step itself, which a difference of two readings of `played` can
   * miss by a rounding. A sync that played nothing, or too little to move `played`, has none. The mix keeps the last 256 steps;
   * what played before those comes as one step ahead of them. Throws for a `total` below 0 or past `played`.
   */
  playedSince(total: number): readonly number[];
  /**
   * The number of the frame being played. `seek({ frame })` and `project({ frame })` take it. Each
   * sync and seek that changes frames begins a frame with a higher one, so two frames at one mix
   * time differ. Seeking to the current numbered frame leaves its number in place.
   */
  readonly seq: number;
  /** The tape `history.tape` made, undefined without one. */
  readonly tape: Tape | undefined;
  /**
   * Whether every channel is at rest for this subject this frame. Apply the rest pose on the
   * first rest frame after motion, then skip writing while it stays at rest.
   * Once this mix has been asked `atRest`, a subsequent probe or pull of the subject this frame lets
   * it answer for the pose delivered to the host, without folding again.
   */
  atRest(subject: I): boolean;

  /**
   * A handle on every voice still in the mix, in the order they were cued. That includes pending,
   * live, frozen and fading voices; given a tag, only the voices whose {@link VoiceSpec.tags | `tags`} carry it. Each is the
   * handle `cue` returned for that voice, so a listed handle is `===` the cued one.
   */
  voices(tag?: string): Handle<I>[];
  /**
   * How fast the voices carrying `query.tag` move `subject` on one channel at the latest frame:
   * their velocities summed axis by axis. Only `replaces` counts starting velocity from a voice
   * starting for the subject at the replacement cue before its first frame. Each counts as its handle's {@link Handle.read | `read`} gives it, which is per
   * second of the voice's own time, times how fast that time runs in the mix's: its rate and its
   * owners', so a voice paused, sped up, or run back lends as the subject moves. Unscaled by its
   * weight or a fade; a motion, or a function patch with a {@link Patch.velocity | `velocity`},
   * lends, and any other patch, a voice writing another channel, one not yet reaching the subject
   * (inside its stagger, or before its first frame) and one done lend nothing. A number for a
   * channel every lending voice reads as one, else one per axis. A rotation (a `quat`, or a
   * `vec`'s quaternion member) sums as angular velocity, given back as a rate at the first lending
   * voice's rotation. Undefined where no voice lends.
   * Without `query.channel`, the one channel those voices lend on at that frame, and a throw where they lend
   * on two.
   */
  velocity(subject: I, query: VelocityQuery<O>): Value | undefined;
  /**
   * What the mix holds now, as plain data: its kit's channels, and each voice `voices` lists with
   * what it plays under, writes, plays in and is anchored to, and whether it runs on a lane. A tool
   * draws the mix's graph from it without reaching into the mix; it copies everything, so nothing
   * in it changes with the mix.
   */
  describe(): Outline;
  /** Anything still contributing, fading, or pending. */
  readonly live: boolean;
  /**
   * Whether another frame would change no pose, so a host's frame loop may sleep. It holds when
   * every voice is done, frozen at a steady weight, or a motion whose every subject has landed on
   * its target. A span whose children have all played keeps it false until the span's own `coast`, where
   * its `played` settles. An arc keeps it false when a future frame must retire the arc or one
   * of its parts. A steady weight is a number, a `level`, an `input` that has reported a change by
   * {@link Input.touch | `touch`}, a `peak`, `share` or {@link scale | `scale`} of those, or, in a mix with no
   * `history`, a `slew`, `lag` or `gate` over them that was read this frame and whose held subjects have all landed;
   * a change to the level or input under it wakes the loop. At rate 0 it is enough that every voice
   * not done has started, at a steady weight, with no anchor. On the `gpu` engine, a voice under an
   * owner or a staggered motion keeps it false until the voice is done, as the CPU cannot see where
   * the GPU's subjects stand. A change made since the last sync, a retarget or a rate included,
   * makes it false until the next. Always true on a mix dropped from its transport. Read as true, it tells the mix the host may sleep: a voice cued
   * with no {@link VoiceSpec.start | `start`} before the next sync starts at that sync, and a fade, a
   * voice's rate, ramp or seek, the mix's own `rate` or `ramp`, and a motion's change with no time
   * of its own count from it too, however long the loop slept. A `project` ahead reads them as
   * counting from the time it reads.
   */
  readonly inert: boolean;
  /**
   * Calls `fn` when a host call makes the mix need frames again after a sync. Such a call is a cue,
   * a fade, a handle's or the mix's rate, a seek, a `drop`, or a motion retargeted, or, once a
   * host read `inert` as true, a change to a `level` or `input` on a weight. It fires once
   * until the next sync clears the change, and never during `sync`; after a cue, a rate or a seek,
   * once the call is done, a seek's before its `onSeek` listeners. A listener that throws stops
   * neither the call nor the other listeners: its error is thrown again on a microtask. Returns a
   * function that unsubscribes `fn`. A frame loop sleeping on `inert` subscribes here to wake.
   * Subscribing throws while the mix is dropped from its transport.
   */
  onWake(fn: () => void): () => void;
  /**
   * Calls `fn` each time the mix is sought, by its own `seek` or its transport's, once the seek has
   * landed: the mix can be read at the time sought, before any sync, as a paused host scrubbing
   * reads it. A driver holding state of its own learns here what to take back. A listener that
   * seeks again ends the telling of this seek, so the last seek heard is the one the mix stands
   * at; one that throws stops no other, its error thrown again on a microtask. Returns a function that
   * unsubscribes `fn`. Subscribing throws while the mix is dropped from its transport.
   */
  onSeek(fn: (sought: Sought) => void): () => void;
  /**
   * Makes a call of a driver's own, `fn`, now, and keeps it on the tape beside the host's calls, so
   * the mix makes it again wherever it plays them again: forward past it after a seek back, and on
   * a branch `tape.switchBranch` picks. It is a host call like any other: made while the tape holds
   * calls ahead, it starts a new branch, and what the mix does inside `fn` is part of it, made
   * again with it rather than recorded apart. On a seek back to before it, the driver takes back
   * what `fn` did, by {@link Mix.onSeek | `onSeek`}. A mix `fn` makes on the transport is the exception: the
   * seek takes it off, and `fn` made again makes another, so take the mix from the latest run. What you
   * called on the earlier one yourself is not made again on it. A read ahead does not make `fn`. Without a
   * `history.tape` it only calls `fn`. Syncing or seeking this mix or its transport inside `fn` throws. With
   * a tape, a nonnegative rate write inside `fn` sets the recorded pace, even while a host drive is
   * active. A negative rate starts or adjusts a host drive when called live and is skipped on
   * replay. A later nonnegative rate in the same call also retargets a drive that call started.
   * An `fn` that throws is kept all the same, with what it did
   * before it threw, and its error thrown to the host; made again, its error is thrown again on a
   * microtask, and the seek or sync playing it goes on. A debugger holding the clock defers the
   * entire call until it frees the hold.
   *
   * `fn` is synchronous and runs between reads, so it may change the mix.
   * Finish async work before calling `call`. A callback the mix runs inside a read (a
   * patch, channel function, easing, motion parameter, weight signal, `within`, `target`, `stagger`
   * or `reduce`) may only read it: `probe`, `pull`, `atRest`, `velocity`. A call from one that
   * changes the mix or its transport throws.
   */
  call<R>(
    label: string,
    fn: (() => R) & (Extract<R, PromiseLike<unknown>> extends never ? unknown : never),
  ): void;
  /**
   * Takes the mix off the list debuggers read (see `watched`). It is for a host done with it, where
   * it would otherwise stay until collected. Stops every watcher, and frees a hold no other listed
   * mix on its transport shares. CPU playback continues if synced. Closing a GPU mix also
   * permanently ends its GPU output and releases its buffers.
   */
  close(): void;
  /**
   * Fades every voice out, each as {@link Handle.fade | `fade`} would with `opts`: the ramp is `over`
   * when given, else each voice's own `fade.out`, and `at` and `deadline` mean what they do there.
   * With `at: 'rest'`, `over` sets the ramp for owners, which begin fading immediately. Other
   * voices leave when they rest or reach the deadline.
   */
  mute(opts?: MuteOptions): void;
  /**
   * Drops the subject's state, including motion patch state and any fade out of a voice. The last
   * `pull` may still hold the subject until another pull, and history can retain it for a seek.
   */
  drop(subject: I): void;
  /**
   * Says that something a patch reads from outside the mix has changed since the last sync. One
   * such thing is a table its {@link Patch.at | `at`} looks a subject up in. The next probe calls the patch again
   * where it would have answered with what it read this frame. Given a subject, for that subject
   * only; with no arguments, for every subject. Explicit undefined selects that subject where I includes it. The clock stays where it is and no {@link Patch.step | `step`} runs again, and
   * it wakes a frame loop sleeping on `inert`, as any change does.
   */
  touch(...subjects: [] | [subject: I]): void;
  /**
   * The subject's index, which a {@link VoiceSpec.within | `within`} finder names it by. It is the one it has, or a new one.
   * It keeps it until `drop`, or, for an object, until the host lets it go. A dropped index
   * stays reserved while history can still reach the drop and can be handed out afterward. A newly allocated index has no position until `put`
   * gives it one; an index reused in a plot can take the position already in the array.
   */
  place(subject: I): number;
  /**
   * Gives the mix each subject's index and position at once, for voices cued {@link VoiceSpec.within | `within`} a ball. The
   * index is the subject's place in `subjects`, and `xy` holds {@link PlotOptions.axes | `axes`} numbers a subject, 2 by
   * default, `x`, then `y` and `z` where there are, in that order. It is read in place, so a host
   * moving its subjects writes into it and calls `moved`. Another call replaces the list and every
   * index. See `place` for when an index can be reused. A reused index reads the position
   * already in `xy`. A new index past the list has no position. Leave spare rows when replacing
   * subjects under history, or `put` throws when the index is past the array. `plot` throws for
   * an `xy` shorter than `axes` numbers a subject.
   */
  plot(subjects: readonly I[], xy: Float64Array, opts?: PlotOptions): void;
  /** Says the host wrote new positions into the array it gave `plot`. The next frame reads them. */
  moved(): void;
  /**
   * Moves one subject to (`x`, `y`, `z`), for a host where few move at once. It writes as many
   * numbers as `plot` gave axes, 2 with no `plot`, an axis left out as 0. It writes into the array
   * `plot` was given, so the host's array holds the move too, or with no `plot`, into the mix's
   * own, and the grid is built again only once many subjects have left their cells. For an
   * existing position, the host can also write the array and call `moved`. A subject with a
   * newly allocated index needs one `put` before array writes and `moved` make it visible.
   * Throws for a subject with no index or an index past the array `plot` was given.
   */
  put(subject: I, x: number, y?: number, z?: number): void;
  /**
   * A weight signal over the positions `plot` or `put` gave. It reads 0 outside the ball and
   * the clamped easing result inside it, from `ease(0)` at the inclusive edge to `ease(1)` at
   * the center, including at radius 0. The default linear easing gives 0 and 1 respectively.
   * The host moves or resizes the ball by writing to it. When a voice on this mix uses the
   * signal directly as its weight, the ball acts as its {@link VoiceSpec.within | `within`}
   * bound once positions exist. For a blend member this applies only if selector zero gives
   * it zero share. In other uses, the signal weighs by its source mix’s positions without
   * supplying a bound. A
   * subject with no position reads 0. The signal reads the ball at every read, but the bound
   * takes it once a frame, at the frame's first probe or pull of any subject: a ball moved
   * between two probes of one frame changes the weight of subjects inside the ball as the
   * frame found it, and reaches others the next frame.
   */
  around(ball: Ball, opts?: { ease?: Easing }): Signal<I, H>;
  /**
   * Puts a named mark on a score, for anchors to target as they target a voice's marks. A voice
   * placed `{ with: 'reply' }` waits until the host announces `reply`. {@link AnnounceOptions.at | `at`} is a timestamp on the
   * host's clock, default now, and may lie ahead, so a read ahead sees it. A mark stays while it is
   * ahead or while the mix's history reaches it.
   */
  announce(name: string, opts?: AnnounceOptions): void;
  /**
   * Every mark the plan knows between two timestamps on the host's clock, earliest first. They are
   * when voices start, are fully in, end their last pass, begin to fade and are gone, and what the
   * host announced. A mark nothing has fixed yet, such as the out of a voice that loops for good,
   * is not listed. A range overlapping compacted announcements throws `HistoryMiss` until that
   * history is prepared.
   */
  marks(from: number, to: number): Marked[];
  /**
   * When a voice plays its passes and when they show, in host time, as its clock, its owners' and
   * its anchors stand now. Where `marks` gives the moments a voice passes, this gives what lies
   * between them: how long a pass lasts, which way and how fast its clock runs, what its owners and
   * anchors cut off, and each subject's own passes. Pass the subjects to ask about where a voice
   * staggers or targets subjects it doesn't name. Their `stagger` and
   * `target` are asked as `trace` asks them. The mix may ask either again when it meets a subject, so
   * one that doesn't always answer alike can play by another answer than this gave. Nothing in the
   * mix moves. A clock the host turns or stops later makes a new answer, and so does a span fitting
   * its children again as one starts or ends. A voice that has left keeps its `rate` and
   * `pass` from when it left. Throws for a handle another mix returned, or for a voice that left and
   * a history store paged out.
   */
  timing(voice: Handle<I>, opts?: TimingOptions<I>): Timing<I>;
  /**
   * What a voice's placement waits on: for each side of it that has an anchor, whose mark that follows
   * and the host time it answers, and for a span's child, which one it was laid out after. While a side
   * can still move, it answers as the next sync will place it. Once the voice has started, its start
   * keeps what placed it, whatever its query would pick now, and so does its end once it fades out. A
   * seek back puts back what each followed then. Nothing in the mix moves. Empty for a voice with no
   * anchors, or one a seek took back to before its cue. Throws for a handle another mix returned, or for
   * a voice that left and a history store paged out.
   */
  waits(voice: Handle<I>): Waits;
  /**
   * Every event patches have sent since the last drain, earliest first. Where two share a
   * timestamp, they come in the order they were sent. A subject's events are made while it catches
   * up, which is when it is probed, so one nobody probes has sent nothing yet: promptness is the
   * host's, by probing. A stateless patch's {@link Patch.at | `at`} on a lane is the exception: it runs at the frame's
   * first probe for every subject probed that frame or the last. Events sent from a fixed
   * {@link MixOptions.stepMs | `stepMs`} interval carry that interval's end. Events sent from
   * a frame callback carry its sampled time. Time `rebase` took out sends nothing. Given a tag, it takes only the events
   * of voices carrying it and leaves the rest for whoever drains them. It throws inside a read, as
   * from a patch or an easing: a step that throws takes its events back. `E` is the caller's
   * assertion about the events it receives, unchecked.
   */
  drain<E = unknown>(tag?: string): Sent<I, E>[];
  /**
   * Hands the host each mark and hit ahead of time, against a clock of its own. The host can then
   * schedule the thing itself: a sound on an `AudioContext`, a MIDI message with a timestamp, a
   * video loaded before the voice that shows it starts. Booking runs at each `sync`, {@link BookOptions.ahead | `ahead`} ms
   * out, and a booking whose time moves is stopped and taken again. Nothing is booked twice: a mark
   * is known by its voice and which mark, a hit by its voice, index and pass. `project` books
   * nothing, and nothing about booking is replayed under {@link MixOptions.history | `history`}. A mix with no booker pays
   * nothing for it. `E` is the caller’s assertion about hit events, unchecked.
   */
  book<E = unknown>(opts: BookOptions<E, I>): Booker;
}

/**
 * What `plot` takes beside its subjects and positions.
 *
 * @category mix
 */
export interface PlotOptions {
  /** How many numbers each subject's position is: 1, 2 or 3. Default 2. */
  axes?: 1 | 2 | 3;
  /**
   * The size of the grid cells the mix finds subjects in, best near the radius the balls use. By
   * default, about two subjects a cell.
   */
  cell?: number;
}

/**
 * Where a seek landed, as {@link Mix.onSeek | `onSeek`} hands it over.
 *
 * @category mix
 */
export interface Sought {
  /** Mix time: where it landed. */
  readonly at: number;
  /**
   * The last frame it kept. A seek back lets go of every frame after it, so what a driver logged
   * in a later frame is from a future the tape makes again, as a history store's `cut` is told; a
   * seek forward keeps every frame, and this is the one it ends in.
   */
  readonly frame: number;
  /** Whether it went back. */
  readonly back: boolean;
}

/**
 * What `announce` takes besides the mark's name.
 *
 * @category mix
 */
export interface AnnounceOptions {
  /** Host time: a timestamp on the host's clock, which may lie ahead. Default now. */
  at?: number;
  /** The score the mark goes on. Default: the mix's one unnamed score. */
  score?: string;
  tags?: readonly string[];
}

/**
 * The code that does a mix's work: playing its voices and working out each subject's pose. `mixer`
 * is the one every mix uses by default. An engine names the kinds of patch it can play in `runs`,
 * and makes mixes with `create`.
 *
 * @category engine
 */
export interface Engine {
  readonly name: string;
  /** Which patch forms this engine can run. A voice it cannot run is refused at `cue`, by name. */
  readonly runs: ReadonlySet<'fn' | 'keys' | 'motion'>;
  create<I, O, H = unknown>(kit: Kit<O>, opts: MixOptions<H, I>): Mix<I, O, H>;
}

/**
 * What {@link Mix.velocity | `mix.velocity`} reads.
 *
 * @category mix
 */
export interface VelocityQuery<O> {
  /** The tag whose voices it sums. */
  tag: string;
  /** The channel it reads; needed where the tag's voices move more than one. */
  channel?: keyof O;
}
