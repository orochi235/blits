# Decisions

The owner's calls on blits that no other document records. Read it before re-proposing anything
below. Calls made on the design itself are in `docs/schema.html`; the playground's and the
DevTools extension's are in their READMEs.

## A dry read preserves the weight of the current delivered pose

When a nested `atRest` uses the general fold, a subject already read from the lanes in
this frame still reports the lane weights from its delivered sample. The first read
of a subject can still establish its weight.

## Mixed role vectors take a circular mean for angle members

Angle members contribute to the role's circular mean. Other members use their own
interpolation, including the members of a nested vector.

## Lane qualification follows live channel arithmetic

A read compares the callbacks used to qualify stock channels and their packed members
with the current callbacks, for each channel some voice has written: nothing already decided
rests on the others, and every probe pays for each one compared. Changed arithmetic rebuilds lane descriptors and crowd key rows.
Restoring stock arithmetic makes those channels eligible for lanes again.

## Pull treats intersecting shared buffer views as aliases

Distinct SharedArrayBuffer wrappers can refer to the same memory. For intersecting byte
ranges, pull writes rows in order and keeps each column's own values for later reads.
When a callback's pull reuses an enclosing pull's output, the enclosing pull saves its
completed values before the nested write. Retargets and watchers see what each pull read.

## Playback measures time spent running

A sync credits each mix only for the time it runs on its transport after joining. A recorded jump
skips time just as the original seek did. The mix's `maxDt` caps the resulting total once per sync.

## A booking pass uses one sync time

A booking callback cannot sync its transport. A seek listener may sync, and that nested sync
restores the enclosing sync’s wake suppression.

## Input signals own their dependency and notification metadata

Each call to `input` returns a fresh signal that forwards to the supplied reader.
Reusing a reader can then declare different dependencies without overwriting an
earlier input or creating a dependency on itself. Use the returned signal to
read or report changes. `input` of a weight that is split into its inputs already is split too.

## GPU subject clocks start afresh after a drop

Seeking between a subject drop and its first accepted GPU fold restores an
unmet subject. Its next read counts from its own since, including its delay.

## WebGPU readback waits for bounded staging

A channel without a held copy waits for one of three staging slots. Readers
of the same channel share the waiting copy. It uses the requested output
across a relist until another fold replaces it, then uses the newer fold's
values and subject list. A fold without the channel, closure, or device loss
resolves the waiting read with null.

## GPU readback follows the preceding attempted fold

A failed fold leaves no source for the next frame, and a backward seek
discards the old branch's source. Reading a channel keeps requesting copies
through control changes at the same sync, so a channel read after those
changes can still take the preceding fold when staging is available.

## Staggered GPU clocks must fit the relative pass in f32

The GPU clock corrects its division by at most one pass. WGSL permits 2.5 ULP of
division error, so the CPU folds a stagger once the relative pass can reach
2^22, after rebasing the delay window where needed. A finite loop's pass count
also bounds the relative pass. A rebased timing block packs the original delay
as the shader's absolute lag, rounded once on the CPU. Unrebased blocks use
their existing delay levels for lag.

## Earliest times in together spans

Each child in a `together` span starts according to its own floor. In a
`queue` or `stagger`, a floor also affects the children that follow.

## A sleeping clock write undone by an owner seek

A write made asleep is dated at the wake on the owner clock that was in force
when it was written. An owner seek can still undo the write by crossing that
boundary. The result follows the order of the same calls made awake at the
waking sync.

## Shader pass index range

The WGSL pass index is a signed 32-bit integer. A shader that reads it uses
the CPU while the visible passes or their stagger clock base exceed that range.
A seek into range can fold the voice on the GPU again.

## Private variables in shader helpers

A helper's private state lasts one voice's run for one subject. A generated function
resets the variables in module scope before the runner evaluates each voice.

## Shader table coordinates

Table helpers convert both coordinates to f32 before flooring and checking the bounds.
This matches the WGSL helper's argument types. Arithmetic in the calling shader still
runs at the precision of its runtime.

## Scope and home

- **Approach**: a mixer of tracks, chosen over a signal graph and over keyframes only (2026-09-15).
- **Engine seam**: an `Engine` interface with a `runs` set and `create`. One engine ships (`mixer`);
  others are sketched only to prove the seam, which the owner asked for explicitly.
- **First consumer**: all three klieg systems at once, ported as a pure extraction with the same
  arithmetic. A klieg baseline that moves is a defect in the port, not one to re-bless.
- **Home**: its own repo, not klieg's monorepo or weasel. Where a blits name collides with a klieg
  name, klieg renames if blits earns it; blits took `kit`, so klieg keeps `domain` (2026-10-05).
- **The gpu engine** (2026-11-02) is a parallel evaluator beside the stock mixer, not GPU lanes.
  A shader patch carries WGSL and a JS `at` side by side; the host draws from GPU buffers and `pull`
  reads back; it ships as the subpath `@msb235/blits/gpu` so it can use lane internals.
- **The gpu engine's math is compared with the CPU's, not generated from it** (2026-12-18): the f32 code
  differs on purpose. Its tables are keyed by the CPU's, and a test runs every block of its WGSL.
- **No prefix is reserved in an author's shader** (2026-12-18): generated names avoid the source's own.
  One of the kernel's names read undeclared is refused, since it compiled and read the engine's buffers.
- **A shader helper named as one of its tables is refused** (2026-12-21, the agent's call): `table_<name>`
  is the table's binding, and the body called the table where a helper called the helper. Refusing
  the clash gives the name one meaning, where letting either shadow the other leaves it two.
- **A musical layer is a companion on the mix's clock, not Tone's `Transport`** (2026-11-04), so
  seek, history and the panel reach it. Unbuilt: the package is to be cut from the Score
  explainer's singalong (`site/src/explainers/score/sing.ts`).

## Names

- **The vocabulary is called** (2026-09-29); `docs/vocabulary.picks.json` holds it. `contribution`
  replaced `influence` (2026-10-07); `arc` replaced `series` and `plane` was added (2026-10-22);
  `role` replaced `locus` (2026-10-26).
- **Name from the point of view of the thing that experiences it**, not the machinery that makes
  it (2026-09-27). That is why the mix's clock verb is `sync`, not `step`.
- **`duration`, not `period`** (2026-10-04): only a looping voice has a period.
- **`phase`** is the normalized position within a pass, formerly `t`.
- **`plot(subjects, xy, { axes, cell })`** learns the axis count from `axes`, 2 by default; `xy`
  keeps its name (left to the agent, 2026-11-12).
- **`seek`** names both the mix's and a voice's, as in a media player (2026-10-07).

## Behavior

- A channel averages while it uses a mean’s merge rule. Replacing its `lerp` changes how it
  averages. A vector averages while its merge rule and all its member means are still in place.

- A whole-array mean can declare its stored `width` in `mean({ width, lerp })`. The width lets
  `pull` reserve columns for each subject, even when no writer contributes a value.

- A read at zero weight turns off the channel’s band, including a dry read by `atRest`.
  A dry read of an already sampled subject leaves its published weight alone.

- **An ordered blend mode's rule is not a channel** (2026-12-23, the agent's call, scour
  `core.color.stacked-modes` D32): `overlay()` and the rest return an `OrderedRule`, which only `color()` and `ink()`
  take, since a number has no base to lay a layer over. As a `Channel<number>` it passed the type check in a kit
  and threw only at the first cue that wrote it, so the type now says what that throw did, and `kit()` and `mix()` throw. `multiply()`, `screen()`, `add()`, `lighten()`, and `darken()` do fold numbers, so they stay channels.
- **A `stagger` answer kept for replay belongs to a branch of the tape** (2026-12-23, the agent's call, scour
  `core.history.tape.tape` D34, D35, D37): each is kept with its place on the tape, and of the branches at one entry
  exactly one has its answers in the live journals. What was answered before two branches parted serves both, so those
  given after the entry and before a branch's first call belong to the entry, for every branch that starts later
  (2026-12-27, `core.history.tape.tape` D43). An answer's place counts its host time and frame, since a pause
  holds many frames at one mix time (D45), and one a replay gives again later keeps the place it had. A
  drop on a new branch ends the stay the answers ahead by then were for, so the next meeting asks.
- **A mix made inside a `Mix.call` leaves its transport once a seek goes back to before the call** (2026-12-27, the agent's
  call, `core.history.tape.tape` D46), as a voice cued inside one is `done`: the call made again makes another, so keeping
  the first left two, or, with a name, refused the second. The new one takes its slot, and a drop on the tape takes
  off whichever the latest run made. Other calls the host made on the first are left out of a replay.
- **An unsubscribed listener is not called again, the dispatch under way included** (2026-12-23, the agent's call,
  scour `core.history.tape.tape` D36): `onSeek` and `onWake` return a function that takes the listener off, and a host
  calls it to tear something down, so one more call reaches what is gone. A listener added during a dispatch still
  waits for the next.
- **A pull commits motion changes when it reads the owning row**. A fill can sample a quiet
  motion. Starts and due changes wait for the same read that would reach them with lanes off.
  A callback reading another subject's motion can still see its original stretch until then,
  including when it asks for an earlier time. This supersedes the 2026-11-21 decision to
  commit timed changes during the fill.
- **A speculative lane fill that throws leaves that frame to the general path.** Only the host read
  of the row that threw receives the error. Where no one row raised it, the general path can call
  the same function when it needs the answer.
- **The two seek-back changes in `3fd3eac` stand** (2026-10-18): `weightOf` reads 0 after a seek
  back until the subject is probed again, and a write to the handle of a voice waiting for its cue
  after a seek back is ignored.
- **A seek moves a voice's position, never its speed or direction** (left to the agent,
  2026-11-11): a span's refit leaves a playing child its handle turned back alone until its
  handle turns it forward, so a nested span sought forward while turned back stays turned back.
- **A child's `seek` or `rate` written while its owner runs back holds** (Mike, 2026-12-17: "ok, hold"), rather than
  being undone at the next frame. A change written while the owner ran forward is still undone when the owner runs
  back over it. Once the owner turns forward past such a write, the child goes on with it (left to the agent,
  2026-12-18): going back to its older clock there would undo a write made just before the owner turned, at the next frame.
- **Seeks of an owner made at one mix time count one by one, as a voice's own do** (2026-12-22, the agent's call,
  scour `core.time.map` D51): each clock written says when among all voices' it was, so a record an owner's
  first seek took short of its start begins again from there, though the next seek took it past. The order
  of the calls decides, whichever clock of the chain each was made on.
- **A child fades in from no sooner than its owner starts** (2026-12-22, the agent's call, scour `core.time.map`
  D52): an owner opened past the child's start, by a remap or a `seek` at its cue, used to spend the fade before
  the first frame that could show it. It counts from the owner's start, not from its cue, so a child that joins
  an owner cued late does not fade in again.
- **A seek doesn't move the fade in of a waiting voice that already shows** (2026-12-16): nor does a
  fit. Whatever moves its start, it counts from when the voice first showed, for every subject, so
  one first read later matches the rest.
- **The fade rule is settled when a voice opens** (`openWaiting` in `voice/records/held.ts`, 2026-12-16): was its
  start still ahead? Two other ways were tried and dropped. Setting it as the start later moves made the
  answer depend on whether a subject had been read (hardening seed 118), and changed what earlier frames
  read back. A voice that opens with its start already behind it fades from that start, as before, so a
  change at the very time it opens can still move its fade.
- **`project` misses a child in the frame a seek starts it** (2026-12-16), which is not a bug: it shows a frame as first read.
- **`mix.timing` stays** (the maintainer, 2026-12-16: "ok do that").
- **A subject's first `dt` counts from its `since`**, where its delay runs out or its voice starts,
  not from when it was first probed (left to the agent, 2026-11-12): a stateful patch already steps
  from `since`, and a weight signal reading `dt` then sees the same start on both engines. A subject
  first read while it holds its first frame on a voice running back gets 0 (2026-12-16): its `since`
  is ahead, or never comes, which gave `-Infinity` (the maintainer: "ok do that"). It also turns a finite negative into 0 where a later
  ramp turns the voice forward, judged the same hold. A voice running forward as it fades back keeps
  its negative `dt`.
- **`landed` counts a met subject not read since as its next read would show it** (Mike, 2026-12-16:
  yes; how, left to the agent, 2026-12-17). One the motion has numbered is judged by the run it
  holds; one it has not, by the stretch its first read would start (`Motions.ahead`), made and
  dropped at each ask, so a `from` or `velocity` that is not deterministic may be asked again.
- **A voice keeps its `stagger` answers for as long as history reaches** (left to the agent,
  2026-11-12), in the order it gave them, so a replay or a read ahead hands back what the live mix
  asked rather than asking again. A subject dropped and met again live is asked again, as the docs
  promise, and its replay gets that second answer. Not until the voice ends: a long voice would
  keep an entry for every subject ever dropped. Without history, an answer a `trace` or `timing`
  asked for lasts only its frame (2026-12-28, scour `core.voice.stagger` D25), so a subject met in a
  later frame is asked again. Before a GPU fold first meets a subject, a provisional target
  answer lasts only its frame. Under history the GPU planner can retain a provisional delay between
  attempts. A CPU meeting still decides.
- **A GPU voice keeps its `target` answers over a drop for as long as history reaches** (2026-12-28, scour
  `core.gpu.answers` D44). A seek back gives each registered subject the answer that stood at the frame sought, and lets go
  of any made after it, including the voice's first answer. Registration changes leave those answers
  in history. A record from a CPU meeting decides from the frame it replaces an answer. One dropped
  before the sought frame and still unmet then is asked afresh, with delays from the voice's kept
  `stagger` answers.
- **What a seek back keeps of a subject that left after its moment goes by what the subject had then** (2026-12-22, the
  agent's call, scour `core.history.seek.restored` D24 and D26). A record it had stays until it is read or dropped, however long
  that is: the seek undid the drop, so it is the subject's record now, and letting it expire would start the subject afresh.
  Where it had none, nothing is kept. A record first met later holds only `target` and `stagger` answers, so it goes
  once history has passed when the subject left.
- **Memory keeps a few numbers for each announced mark a store took** (2026-12-22, the agent's call, scour
  `core.history.paging` D68): its host time, mix time, frame, and number, so `marks` throws `HistoryMiss` only for a range that holds
  one. An interval per mix was smaller, and threw for ranges between two marks that held none.
- **A dropped mix keeps the numbers of the announced marks only the store had at the drop** (2026-12-24, scour
  `core.marks.listed` D21, D22, D23). With its own copy of the rest, they say which marks it heard. Neither a frame nor the
  next number tells that: marks are announced on both sides of a drop in one frame, and a drop the tape makes again comes
  after numbers already given to later marks.
- **A voice's past clocks are kept whole only so far back** (left to the agent, 2026-12-16): its
  latest 128 to 256, and every one a seek back within `history.ms` could return to. Of older ones it
  keeps those an origin can lie on, and past 256 of these joins neighbors, the shortest first. Times
  already in use stay exact: delays up to the longest met, where a voice freezes, its marks, and its
  children's own. Given up: a subject first met later with a longer delay than any before it, or a
  child cued later at a start its owner has long passed, is dated within the span of one joined
  pair, which grows with how long the voice has played (about 0.25 s after a minute of a rate
  written every frame, 8 s after twenty), as is anything a history store seeks back to from before
  `history.ms`; and where the times in use alone need more than 4096 clocks, they are joined too. An owner that runs
  back past what is kept whole reads the joined clocks, as near as they are. A child's older clock is
  kept whole where a control in the window ran on it, its owner having run back, with the changes its
  owner had yet to bring it to then; those written after it are not kept for that, or an owner sent
  back each lap would keep every clock of every lap (2026-12-24).
- **Every valid spring constant has a closed form** (2026-11-25). Only a non-positive mass, a
  negative constant or a non-finite one is refused. Stiffness 0 coasts as a glide of
  `ms = 1000 · mass / damping`, its target ignored; stiffness and damping both 0 drift at the
  velocity given, and a drift within `settle` counts as stopped for its whole stretch, so it never
  creeps and then snaps (left to the agent).
- **A motion takes its arithmetic from the channel it writes, never from per-call ops**
  (2026-11-25). A closed form is `target + d₀·c₁(t) + v₀·c₂(t)`, so it needs only add and scale in
  the channel's space: numbers, `vec` and oklab `color` as they are; `ink`'s hue in LCh; `quat` on
  the rotation vector from a base; `affine` on its parts, as its `lerp` goes. A value blits cannot
  write as numbers is encoded at the consumer's boundary (weasel's `axesOf`), since the tape, lanes
  and GPU all need numbers. Left to the agent, same day:
  - An `angle` motion (and a `vec` of angles) keeps its value continuous and lands a whole number of
    turns from a target given the long way, rather than jumping at release to keep the target's
    number. The target is rewritten when a stretch is released, so the stretch stays a line and runs
    on crowds, lanes and the GPU as before. A glide's rest is no target, so a fling turns as far as
    it carries.
  - A `quat` motion's velocity is the quaternion's rate of change, as every other motion's is its
    value's, not an angular velocity. A spring or tween's base is its target on the sphere's side
    nearest where the stretch starts, so its value never flips sign; a glide's base is where it
    starts, so a fling may turn past a half turn.
  - An `affine` stretch starts from whichever of a matrix's two parts forms, `[θ, k, sx, sy]` or
    `[θ + π, −k, −sx, −sy]`, lies nearer the target's parts (summed distance), so a spring whose
    scale overshot past 0 plays on through a retarget rather than spinning half a turn. Where both
    scales overshot, the numbers are those of a half turn, so the stretch let go of says which form
    it was in (2026-12-27, scour `core.geometry.turns` D19). The new one keeps that form only toward
    a target of the same hand within a quarter turn of the last, a push included. Kept toward any
    target, a spring sent back from a mirrored one would spin half a turn. The turn is measured from the last
    target, not from the rotation shown. A target scaled to 0 on one axis is of either hand, and one scaled to
    0 on both has no rotation: a motion or `lerp` to or from it holds the other end's. In a `vec`, only the first
    24 affines carry a form; any past those start from what their matrix shows. With length or per-axis
    settling the joint pose decides when a retarget stops inheriting a member’s overshot form. A tween
    therefore matches `lerp`, which always takes the first form, except where the second is nearer,
    as from a mirrored transform; a rotation with unit scales always keeps the first.
  - Motions on `quat`, `affine` and `ink` stay off crowds and the GPU, as `ink`'s already did, and a
    glide on them refuses bounds.
  - The change is marked Breaking in `CHANGELOG.md` (from 0 to 360 a tween on an `angle` no longer
    turns), so a release carrying it is 2.0.0 unless the owner rules it a fix. No consumer in
    `~/src` cues a motion on an `angle`, `quat` or `affine`.
- **Spans** (2026-10-07): fit strategies over a constraint solver or a host helper; `overrun` is
  opt-in and never the default; joins are `all`/`any`; the children's hints are plain fields on the
  spec, not under `give`.
- **`within` on a constant weight stays refused**, naming the recipe
  `weight: mix.around(circle, { ease: { steps: 1, jump: 'start' } })` (2026-10-26). Unbounded voices are not
  to be deprecated: klieg's lighting and wod's transitions are unbounded by design.
- **`numeric@1` kept its version when lanes took `color({ lerp: 'oklch' })`** (2026-10-25): an older
  copy folds that channel as `'own'`, which is correct.
- **The finder commit `4350a86` keeps its 10–13% cost on the glow rows** (accepted 2026-10-29;
  re-measured 2026-11-21). Profiles, GC traces, pretenuring flags and record layout were all ruled
  out (`bench/README.md`, "Tried and backed out"); no lead is left.
- **A change made on a sleeping mix starts at the next frame, as a cue does** (2026-12-02).
  `src/engine/time/transport/doze.ts` does it per voice; the mix's own `rate` and `ramp` wait on the transport
  (`dozedRamp`) and are made right after the next sync.
- **A callback that runs inside a read may read its mix but not change it** (2026-12-08). A patch,
  channel function, easing, motion parameter, weight signal, `within` finder, `reduce`, `target` or
  `stagger` may `probe`, `pull`, `atRest` or ask `velocity`; a call that changes the mix (`cue`,
  `blend`, `span`, `arc`, `mute`, `rate`, `ramp`, `seek`, `sync`, `drop`, `touch`, `drain`, `onSeek`, `onWake`, making a
  mix on a transport it shares, a handle's
  writes, and a motion patch's own `to`, `push` or `set`, which changes every mix it plays on
  (2026-12-08)) throws. Listeners that run between reads (`onWake`, `onSeek`, `Mix.call`'s `fn`, a
  booker's `take`, ticker callbacks, watchers) keep their documented freedoms. A callback that
  throws still leaves the mix usable: the repairs after a throw stay.
- **A motion patch keeps one channel arithmetic while any voice plays it** (2026-12-23, scour `core.voice.due` D31, D32).
  Its voices share one set of stretches, so a cue on a channel of other turns, space or known kind is refused
  from the first cue, on any mix, not from the first read, and the last cue does not win. A channel with no rest is a line of a kind
  it does not say. Once its voices have left and it holds no run, the patch may move to another channel.
- **A subject in a motion patch several voices play is on the clock of the latest cued that has met it, on any mix** (2026-12-28, scour
  `core.motion.motions` D25, D26, D36). `read` with no time, an untimed change, its stamps and its place on a tape all go by that voice,
  so one change belongs to one mix. Where none has met it, the latest cued that reaches it stands in. A subject faded out of the latest
  cued voice is brought back there, as `to` promises, over one an earlier voice still plays.
- **An explicit-time read on a retired motion handle follows the patch’s retained history.** The handle still limits reads to subjects its voice reached.
- **A stepping patch uses its clock-driven signal’s pre-step weight at a sampling time.** Repeated reads reuse the signal base and apply current gain, fades and owner weights.
- **A motion patch keeps a stretch until every voice that may read it is past it** (2026-12-28, scour `core.motion.motions` D37): those
  playing it on any mix, and those a mix's history still holds. Each mix's frames and times count only for changes made on its own
  clock; a change from another is placed by voice time alone, in a projection and a seek back too. A patch two mixes play keeps
  what the slower of them has yet to reach, however long the other runs ahead. At the same voice
  time, the last write or wake wins across clocks. Replay keeps the order of recorded events.
  Paged runs and stretches retain plain clock tokens and session-scoped event orders. A clock that
  cannot be resolved is foreign to every live clock.
- **Two voices that replace cannot share an unread motion patch on one subject where either took a velocity** (2026-12-25, scour
  `core.voice.cue` D43). The patch keeps one run a subject, which starts at one velocity, so the later cue wrote over what the
  earlier took. Summing them was the other choice, and counts the sum twice where both voices fold the run. The later cue is refused
  whole, on any mix. A voice the cue takes out does not count, and the tape plays again what was taken without asking.
- **`keyOf` is asked for a subject's key once, and the mix keeps it** (2026-12-23, scour `core.voice.records.held` D15).
  Keys are unique for the session, so one answer stands. Paging and letting go of a subject file by the key it
  was met under, even where the host's registry has forgotten it since. A `keyOf` that throws is asked again.
- **What blits copies has a limit, and past it nothing is a defect** (2026-12-15). The table under
  "What a mix copies" in the patch library guide says what is promised. A difference from
  `structuredClone` that shows only with proxies, objects from another realm, replaced built-in
  methods, getters that change their answer or other values as they are read, or properties added to
  arrays and buffers is not owed, though what the code does with them today stays. Nor is a mutation
  `checkPatch` misses in those, in private state, or in weak collections.
- **The engine's own copies keep a class instance by reference at any depth** (2026-12-28, scour `core.mix.debug.clone` D97, D98).
  `structuredClone` gives back a plain object without the class, so a pose typed to hold the instance lost its methods, nested or as
  a kept sample. The other choices lose more: rebuilding one with `Object.create` breaks its private fields, and refusing it breaks
  kits that work. A patch that changes an instance it returned changes what history holds, which the guide warns of. An instance of a
  subclass of a built-in, such as `Date`, counts too. Arrays and buffer views are copied whatever their class, since a fold writes
  into them. A debugger's snapshot still flattens an instance, as `Cloned` says, so it does not change under the watcher.
- **`checkPatch` counts a function's own data as state, but not its code** (2026-12-21, the fixing agent's call). A
  function's methods, accessors and `prototype`, and everything on a class, are code a state may name and share:
  `Array` has writable methods and a configurable accessor, so counting those refuses a patch for naming it. A value such as a `count` on a callback still counts. A patch that swaps a shared function's method goes unseen.
  One rule decides this wherever functions are copied, compared, or looked through (2026-12-23, the agent's call, scour
  `core.deep` D40, D43 and D44). A clone that copies a callback with its data passes where the source, name, length and `prototype`
  read the same, since a clone that shares it is refused and one of the two has to pass. What a closure or a bind holds
  cannot be seen. A function that carries no data has nothing to copy, so it must be the same function.
- **`checkPatch` takes a view a subject holds for the bytes it views** (2026-12-28, the scour ruling, `core.deep`
  D50). Node's small Buffers share one pool, so comparing the whole buffer blamed a patch for a scratch Buffer of its
  own. Bytes no view covers are the subject's only where it holds the buffer itself. The cost is that a write past a
  view through `view.buffer` goes unseen.
- **Patch checks compare viewed ranges in subjects, state and deltas** (scour `core.deep` D54, D56,
  D57, D58, D59). Snapshots keep overlapping ranges together and copy just the bytes those ranges
  view. A clone can separate disjoint views. A write through `view.buffer` past every viewed byte
  goes unseen unless the graph holds that buffer separately or the buffer carries own properties.
- **Patch mutation checks track record key order** (scour `core.deep` D60). Equality across independent
  states compares record keys by name. Use a Map or array when ordering is part of the value.
- **To `checkPatch`, a shared buffer is its memory, not its wrapper** (2026-12-28, the scour ruling, `core.deep` D47). Two
  `structuredClone`s of one `SharedArrayBuffer` are two objects on the same bytes, so a clone that gives each its own memory
  splits what the state shares. The checker finds them by writing a byte, so only a state with two or more is probed.
- **Numbers are checked where they are given, not each frame** (2026-12-08, the agent's call on the
  owner's ask for stricter input over fuzzer fixes). A constructor or `cue` refuses an option its
  docs put out of range with a `RangeError`, `blits: <constructor> <option> must be <rule>, got
  <value>`; `test/input-contract.test.ts` lists each. A number that arrives each frame or each
  retarget (a patch's output, a signal's reading, an easing's answer, a motion's `to`, `set` or
  `push`, `level.set`, a `place` coordinate) is garbage in, garbage out: NaN in may give NaN or
  another wrong number out, and no recovery is owed after. A value this refuses, or garbage out from
  garbage in, is not a defect. Guards that keep one bad number from hanging the engine, throwing, or
  leaving state wrong after the inputs are sane again stay (a follower holding NaN, the grid's
  non-finite places, NaN as the probe rows' "none").
- **A pending voice whose rate turns starts from the end its new rate says** (2026-12-11): from 0
  going forward, from its end going back, since nothing has played that the flip could continue
  from. A `seek` given at cue keeps its place.
- **Under a drive held at rate zero, host time is `drive.wall`** (2026-12-11), which moves with
  syncs, so a voice waiting on a host-time start lands as it would live. Each landing begins a new
  frame at the held mix time, as a stirred member does, so a seek back finds the frame before it.
- **Host time goes on past a drive's end** (2026-12-11): when a drive ends, `u` resumes at the host
  time the drive reached, the mix clock held across the gap, so a host-time start lands on time.
  Frames recorded after the drive have `u` values ahead of the ones its seeks restored.
- **The lane cases of "unmet since the seek" (`metSeq`) are dropped** (2026-12-11): they did not
  reproduce, and every lane read that computes a delta stamps the mark through `remember`.

- **A trace kept across a `gain` write reads the new gain** (2026-12-22, the agent's call, scour `core.trace` D33). A gain
  takes effect from the next read on every path, and is not among the things that end a trace. It goes by the epoch held
  poses go by (`mix/held-poses.ts`), so it lets go of its poses and plans together whenever a read could answer otherwise.
- **A trace after a seek back takes its grid from the replay** (2026-12-22, the agent's call, scour `core.trace` D41), as its
  values come from there, over only dropping `exact`. It lists the cells of a copy the recorded calls to the window's
  end were made on, a host's grid held over the tape winning there as it does in `project`, and steps at each call too,
  since one can cue or drop a voice inside a cell. A window behind the mix, where a host touch is no call, or with the
  grid off for part of it, is not called exact.
- **Writing a grid the interval it already has starts its cells anew** (2026-12-23, the agent's call, scour
  `core.time.grid~b1` D15), over ignoring the write: `Mix.grid` says a write counts its cells from the clock's time, and a
  host that writes one means a cell to start there. Only a write that changes neither interval nor origin, or turns off
  a grid already off, does nothing.
- **A grid set under a reverse drive starts where it was written** (2026-12-23, the agent's call, scour
  `core.time.grid~b1` D18), over starting wherever the drive ended. Until the clock comes to that time again it stays held and
  off the tape, whose calls are made at the present. A seek drops it, as it does any held grid, and so does a new write.
- **Debugger grid edits sit over host grid writes.** A debugger edit takes effect immediately.
  Host writes and tape replay validate against host settings. A live host write clears debugger
  edits on the mixes it reaches, while replay and promotion leave those edits in place.
  A host write starts its own cells even when its interval equals the debugger’s.
- **A grid held on a mix stands over one recorded later on its transport** (2026-12-23, the agent's call, scour
  `core.time.grid~b1` D12), over the transport's always winning: `Mix.grid` says a grid written after a seek back stands
  over the recorded ones. A transport's grid the host holds too wins as it does live, as does one already on when the mix's
  equal one was written. A mix's held 0 only turns its own off. Past the last recorded call a recorded grid wins a conflict.
- **An index a seek back takes from a subject is held while the tape can make its `place` again** (2026-12-23, the
  agent's call, scour `core.history.seek.store` D36): on the branch it stands on or any `switchBranch` can pick, and no
  longer. Freed as soon as a new branch starts, it could go to another placement, even of the same subject, whose `put` would move the first one's
  position before the host picked its branch back. Held for as long as history reaches, a host that keeps seeking back and
  placing within the window takes a new index each time. With no tape nothing is made again, so it is freed at once.
- **A member grid must agree with preserved transport settings ahead of a rewind.** Joining and
  writing a member grid check the transport’s retained future grid marks. A join also checks
  future taped grid writes, including writes inside recorded calls, because its initial setting exists during replay. A later member write
  held over the tape follows the usual promotion rule.
- **A shared transport with no history keeps every grid it was set** (2026-12-23, the agent's call, scour
  `core.time.grid~b1` D16), over trimming them to the clock as a mix's are: once its last mix is gone it runs and seeks back
  anywhere, and which grid it read there turned on when it last synced. A new one replaces those at or after its own time.
- **`mix.mute` does not restart a physics world** (2026-12-27, the agent's call, scour `rapier.physics~b1` D68): the
  world's voice is the driver's own, which no host cued, so muting fades what the bodies show and the simulation goes on.
  When that voice ends, its successor begins from a copy of the last state, on the same step grid. Beginning empty would
  add each body again at its starting pose, or not at all once its call had left the log.
- **`grid` is a rounding layer, writable like `rate`** (2026-12-11), named over `snap`, `frames` and
  `quantize`. An ambiguous grid is an error. Steps follow the rounded gap, and a host call is stamped
  at the rounded time, so a cue between grid points shows from its cell's start. A grid write after a
  seek back keeps the tape ahead, as a rate write does.
- **A kit refuses channels named for inherited properties, and a delta's inherited fields count**
  (Mike, 2026-12-08), as at 1.8.2.

- **Options that exclude each other are read once, where the host gives them** (Mike, 2026-12-18: "i'm ok with those
  changes as long as they make the engine more correct"). A reader refuses two forms, or none, takes a field left
  `undefined` as one left out, and gives the engine a tagged value. One exception: a fade's `subject` given as
  `undefined` throws, since a lookup that found nobody would fade the whole voice (Mike, 2026-12-18: "yes to throw").
  The readers are `readAnchor` and `readSpec` (`engine/time/anchor.ts`),
  `readFade` (`engine/voice/fade-options.ts`), and `readEasing` (`values/motion/easing/easing.ts`). Public types keep
  their field names and mark what a form excludes `?: never`. `test/option-readers.test.ts` refuses a second reader.
  A set checked in one place everywhere keeps its type, since a union there would break callers and fix nothing: a
  voice's `subjects` and `target`, its `start` and placement, a mix's `transport` and `history`, a glide's `bounds`, a
  show cue's `length`, `end`, and `freeze`, and a ticker's `grain: 'timer'`, which wins over `raf`.
  Design: `docs/superpowers/specs/2026-12-18-option-unions-design.md`.

- **A public object's phase is set in one place and asked in one place** (2026-12-18, "i'm ok with those changes as
  long as they make the engine more correct"). A dropped mix reads by a stopped copy of its clock, and
  `voice/phase.ts` makes every move of a voice between on, parked, and over. A handle facade per phase was not
  built: a host holds one handle across the seek that brings its voice back. The rules are in
  `docs/superpowers/specs/2026-12-18-lifecycle-design.md`.

- **Types are strict where a kit, a cue, and a blend take a channel or a patch, not on `Channel` and `Patch`** (2026-12-18).
  Making their callbacks function properties was tried first: it refused `vec(3, sum())` for a `number[]` pose and gave 440
  errors here, most of them correct code. `Merges` and `PatchFor` ask only for what would play wrong.
  `PatchFor` checks the subjects and hosts of all playback callbacks. An explicitly limited arc
  part leaves the subject to its list or predicate but still checks the host.
- **A channel with a `scale` and no `rest` is refused when it is cued or folded, not by its type** (2026-12-22). With nothing to
  fade toward, a weight only switches the channel, so the `scale` never ran and a voice at 0.5 contributed in full. A
  union on `Channel` would break callers for a check made once where the kit is first used.
- **A subject is not counted as placed by `moved()`** (2026-12-18): a written position cannot be told from an unused zero, so
  unplaced subjects would appear at the origin. **blits keeps copying more than plain data** (2026-12-18): cutting it would
  let a fold write into a channel's rest. Both had been parked for a major, and were dropped.

- **A velocity a mix gives out is per second of mix time; a handle's `read` stays in its voice's own** (2026-12-21, the
  agent's call, from weasel's scour ruling on animator's path voices). `mix.velocity` scales each voice by its clock speed
  through its owners, and `replaces` divides the sum by the replacing voice's. One cued at rate 0 takes the sum as at
  rate 1, the speed it carries on at once it moves: its own-time speed has no value while it is paused.
- **Triage's questions, ruled by the correctness rule** (2026-12-21, the agent's calls under `CLAUDE.md`'s "Correctness
  comes first", each a scour defect sent to a person):
  - **A pull that throws partway commits nothing for the rows it never read** (`core.lanes.pull.trail` D41). The
    A motion commits where the read reaches its voice, even in a row whose later voice
    throws. Later rows leave their changes waiting. A nested read follows the same rule.
    The rows before the one that threw are in the host's arrays, so a retarget leaves from them (2026-12-25, scour
    `core.lanes.pull.pull` D42).
  - **A child sought back after its end reports the `coast` it has yet to reach** (`core.time.map` D38), as a voice with
    no owner does: `crossing` cuts history at the newest rebuild along the whole chain, not only the topmost owner's.
  - **A Bézier whose f32-packed curve strays from its f64 one runs on the CPU** (`core.gpu.wgsl.authored` D42):
    eligibility samples the packed curve against the exact one at the twin check's tolerances (`src/gpu/twins.ts`,
    1e-4 relative, 1e-3 absolute) and refuses it past them, rather than run a curve that is not the one asked for.
    The kernel reads its progress in f32 too, so each sample is compared over every input that rounds to it (2026-12-28,
    scour `core.gpu.timings` D38): `[1, 0, 0, 1]` packs exactly and stands still at its middle, where half an f32 step of
    progress moves it 2e-3. A jump in a `linear` or `steps` easing is not held to this, as it moves by a step at most.
    A `linear` easing goes by the same rule, a segment at a time (2026-12-22, `core.gpu.wgsl.authored` D54), so a doubled
    input is still a jump the GPU takes.
    Two inputs that round together go by it as well (2026-12-28, scour `core.gpu.timings` D47): a plateau between them stays
    on the GPU, and a steep ramp, which packing makes a jump, does not.
    Keys apply this rule to their segments in the voice clock, scaled by the values they interpolate.
    Track delays, stops and easing edges are mapped to that clock before rounding. A GPU phase that
    rounds onto an easing jump counts as reaching it.
  - **A mix forgets the primitive subjects read before its first sync once it first samples** (`core.mix.probe` D36):
    the set grew for the mix's whole life, and from the first sample the debugger's `knows` reads the chains.
- **The kernel's `Subject` and `Out` structs name their members as the author did** (2026-12-22, the agent's call, scour
  `core.gpu.wgsl.authored` D50), so a copy of either works as WGSL says it does. They had prefixes, which only a member
  read straight from `subject` or `out` was given. Following aliases through the source would have been a second type
  checker, and refusing a copy would have refused valid WGSL. Each runner receives its own projection of the storage
  row, with only the fields it declared. Direct reads of undeclared fields are refused at construction. A name WGSL
  reserves gets an escape prefix absent from the shader and its declarations, and works read directly.
- **Whole-color GPU extrema compare the difference in lightness directly.** The GPU transforms the
  difference in linear RGB and divides each cone difference by the corresponding cube-root factor
  before applying the OKLab lightness weights. Equal colors keep the base. RGB packing can still
  change the ordering before the comparison sees it.
- **GPU norms keep a scaled two-part sum of signed powers until the last contribution.** Each norm
  axis takes its root once before bounds. Powers through 64 retain the weighted product error
  and scale the powered sum by a binary exponent. Rescaling uses a binary shift, so equal and
  opposite fractional powers cancel regardless of when the scale changes. Higher powers use
  the largest magnitude as their scale so normalization cannot overflow the power.
- **A hard mix on the GPU takes a sum up to 2^-25 short of 1 as 1** (2026-12-22, the agent's call, scour
  `core.gpu.wgsl.channels` D36). That is as far as packing alone can bring two numbers that add up to 1, such as 0.1 and
  0.9, which came out black. It replaces D11's exact comparison, which kept 0.5 with the f32 just under it black: 0.5
  plus and minus 2^-26 pack to that pair too, and do add up to 1.
- **A GPU angle contribution within half an f32 step of an odd half-turn reads on the cut.**
  The fold uses both parts of the authored turn to measure the gap. A value on the cut
  contributes the negative half-turn, including a shader value whose precision cannot distinguish it
  from that edge. Packed keys keep an authored positive-side value outside this band.
- **Two role members that face each other across the wheel run on the CPU where f32 would turn them the other way round**
  (2026-12-22, the agent's call, scour `core.gpu.wgsl.channels` D32 and D34). Held there, they would stay half a turn wrong
  for as long as the voices last, and the kernel cannot get back the side that packing lost. It is asked of each pair of
  `keys` patches' stops, once. Values moving through the opposite point, those a shader or a motion makes for each subject,
  and a third color folded with what two before it made are not asked about, and stay on the GPU: the CPU cannot know them
  without folding the channel itself.
  A stepped or flat linear angle key also stays on the CPU where f32 moves a held level across the half-turn cut.
  Smooth angle keys interpolate a signed offset from the cut, so the partial-weight fold sees
  the same side even when the angle itself would round across the cut. Each vector axis carries its own offset.
  Angle tweens use the same reconstruction with split offsets from a cut, retaining whole turns
  through interpolation and separate canonical values for both endpoints.
  Two angles exactly opposite turn by which weighs more, so their weights are asked too (2026-12-28, scour
  `core.gpu.timings` D36): each fold compares the pair's weights now, and the channel stays on the CPU while f32 orders them
  otherwise than `meanTurn`, which calls two within 1e-9 of their sum equal. A weight read per subject has no one order,
  so such a pair stays on the CPU whatever it reads. A staggered fade still advancing for any subject counts
  as a per-subject weight. A held arc near the half-turn cut is also checked at the fold's actual weights.
  If several distinct held arcs need this check, the pair stays on the CPU so eligibility need not scan the stops
  every frame.
- **A voice at weight 0 keeps its channel on the CPU where the subjects it meets decide its end** (2026-12-28, scour
  `core.gpu.answers` D47): an unnamed stagger on a voice that ends, or one that gives a negative delay. The CPU meets a
  subject at any weight and moves the end by its delay, which a GPU fold does not. Moving it from the fold would have made
  the end depend on which subjects are registered. It is the refusal the same voice has at any other weight.
- **A twin check is done with a runner only on a subject whose whole value that runner gave, at weight 1** (2026-12-28,
  scour `core.gpu.timings` D41, D43 and D45). A fold several runners share says nothing certain of any one: errors can
  cancel, and a faint one passes. Its agreement leaves each check open, and its mismatch is reported once for that set of
  runners as one of theirs. Voices that always overlap, or never reach weight 1, are sampled every fold, which costs only
  development builds. Agreement at a bound or an extremum's rest also leaves the check open,
  since the fold can mask a difference in the runner value.
- A matching authored shader is checked again for each bound patch. A confirmed lone mismatch is
  reported once per runner and output. Composite evidence is weakly held by every contributor, so
  an overlapping patch's departure can release its check once the patch is collected.
- **A twin mismatch is confirmed only once every voice it took from is evaluated somewhere else** (2026-12-28, scour
  `core.gpu.timings` D40): at another phase and pass in f32, or another time for a motion. For
  a staggered voice, samples must be separated by more than the shader's clock uncertainty,
  including an edge snap. The mix's time said nothing of
  it: a voice sought while the mix is paused has moved, and one held at rate 0 while the mix runs has not. If nothing
  moves, the check stays open and says nothing, since what looks like a wrong shader may be one rounding across a jump.
- **A motion's GPU row carries how far each axis is released from its goal, and when a bounded glide crosses its edge.**
  Both are worked out in f64, since packing the release and goal first can change the distance by
  more than `settle` or the distance left to an edge. Separate f64 release margins preserve
  which side of the distance and speed thresholds the run starts on, without changing the
  solver's distance or velocity. Axis margins are absolute differences and length margins are
  scaled squared differences. Near the release threshold the shader adds the changes since
  release, including zero speed change for a drift. An exact answer is worth the wider row.
- **Each GPU law gives how far an axis has come as well as how far it has left** (2026-12-22, same scour, D49, D51 and D55),
  and the place is taken from the nearer end. `y - y0` has a form of its own in each law, with no subtraction of near
  numbers, rather than a wider float for all of it. The speed change uses the same approach
  for the settle comparison.
- **Bounds that change under a fling's drag leave the subject where it is held** (2026-12-21, the agent's call, scour
  `core.fling` D40, D41, D49). The drag starts over from there, at the pointer's last place. An edge that moves in past
  the subject brings it to the farthest a drag could hold it, not to where a drag of the same length would have put it,
  so it moves as little as `give` allows; the fling's speed leaves that jump out. One caught out past `give` stays put.
- **A subject caught past an edge follows an inward drag exactly, and stays put outward** (Mike, 2026-12-24, scour
  `core.fling` D92), however far past it is. The drag used to be worked back through `resist`, which grows without limit
  near `give`: one caught 118 past with a `give` of 120 barely moved, and one at 120 followed the pointer. This holds
  too where the edges change mid-drag. Each inward move advances the grip, and movement resumes
  once the pointer gets back to that grip.
- **A fling captures the pointer once its press is a drag, 4 px along its axis** (Mike, 2026-12-24, scour `core.fling`
  D86). A capture on the press took the click from links and buttons inside the target. The press still stops the subject.
  Once the drag starts the subject is under the pointer, those 4 px included, so the drag has no lasting lag. A pointer that
  leaves the target first starts the drag too, or its release would be missed. Of nested flings the first to start keeps
  the pointer, so a sideways one works inside one that scrolls; the outer one always took it before.
  Ownership survives release as it bubbles, even on a target without browser capture.
  A press of another pointer type waits. Without capture, a mouse press cannot recover a missed touch release.
- **A layered cue's marks are its last layer's** (2026-12-22, the agent's call, scour `core.types.place` D71): its `out`
  is when the last layer begins to fade and its `coast` when the last one coasts, as its `in` is when the last is in and
  its `end` when the last leaves. Each is unknown while any layer's is. The earliest was as defensible for `out`, but
  would have the marks of one cue go by different layers. They are read from the layers and not from a copy of the cue's
  fade, since a layer can end early or be faded by its own handle.
- **A mark placed inside a voice stays where the clock ran forward through it** (2026-12-23, scour `core.marks.arcs` D71).
  Turning back, by the voice's own rate or an owner's, takes none already reached off `marks`, as `Watched.marks` keeps one
  played past. For a clock that opened backward, the first forward run fixes the mark's pass and its first crossing fixes
  the date, even if later reversals cross the mark again. Trimming keeps those readings. One still ahead is listed only
  where the controls in force bring the clock forward through it.
- **A start already played keeps its date** (Mike, 2026-12-31). `marks` dates it by the clocks its owners ran on to it, as `waits` and a
  mark placed inside a voice go, and projects it by their controls only until it plays. The rest is the agent's call:
  - A seek of an owner's handle that lands on the start or short of it has it play again, so it is dated anew from there.
  - Which side is short is by the way the clock runs from where the seek landed, by all the writes of that frame, so a rate written before
    the seek or after it gives one answer. A clock standing still goes by the way it last ran.
  - Under a clock that opened running back, the start is where that comes down to it, and is ahead until then. One that turns before
    reaching it has yet to play it.
  - A mark an owner's seek passes over is dated where the clock it landed on would have read it, but no sooner than the voice opened. A
    sibling placed by it reads it on that same clock (`src/engine/marks/readings.ts`).
  - A fade keeps the reading that placed it. A fade called at the current time after an owner's seek uses the landed reading.
    One called before that seek keeps the reading from before it.
  - A voice cued past its start on a clock running forward has its start where that clock would have read it, whatever the owner does next.
  - A voice that has left has only played marks, so a departure keeps mix times and no longer follows its owner's clock. One no query
    could pick is let go under a live owner too.
- **A replacement plot supersedes the placements and placement effects of drops it finds in force.** This includes grouped placement lookups and puts. Plots stay off the tape even inside a grouped call. An operation already undone by a seek remains available to replay. A reservation beyond the new list keeps its index and starts without a position. The new list claims any indices it covers.
- **Pass exhaustion and fade completion settle in clock order.** A turn or pause in an owner’s clock still counts edges crossed earlier in the frame. A frozen edge settles the pass without starting a fade.
- **An arc has one time it leaves by its own clock** (2026-12-23, scour `core.marks.arcs` D70, D77, D78, D80, D84, D85, D87):
  the first its clock runs forward through its end or back through its start, by the arc's own rate or an owner's. A fade
  still to begin then never does, and no mark falls after it. An arc an owner takes back past its start leaves too, under
  history as well, since one that reaches its end under an owner already leaves for good.
- **An arc part's end goes by the reduced motion in force as its blend passed** (2026-12-23, scour `core.marks.arcs` D72, D75):
  the host's answer now for a blend still ahead, and what each frame sampled for one already over, which the arc records
  and a seek back restores. A voice that has left still has its own fades read by the answer now, for its `in` and `end`: only
  the boundary between parts is recorded, since it also says which of a part's marks were reached.
- **A release ends an arc's hold no earlier than it was made** (2026-12-23, scour `core.marks.arcs` D86): the arc keeps the
  mix time of its release beside its new hold, and each boundary the hold sets is the first its clock comes to from then,
  or the release itself where the clock already read it. After a handle seeks the arc back, it is where the clock next
  comes to it.
- **A fade carries on what its arc was showing** (2026-12-23, scour `core.marks.arcs` D69, D74): the last part with any weight at
  the cut, and the blend into it. Parts that had yet to show never come in, so a fade in the hold still skips the exit, and
  one begun as the exit blends in plays the exit. Holding both parts at the shares of the cut was as continuous, but would
  leave a part on that the arc was already leaving. Without history, a part that has left gives way to the held one
  playing now.
- **An enter standing in for a missing active holds at its `duration`, not at its patch's end** (2026-12-23, scour
  `core.marks.arcs` D82). Its clock stops at the enter's end on the arc's clock, for every read of its time, so nothing in it
  past there is reached, and running back plays it back. A fade begun before that end plays it on through the fade; one
  begun after leaves it held. A patch that fits the enter is never stopped, so a stagger over it still runs out.
- **An outline gives a show cue's length, not the anchor that stands in for its end** (2026-12-23, the agent's call,
  scour `core.types.place` D85, D89). `OutlineVoice.endLength` is a plain optional field, as `endLayers` is, and `anchor`
  then has no `end`. A target that moves once the cue plays moves neither its start nor its end, which an `end` anchor
  would tell a reader it does. A `start` given beside an anchored end is listed in `anchor` too, since both place the voice.
- **`pull` takes no column for a channel that can be null** (2026-12-27, the agent's call, scour `core.types.mix` D86), over
  writing NaN for null: NaN says a subject has no value, and null is a value its pose holds, so the two would read alike.
  `Columns` strips only `undefined`, refuses scalar-or-vector channels because each column has one
  layout across all pose variants, including one fixed vector width where lengths are known. An excluded key
  refuses a buffer even on a reused object, and no columns are accepted when every channel is excluded. The throw stays for untyped callers. A trace still takes such a channel, since it
  documents NaN wherever a channel holds no number.
- **An outline names a blend by a number of its own, not by a role** (2026-12-27, the agent's call, scour
  `core.types.place` D119), over making the generated role string rarer: the engine folds a blend under a private key, so any
  string could be a voice's own role, and none is one a host can probe. The number is plain data, as the rest of an
  outline is, and is set as the blend is made, since members leave.
- **An `all` or `any` anchor that lists no anchors is refused at the cue** (2026-12-27, the agent's call, scour
  `core.types.place` D122), over starting the voice at once: the latest or earliest of no times is no time, so any the
  engine gave would be made up. The type still takes a plain array, since `filter().map()` gives one and `readAnchor`
  checks every anchor in one place.
- **A cue's name wins over a layer's of the same name** (2026-12-23, the agent's call, scour `core.types.place` D94):
  `play` takes a cue's name off any voice a kind made, whichever is cued first, since a bare name in a cue's anchor
  means another cue of the show. A layer name no cue has still answers, for one voice as for several (2026-12-26, scour
  `core.index` D196): the cue's name then goes on a boundary around the lone voice, which an unnamed one goes without. A query that gives the cue name and layer
  selectors matches when a single layer satisfies all of them. A named arc piece answers within
  its show and contributes its marks in mix time.
- **History options are fixed when the mix or transport is made** (2026-12-22, the agent's call, scour `core.types.mix`
  D64). The transport takes one frozen copy, builds its tape and pager from it, and every mix on it reads that copy.
  Replacing a live store was not built: what the old one holds would have to move, and nothing asks for it. The copy
  reads each field by name, so options a class or a prototype gives still count.
- **A booker tells marks from before a seek by when they were made, not by time alone** (left to the
  agent, 2026-12-22). A mark announced, or a voice cued, right after a seek falls on the seek's own
  host time, as one taken just before it can. The one made after is booked; the one before is not
  taken again. Calls the tape makes again keep their first numbers, so they count as before.
- **The outside clock says whether a booking has played, and host time never does** (left to the agent,
  2026-12-22). A suspended or lagging audio clock leaves a booking queued past its host time, and one
  that jumps ahead plays it before. So a cancel or a seek cancels just what that clock has not
  passed; a booking it stalled short of by a jump is taken again, late, where one it trails by jitter
  stays queued, being due; and one it played stays taken. Reading exactly the booking's time, it is
  only about to play it. The time that counts is the outside timestamp handed to the take, including
  the current reading for a late take. A booking the mix passed as
  planned stays queued when its voice then ends or it falls out of `late`; only one the timeline
  moved or took away is canceled.
- **A booker remembers a played mark by where it falls now** (2026-12-23, scour `core.time.transport.book` D80, D89):
  as long as its voice is on the mix and may yet reach it, and no longer. A seek of the voice that moves the mark
  ahead has it taken again, as it has a hit. A pending voice's start moving is no seek, though it moves the clock.
- **A take that moves the items after it has each handed over where it falls then** (2026-12-23, scour
  `core.time.transport.book` D85): each is timed again just before its own take, and one out of the window is left for
  a later sync to find. Timeline edits in a take or cancellation revalidate and reorder queued
  items, including items due at the current sync. The batch is not scanned for new items, or a take that cues a voice with a hit at 0 would never
  end, and what it already took is put right at the next sync, as any booking that moved.
- **A hit of a voice whose clock turns goes by when it is next crossed forward** (2026-12-23, scour
  `core.time.transport.book` D84), not by what the clock has read. How far the voice was scanned rises only as it runs
  forward, so nothing it runs back over counts as played, and a hit is still taken once however often it is crossed.
- **`timing` answers with the placement the next sync will make** (2026-12-22, the agent's call, scour
  `core.marks.timing` D16, D17), not the one the last sync left: a host asks after it has made a call, and the old
  placement is one no frame will show. It places copies of the transport's mixes by the code a sync places them by, rather
  than work an anchor out a second time, and keeps them until something changes, since a panel asks of every voice.
- **A watched pull reports what each channel wrote, not what its array was left holding** (2026-12-23, scour
  `panel.index~b1` D48): `Pulled.columns` is keyed by channel, and a debugger plots channels. Two channels
  given arrays that overlap leave only the last one's numbers there, so the pull keeps each channel's rows
  apart while it is watched. An unwatched pull pays nothing for it.
- **The panel plots the last read of a frame, and never a probe of one role** (2026-12-23, scour
  `panel.index~b1` D46, D47): a probe with `role` is a side read, so with nothing else read the panel reads
  the subject itself. A later pull replaces only the channels it wrote. The watched frame says which kind each
  read was and in what order, so the panel does not guess.
- **Backfilled samples carry the time the mix sampled at, not the time asked for** (2026-12-23, scour
  `panel.index~b1` D39), as live samples do. The panel asks the engine for it through `Watched.sampledAt`,
  since the grid has an origin and may have changed since.
- **A debugger asks the hold whether a step can be made, and for how far** (2026-12-27, scour `panel.agent~b1` D69,
  D86), through `Hold.canStep(ms)`, which `step` refuses by too. The panel guessed from the rate, the ramp, and the
  tape, and a ramp to 0 with less than a step left passed the guess. The agent asks for the interval its button
  sends. With a tape any step can be made, since it seeks. A refusal that depends on where the call is made, as inside
  a read, is left out: the answer is about the clock.
- **A debugger asks the engine whether a mix plays, apart from whether it can step** (2026-12-27, scour
  `panel.ui.Panel~b1` D23), through `Watched.canPlay`. The panel's note promised playback of any held mix, and a mix at
  its own rate 0 stands still however fast the hold runs. `canStep` does not settle it: a ramp with less than a step
  left refuses the step and still plays, and so does a mix yet to sync. It is on the mix's entry, not the hold, since
  the note shows while the clock is free too. A recorded call ahead counts as playing, though it may be a cue that leaves the clock
  stopped: only playing it tells.
- **The panel's grid menu edits the picked mix's grid or is off** (2026-12-27, scour `panel.ui.Panel~b1` D30, D31). On a transport
  with a grid of its own, `Hold.setGrid` sets that one, for every mix there, so a menu labeled for one mix changed the others,
  and the same choice on a free clock threw. The engine answers whether the write is the mix's alone, through
  `Watched.canSetGrid` and `Hold.canSetGrid(mix)`, and the `grid` command refuses by the same answer. A mix alone on a held clock stays
  editable, since the write reaches no other. An older agent that omits the grid capability can edit only
  a free clock. A clock held elsewhere cannot be edited from this panel.
- **A debugger asks the engine which marks lie in a window of mix time** (2026-12-23, scour `panel.index~b1`
  D35, D37, D38), through `Watched.marks`. The panel worked host times out from `when`, `rate`, and `ramping`,
  and each fix there covered one more course of the clock. The query leaves out an announced mark only the
  store has, where `marks` throws: a plot missing one old mark is still worth drawing, while a host asking
  `marks` acts on the answer. A mark already played past stays listed as the clock runs back, since it is
  still in history; one ahead that the clock never gets to is left out, as for a paused mix. A copy of
  blits without this query has no plan marks.
- **`marks` lists a mark the mix played and is running back from at the host time it was played** (2026-12-24, the
  agent's call, scour `core.marks.listed` D24). Each sync under a rate below 0 is a seek back, which moves the host
  offset on, so by that offset the mark would lie ahead, and a booker would take it again. Marks at or behind
  the clock go by the moved offset, as `when` does, so there a voice's end can be listed before its start.
  A drive keeps the mix's pace as it stood and every clock it runs itself, so the date is read from what was
  played (2026-12-28, the agent's call, scour `core.marks.listed` D36, D38, D39): the seeks under it wind the live pace back, and
  its own forward stretch was in neither. The log has one clock for each rate written while the drive lasts.
  A dropped mix keeps the floor its drive had, rather than none.
  An announced mark is dated the same way (2026-12-28, the agent's call, scour `core.marks.listed` D37, D45, D49):
  ahead of a clock a drive runs, by the offset the drive began at, which it returns to as it ends; at or behind
  the clock, by the moved offset.
- **A ticker given `raf` and no `now` never sleeps on a timer** (2026-12-23, the agent's call, scour `core.types.place`
  D96). The frames' own stamps are the only reading of that clock, and `performance.now()` is another clock, so a wait
  worked out from both could sleep past a frame already due. It asks for the next frame, and syncs nothing short of the
  boundary. Requiring `now` beside `raf` was not chosen: `raf` alone is what a test gives.
  In that configuration, `Ticker.now()` reads the latest accepted frame's timestamp, including skipped frames,
  and returns NaN before the first frame (scour `core.time.transport.ticker` D15).

- **A failed ticker request leaves the previous schedule and registrations in place** (scour
  `core.time.transport.ticker` D13). A failed `add` releases only its own registration, and a failed
  `hold` acquires nothing. An existing grid wait is superseded only after a frame request succeeds.
- **A ticker only registers clocks it can sync** (scour `core.time.transport.ticker` D12). A mix on a
  shared transport refuses registration. Adding the transport syncs all its mixes through one clock.
- **A debugger takes a transport's calls from inside the engine** (2026-12-23, scour `core.mix.debug.watch` D123, D124).
  `Transport.sync` hands the timestamp to `Transport.debug` where one watches or holds it, and `seek`, `ramp`, `rebase` and `setGrid` ask
  the hold whether to wait. Assigning over the public methods, as before, missed a method the host had bound earlier and threw
  away a wrapper of the host's own. The cost is one null check a sync. `probe`, `pull` and `drain` hand over
  what they gave the host the same way (Mike, 2026-12-27, scour `core.types.history` D56), at one null check a read; they were
  swapped on a watched mix before.

- **The engine says where a watched frame begins** (2026-12-23, scour `core.mix.debug.watch` D110, D114, D120, D129). A
  transport counts a visit for its debugger at one place in a sync, after the mixes move and before the bookers, and one in a seek, before any
  booker or listener. A sync that seeks, and a whole held `step`, is one visit, unless a callback in it begins another. A
  sync that throws before the mixes move begins none, and so does a seek to the frame already stood at. An idle held sync
  begins one though `seq` stands still. Watched reads are filed by visit, not `seq`, which a paused hold repeats.
  A visit handed to a mix's watchers is closed: a later read in it is not recorded, even where the sync that handed it over then
  threw. What a watcher read in a frame of its own is handed over once after the outer move, and what is read during that waits for the
  next, or a watcher that syncs and reads each time would never let the sync end. That holds for every frame it completes, not only
  the last (2026-12-28, scour `core.mix.debug.clone` D96), across all mixes on the transport. Of the frames begun while a watcher-begun one is handed over, only the newest
  waits, or a watcher that begins two each time would double them at every move. The running callback
  determines the origin of a read across mixes and transports. One the host began or read in is never left out,
  nor one begun while the host's is handed over. The transport counts visits even when unwatched, and subscribers cannot reopen a visit already handed over.

- **A host callback under a debugger's hold makes host calls** (2026-12-23, scour `core.mix.debug.watch` D131). The transport marks a
  booker's or an `onSeek` listener's call as it makes it (`Transport.hosting`), so only the hold's own syncs, seeks and
  rebases stay off the tape. The callback's clock calls wait for `free`, and its others are recorded unless calls lie ahead on the
  tape, as those made between frames are.

- **`NumberChannel` leaves out a channel that can never hold a number** (2026-12-23, scour `core.types.patch` D82). One
  typed only `null` or `undefined` traced as NaN throughout. It is refused by its type, and one typed `any`, or a number
  that may be null or absent, is still taken. Mixed channels and unknown channels can also hold
  numbers. Their other values trace as NaN.
- **`Cloned` follows the copy a watched frame makes, not `structuredClone`** (2026-12-23, scour `core.types.watch` D21, D22,
  D25). The copy keeps functions, other values it cannot copy, and the symbol keys of plain records, so a debugger sees what
  the host was given. The type cannot tell a function a record holds from a class's method, so either may be absent. It
  cannot tell a class's getter from a field either: such a getter stays typed though the copy lacks it, since making every
  field optional would misstate plain data, and running getters in the copy would run host code. The symbol keys stand over a
  later ruling to leave them out (2026-12-28, scour `core.mix.debug.clone` D94, over its D91): a snapshot that lacks what the
  probe returned is the less correct one. A native Error copy is typed as Error because its custom subclass fields
  are dropped. The stack key keeps ordinary name/message records in the record branch.
- **A debugger's `knows` leaves out what only a role probe read** (2026-12-23, scour `core.mix.debug.watch` D132). A probe
  with a `role` is a side read that keeps nothing for later frames. Knowing its subject would mean linking a chain or
  keeping a set for it, so `knows` says it does not count. `subjects()` lists it while watched, since the watch records the read.
- **A `wave` refuses a depth for a symbol channel** (2026-12-23, the agent's call, scour
  `core.motion.easing.easing` D36), in its types and as its plan is made. No kit has such a channel, so no mix could play
  it, and leaving it out hides the mistake.
- **The options on `Patch.wave` cannot be changed in place** (2026-12-23, the agent's call, scour
  `core.motion.easing.easing` D37). Reading them again each frame would let a change name channels `writes` lacks after
  `cue` checked it. A copy carrying its own options has them read once, so the CPU, the GPU and a trace agree.
  The read is once for each patch, not for each options object (2026-12-27, scour `core.motion.easing.wave` D9), so two
  copies sharing one object that is edited between their cues each play what it held at their own.
- **A `wave`'s `depth` keeps every channel's key and types the unusable ones `never`** (2026-12-23, the agent's call, scour
  `core.motion.easing.wave` D2 and D5). Leaving them out left an empty map, which takes any key. A channel of numeric
  literals is unusable, as it is for a motion: a wave writes every number between its peaks.
- **A `wave` refuses a depth its map only inherits** (2026-12-23, the agent's call, scour `core.motion.easing.wave` D6), by the
  same walk that refuses a kit's inherited channel. Reading it would call a class's getter to find out what it is, and
  leaving it out hides the mistake. A class's own fields are depths and its methods are not.
- **`cue` checks a mix against both kits a `wave` patch carries** (2026-12-23, the agent's call, scour
  `core.motion.easing.wave` D3): the patch's own, and the one in its options, which gives the rests it swings around. A copy
  whose two disagree is refused, as one whose depths and `writes` disagree is, rather than one being taken over the other.
- **`Patch.writes` is typed with the string form of a numbered channel** (2026-12-23, the agent's call, scour
  `core.motion.easing.wave` D1), rather than turning the names back to numbers. An object's keys are strings, and so are the
  channels a placement asks for. `keyof O` stays in the type, since `patch({ writes: [0] })` keeps the number.
- **A step’s nested probe reads its state so far.** Like a motion’s nested read, it sees the changes already made.
  The step in progress advances the record and publishes its sample only when the outer read resumes.
- **A cue is refused whole where placing it has another span's `fit` throw** (2026-12-24, the agent's call, scour
  core.voice.due D33): keeping the cue and letting the other span throw at the next sync was the other choice, and gives up
  all or nothing. Where the mix holds a host's `fit` and a child waiting on an anchor, a cue that places by anchors or
  goes into a span is played out first on copies of the mixes, by the code that then plays it live. A cue also rehearses
  when replacing a donor under a span with a host fit, since retiring the donor can change the layout of surviving children. A span with a host fit rehearses its first fit after
  its parent places it, so a start in the past is priced with the budget that remains there.
- **A drop or immediate subject fade leaves the projections already made answering as they would have** (2026-12-24, the agent's call, scour
  core.history.tape.copy D24): ending a projection at a drop was the other choice, and hands a host that keeps one a wrong answer
  with no sign of it. Each projection made since the last sync or cue answers for the subject before the drop, not after, so a
  drop costs a read for each one still held, and nothing where there is none. The batch is set when
  the drop begins. Projections made by callbacks during settlement do not join that batch.
  A drop also settles mixes on the same transport whose projected weights read the dropping mix’s positions.
  Live reads preserve the prior hysteresis bands for projections still in that batch. Each projection
  starts from the band state at its creation, even if a later live read meets the subject or switches a band.
- **A nested span waiting on an anchor holds its following siblings.** A queue or stagger cannot place its next child by the
  nested span’s nominal budget while that span is waiting. The budget remains the nested span’s claim until it can lay its
  children out. A together layout keeps placing siblings independently.
- **A fit reads an `earliest` as if its own span had not ended** (2026-12-24, the agent's call, scenes 1343 and 3764 of
  `test/hardening/back.test.ts`). `marks` ends a frozen child where its span takes it out, and that end comes from the fit, so
  a sibling placed after it was placed by its own answer. The spans over it are left out too, since their ends follow from the
  same fit. An owner that is fading still cuts, as no fit decides that.
- **A cue no anchor has placed has its `out` and `end` from when its fade is set** (2026-12-24, the agent's call,
  `determinism.test.ts` project-ahead seeds 31, 50, and 80). The fade runs whether or not the cue is placed, so both times are
  known. Waiting until it had left kept them from `project`, and gave `out` a time the fade had not begun at.
- **A remapped retarget is to leave from where the subject is** (2026-12-24, the agent's call, scour `core.fold.contribution`
  D50; not built yet). A jump on the first frame defeats `from: 'current'`, whatever phase the remap starts at.
- **GPU drop timing is to page under a stream of its own** (2026-12-24, the agent's call, scour `core.gpu.table` D21; not
  built yet). It adds a member to the public `PagedStream`, which a store that switches over every member has to take.
- **A role on a `vec` clips an ordered member's color once, as the channel alone does** (2026-12-25, scour
  `core.lanes.pull.probes` D29): its members travel in OKLab and only the finished layer is held to sRGB, so
  the color does not depend on their order, or on whether the subject is on lanes.
- **A `pull` is remembered for a retarget only by the channels it wrote** (2026-12-25, scour `core.lanes.pull.pull`
  D43, D44): what a voice leaves `from: 'current'` is what the host was shown, and a host shown one column was
  shown nothing of the others, so those come from this frame's fold. `Probes` keeps when each was pulled, apart
  from the rows a probe writes, so a probe costs what it did.
- **An announced mark waits for every booker with an unlimited `late` to scan it once** (2026-12-27, scour
  `core.time.transport.pace` D58). Without that, one passed between two syncs was let go of before the booker saw it. Such
  a window has no earliest time to keep marks from, and keeping them all would never end, so each booker says how far it has
  scanned, by host time and by the mark's number, as one can be announced at a time already past.
- **A seek back to before a sleep ended finds a fade begun in it still waiting** (2026-12-27, scour
  `core.time.transport.pace` D66). It wakes when it did while the recorded calls play on, and at the next sync once a new call
  has replaced them. The recorded time stays on the ramp that waited, since replaying from the next sync would move a fade
  the host had already been shown.
  Compare a recorded wake by the exact mix and host clock readings. The sampled time still dates
  the change, and the replay's new frame number does not decide whether it has reached the wake.

- **A recorded wake belongs to the branch where it happened**. Its place between tape calls decides
  whether the selected path contains it. A new future can wake the same sleeping cue, fade or motion
  change at a different time. The sibling future still plays with its original wake. When the
  preceding call ages out, the retained part of its stretch keeps its wakes before the first
  remaining call. A wake is released once it falls outside the seek window.
- **A `wave`'s options are read by name, and its `depth` and `kit` by their own names** (2026-12-27, the agent's call, scour
  `core.motion.easing.wave` D10 and D11). Options are settings, so a class's getter for `shape` counts, as `patch()` reads
  its own. `depth` and `kit` are maps whose keys name channels, so an inherited name is refused there. `wave` and a copy
  of its patch take them in through one function, so the two cannot differ.
- **`keys` refuses handles on a track whose stops differ in length** (2026-12-27, the agent's call, scour `core.motion.patch`
  D44), rather than curving only the segments that fit: no segment into the odd stop has a meaning, and an option that
  cannot act is refused, as handles are under `lerpBy`. A handle also needs a value at its own stop (D49), even on a partial frame.
  A `pace` is for every track, so it passes over tracks it cannot pace.
- **A keyframe lerp receives null where its channel admits it** (scour `core.motion.patch` D51).
  Only undefined means a stop omits a value.
- **A keys patch and copies carrying its fields use the same authored data** (scour `core.motion.patch` D53 and D60).
  The stop list identifies a private snapshot, and each channel callback carries the answers already taken from it.
  A copy can supply a different stop list or callback.
- **A keyframe path uses channels that interpolate along plain axes** (scour `core.motion.patch` D54).
  Pace passes over other channels, including rotations and vectors with turning members. Handles there are refused.
  A face follows the same placement as its track and takes the heading from its lerp when it has no path.
  Straight spans use the channel's lerp at the paced fraction, including overshoot. Handles replace that
  lerp, so a custom channel must travel straight beyond both ends too. Single and coincident stops
  are checked on a nonzero span, since a retarget can start elsewhere.
- **A `face` channel takes no delay of its own** (2026-12-27, the agent's call, scour `core.motion.patch` D36). Its angle is the
  way the followed track moves at each phase, so a separate delay would show a heading the subject is not traveling. An
  equal delay, or 0, passes, so a `delayBy` that answers every channel alike still works.
- **A retarget keeps its path** (2026-12-27, the agent's call, scour `core.motion.patch` D29, D32, D38, and D45), rather than
  dropping the authored pace and handles on the way from the base. The path runs from the base, with no `out` handle since
  the stop at 0 is replaced with its own, by the first later stop's `in` handle, and is built once for each base. The bend to
  the subject's speed spans what the easing spans, which under `pace: 'path'` is the whole path. A value and its `face` are placed
  by one function, and until the subject reaches the first stop the face heads as the stops alone would have it. A base that
  is no point of the path leaves by the channel's lerp, and the stops' own segments follow.
- **A `face` over a track its lerp interpolates follows that lerp** (2026-12-27, the agent's call, scour `core.motion.patch` D26),
  rather than being refused as handles are. A handle cannot act there, but the lerp can say which way the track goes, by
  three samples on the side it travels. At a standstill it searches that side of the segment for the
  nearest movement, using the path subdivision grid. An easing's speed or overshoot still turns nothing.
- **A named curve's starting slope is its fitted data's, and the fitter keeps that data honest** (2026-12-27, the agent's call,
  scour `core.motion.easing.penner` D7 and D8). A jump at 0 smaller than the fit's tolerance is absorbed into the first line, a
  vertical start stays vertical, which a retarget leaves unbent, and a fit steeper at 0 than its function is refused. Slopes
  taken from the functions and kept beside the data were dropped before: they disagreed with the curve that plays, and
  turned velocity matching off for gentle fits such as `easeInElastic`.
- **A retarget's bend on a rotation is a turn** (2026-12-27, the agent's call, scour `core.motion.patch` D43): the rate it lacks,
  seen from the base, composes with the interpolated value, as a motion on a `quat` moves on the rotation vector from a
  base. Making each component's sum unit length again is weaker, since a large bend can pass near zero.
- **A retarget bends only a continuous value domain** (2026-12-28, scour `core.motion.patch` D55 and D61):
  a replacement step or packed color stays in the channel’s value domain. A lerp that jumps at
  departure has no finite speed to match. For an apparent step, bisect between its two endpoint
  values. An intermediate value shows a ramp, including a ramp that starts with a hold.
- **A remap of length 0 over a window that moves is refused** (2026-12-27, scour `core.motion.easing.easing` D49): jumping
  straight to `to` was the other choice. A duration of 0 means endless throughout the engine, and a loop of 0 ms passes has no
  pass or phase to read. A window of one time keeps its length of 0, as the hold it is.
- **`sourceAt` below 0 holds the first frame, except under `loop: true`** (2026-12-27, scour `core.motion.easing.easing` D53):
  wrapping every time below 0 into the end of a pass was the old rule, and is what the engine does only for an endless loop
  cued backward, the one voice whose clock plays there. One pass or a count of them starts at 0, as in the mix.
- **A solved spring lands at its first still time, not the first one sampled** (2026-12-27, scour
  `core.motion.laws.changes` D34): a stiff, lightly damped spring is within `settle` for less than a
  ms at a time, and stepping by a ms passed over it. Each distance and speed can enter `settle`
  only once between turning points. In an underdamped spring, their magnitudes decay by the same
  factor each half-period, so the solver searches for the first half-period with a window by index
  and then finds the first still time between its turns.

- **A solved spring checks each call's output capacity**. A caller can reuse a run with different
  buffers between samples. Both buffers must hold every axis, and a short buffer is refused before
  either is written. Larger buffers keep their remaining entries.

- **A voice with a fade in keeps every stretch its fade in stood still through** (2026-12-27): three numbers for each fade out turned
  around, for the voice's life. A fade out can be backdated to any time since the voice started, and it holds the fade in at what it had
  climbed to by then, which counts the stretches before it. They were let go of once the climb was over, and such a fade read too high.
  A weight is read by a search of the list, not a walk, and a voice with no fade in keeps none.

- **The length of history is a host setting, off the tape** (2026-12-27, the agent's call), unlike `rate` and `grid`: it changes
  what can be read back, never what is shown, so a seek back has nothing to restore. Setting it settles `floor` under the old
  length first, so a longer one never claims a time already pruned, and a shorter one lets go in the same frame.
- **A late read steps through the frames kept, rather than a transport reporting or following its subjects** (2026-12-27, the
  agent's call; weasel asked for the second). A follower needs the subject named before the run, and a wrapper around a mix can make its subjects
  as it goes. The frames are on the transport whoever reads, so `catchUp: 'frames'` needs nothing named and no second run. It is not
  the default: it costs a step a frame missed, and needs history.
- **Signals are read at the frame that reads, under `catchUp: 'frames'` too** (2026-12-27, the agent's call), as steps on a `stepMs`
  grid read them: what an input or a host field held in a frame nobody read in is not known. So a weight that keeps state is
  not carried through the frames, and a read back over one still says `'stepped'`.
- **A weight built on inputs and an `around` ball has its inputs recorded apart; any other input weight is still recorded whole**
  (2026-12-27, the agent's call). Recording whole gives a follower or a host's wrapper back exactly as it read, so it is kept
  wherever no ball is under it, and for the largest such signal under a weight that has one: a `slew` over a `level` is replayed, not
  stepped again. A follower over the ball itself is recorded whole too: its state came of where the ball was, and stepping it
  again from a copy read 0.7 where 0.3 was shown. An input the weight left unread, as one that stops at 0 outside the ball does,
  is read aside if asking it runs only blits' code. A custom easing is evaluated only when the weight
  asks for it, using its recorded underlying inputs on playback. Differing samples of the same input
  in a single weight read require recording the whole weight. An input recorded separately owns its
  nested reads. A host's own input is not read aside, as asking it may probe or
  move the mix, so a read back that comes to need it reads it live. `assess` calls every such weight `'held'` on a read back, as it
  does the ball by itself: the inputs are known, but the ball can still move (2026-12-30).
- **A frame passed inside one sync is not one `catchUp: 'frames'` steps in** (2026-12-28, the agent's call; weasel's clock met it). The tape
  plays a recorded call or jump again in a frame of its own, but the sync goes on before the host can read there, so a subject read
  at every sync never stepped in it. A seek still lands on it.
- **`remapStretches` gives a hold to the stretch before it** (2026-12-27, the agent's call), so a curve that never turns back has one
  stretch, and gives a jump against its way a stretch of no length, so every source time between is passed by one of them.
  A hold right after such a jump goes to the stretch after it (2026-12-28, scour `core.motion.easing.easing` D65): the source took
  no time to cross the marks the jump passed. So two stretches in a row can run the same way.
- **blits-tone checks a known curve at least every `grid` ms** (2026-12-27, scour `tone~b1` D46). A `Bend` can run a host's own easing,
  and a few checks a piece flattened a bump that fell between them. `grid` is already the spacing promised where a shape is not known,
  so no second number is needed. The cost is reads of the bend, not of the mix.
- **`wire` skips a channel that cannot hold one number** (2026-12-27, scour `tone~b1` D38), told by its `rest`, or by its `kind` where
  it has none. Reserving the parameter anyway cut the host's own automation and wrote nothing. A custom channel with neither cannot
  be told apart at wiring, so it stays wired.
- **A copy of a `Player` with nothing loaded gets the next sample the player loads** (2026-12-27, scour `tone~b1` D47), over a silent
  copy or a refusal, as `copy` already carries a loaded sample. Tone does not tell a load under way from an empty player, so an
  empty one's copy waits too. It is filled through the source buffer's `onload`, which still calls the handler it had.
- **blits-quarks refuses a `write` on any driver while particles are being born** (2026-12-28, scour `quarks~b1` D30), over
  supporting one nested in a behavior's `initialize`. three.quarks keeps the outer emission's scale and rotation in variables
  every system shares, and its normal matrix on the system, so a nested emission corrupts the rest of the outer one even with the
  start values handled. A write from an `at` callback runs before the birth and is still taken on another driver.
- **`mix.playedSince(total)` gives a driver the steps syncs played** (2026-12-31, the agent's, scour `quarks` D32), over a listener or
  a reader to register. The driver already holds the `played` it last read, so it needs nothing to close, and a mix nobody asks
  holds at most 256 steps. Steps older than those come as one, so they still add up; only the split between them is lost.

## Source layout

- **`src/` has two levels** (Mike, 2026-12-06): `engine/` and `values/`, split into topical folders
  of at most 10 files, over a flat layout, coarse layers, or the import graph's own clusters. A test
  named for a source file sits beside it under `test/`; one that reaches only the public entry stays
  at the top.

## Releases

- **Semver from 0.1.1** (2026-09-30). Below 1.0.0 a break bumps the minor. 1.0.0 only on the
  owner's say-so. Every release gets a `CHANGELOG.md` section, and releases go out from tags.
- **blits-panel releases in lockstep with the engine, at its version**, from 1.1.0 on (2026-11-05).
- **Motions moving in their channel's space ship in 1.5.0 as a fix, not a break** (2026-11-26): a
  spring, tween or glide that went the long way round an angle, or moved a quaternion's numbers in a
  straight line, was wrong, so consumers on `^1` get the change without a major.

## Color

- **A replacing color channel takes four numbers and refuses any other length** (2026-12-28, the scour ruling, `core.color.color`
  D32). A folded ink pose or stack kept whole off lanes was cut to four numbers on them. Lanes hold a fixed width, so refusing is
  the one answer both paths can give, and `ink(last())` gave it already. Direct merges also check
  the width of the incoming value. The public value type remains `number[]`.
- **A motion contributes no color while its coverage is not above 0** (2026-12-28, the scour ruling, `core.color.color` D31, D34),
  as every color channel's `lerp` gives between keys. `cover` in `coverage.ts` decides it for the general path, the lanes, a
  read ahead or back, and the GPU, where a sample becomes a contribution. The motion keeps the signed state, which `read`, a
  velocity and a retarget need. A blend mode's channel passes a folded layer the motion rests on, whose fourth number is
  the mode's tag. Coverage an author writes below 0 still sums as written.
- **A motion on a packed `ink()` moves its hue vector and its chroma apart** (2026-12-28, the scour ruling, `core.color.color`
  D26). Hues that blend shorten `(a, b)` but not the chroma shown, so a pose holds both, and solving one radius for the two
  dulled a blended color on the first frame. Stretching `(a, b)` to the chroma at release would change the pose's say in the
  hue before it moves, so five numbers solve on five axes.
- **Laying several poses rounds once** (2026-12-21, the agent's call, scour `site.src.live.examples.number-rules` D23):
  `layHex(poses, under)` keeps linear light between poses, clipped to sRGB after each as `OVER_WGSL` clips, and `toHex`
  keeps its one pose and its hex `under`. A `toHex` over a `toHex` rounds between the two.

## Site

- An explainer control edit that rebuilds its run carries the current time, playback direction and
  rate into the replacement, including the forward rate a boomerang resumes at its next turn.

- **Live demo setup is synchronous** (2026-12-29). Use `d.load` for asynchronous assets so the
  mount owns the continuation and reports failures through the demo’s retry notice.

- **Priorities**: the vocabulary first, consumers' docs second, the npm pitch third. Astro, since
  it is mostly documents.
- A live demo opened in an unfocused window settles to rest before it stops requesting frames,
  just as it does when the window loses focus after the demo opens.
- Retheme starts an incoming Cycle at the hue currently shown by the brand role. Its opening
  Cycle starts at the authored phase, and a Cycle leaving the role holds its hue during the handoff.
- **An explainer's transport defaults to boomerang** (2026-10-28).
- **An explainer settles to rest on blur over the frame it stopped on** (2026-11-08): its own mix
  (`site/src/explainers/kit/settle.ts`) fades the held poses to rest over 400 ms while explainer time
  holds. The run mixes display the ramp through their gain, including in the panel. The player
  records at full gain, so the run it replays never holds a fade.
- **An explainer plays a long frame, and only a pause stops its time** (2026-12-27, scour `site.src.explainers.kit.scene`
  D42, D43, D44, D46, D49, D50), reversing the halt after a frame longer than 1 s (2026-12-11). That halt kept a slow
  frame from aging a loop's opening out of history. The frame is now split at each end of the run it crosses, so the mix
  never runs past one, and a slow frame shows where the mix's clock stands.
- **An explainer goes the way its mix's rate says** (2026-12-27, scour `site.src.explainers.kit.scene` D41, D47). A rate
  below 0 plays it back, 0 holds it on either leg, and one above 0 plays it forward from where it stands. The kit turns
  the rate only at an end of the run, or where a viewer switches off the boomerang on its way back.
- **The score's sound takes up what its mix still holds** (2026-12-27, scour `site.src.explainers.score` D32). Turned
  on, resumed, or played on after a scrub in the middle of a chord or a sung note, it sounds what is left of it, as the
  stage shows it lit. What was struck at an onset already past, a count-in click or a bark, does not sound again.
- **The Mix ledger follows the viewer’s selection** (2026-12-28): picking a subject reads the held run
  again and the selection persists across seeks. Timeline channel curves sample the selected subject.
- **A plot of an explainer's run marks played values; only the stage's pucks, dots and lamps settle** (2026-12-27,
  scour `site.src.explainers.Home~b1` D34, D49, D50). A settled frame carries the poses as `played` beside the settled
  `poses`. D34 had put the fading weight in as the trace's last sample, which rewrote a recorded value at its recorded
  time; a trace shows `history` as it is.
- **A plot's marker lies on the function that plot draws** (2026-12-27, scour `site.src.explainers.Home~b1` D42, D46).
  So with a jump at the start, "The easing" marks the first step's height at 0, where the easing jumps, while the keys
  plot and the puck show the stop the patch returns at an exact key. D42 had put the marker at 0 to agree with those.
- **The logo draws through blinken, paler in dark mode than the old vendored copy** (2026-12-11): Mike
  compared both and prefers it.
- **The logo runs at 30 frames a second and stops after 30 s idle** (2026-12-02, the agent's call).
- **The logo naps by skipping draws inside one loop** (2026-12-27, the agent's call, scour `site.src.live.logo` D23 to
  D27, D30 to D32, D35, D36). It had stopped its loop and set a timer, which lost the settle on blur and read mix time as
  wall time. Its own clock is now synced through a nap, and a frame is skipped where the mix says it would be the same: the
  same hue standing, the halo at rest, the gain unchanged. It draws 600 ms past that, for blinken's lights to finish
  falling. Only the idle rest stops the clock.
- **blinken keeps its own authoring shape** (`EffectSpec`, pieces `{ move | mod }`) and compiles it to
  a blits show (2026-12-09, the agent's call): renaming pieces to `kind:` would touch about 46 files
  and saved links, and change nothing that plays.
- **An explainer's voice switch is a weight write on its mix's tape** (2026-12-27, scour `site.src.explainers.kit.player`
  D64, `site.src.explainers.kit.Explainer` D68, D79). Going back past it, by boomerang, loop, scrub or the panel's seek,
  brings the voice back and ticks its checkbox, and playing past it again switches both off. It had outlived the tape,
  which let the checkbox and the swatches disagree. A control that makes the players again starts them with the voices
  as they stood.
- **The time explainer's twin stays a mix of its own** (2026-11-21), not on a shared `transport()`
  with the main mix: it shows a mix that does not call `rebase()` beside one that does, and a
  shared transport would rebase both.
- **A restored status-light reply settles at its recorded reply time.** If a new branch
  cuts off the recorded status change, the reply refreshes its own light and status text from the
  live query cache when it lands. A fetch owns a recorded press as soon as it is requested,
  including offline requests. A reconnect waits to cue the reply and publish cache changes while
  the debugger holds the recording lock.
- **The frame-loop guide's capped lane keeps a ticker of its own** (2026-12-21, the agent's call, scour
  `site.src.live.guides.frame-loop-grid` D12), an exception to demos sharing one `transport()`: the guide compares
  `ticker({ fps })`, which caps syncs in wall time, with `grid`, which rounds mix time, and a transport syncs every mix
  it holds together. Its raw and grid lanes share one transport. Before rate changes and rebases,
  the capped clock catches up to that transport so the lanes keep the same phase.
- **A dot in the scrubbing guide takes one hop at a time** (2026-12-27, the agent's call, scour
  `site.src.live.guides.in-order` D27): a press while it is hopping does nothing, as a push in the physics guide does.
  Hops sum, so a second would carry the dot off the stage, and handing over to a new one would snap it in mid-air.
- **The light board's spots and blackout play roles, as its gels do** (2026-12-27, the agent's call, scour
  `site.src.live.examples.light-board` D88, D89, D92). Spot n of each look shares one, so a burst of looks needs only as
  many layers as a look has spots, and every old spot fades in full. They had stacked, and one was cut off to make room.
  Taking over from the running show fades a copy of each voice, so a sweep goes on while its light goes down.
- **The sequence example keeps a bounded history** (2026-12-21, the agent's call, scour `site.src.live.examples.sequence`
  D34): three run lengths, not `Infinity`, so a run held under the panel cannot grow it without end. The slider's range
  comes from `horizon`, and a wrap whose opening has left the history starts the run again rather than seek to it.
- **The panel keeps to the part of the page a pinch zoom shows** (2026-12-21, the agent's call, scour
  `panel.ui.Panel~b1` D61), and one larger than that part covers it instead of pinning its corner to it. Pinned, the
  panel would follow every pan, and its far side could never be panned to.
- **A code pane names an error's line only while its text is the text the error was found in** (2026-12-23, the agent's
  call, scour `apps.playground.widgets.CodePane` D11). An uncommitted edit keeps the message and drops the line and its
  gutter mark, rather than follow the line through the edit, which could only guess.
- **A plot draws no playhead that is outside its span** (2026-12-27, the agent's call, scour `apps.playground.widgets` D8),
  over pinning it to the nearer edge, where it reads as a time the playhead is not at. The panel's plan pins its sampled playhead and shades from the raw clock.
- **The panel's plan gives a cue canceled before it began ticks and no bar** (2026-12-23, scour `panel.ui.Plots~b1`
  D37). The engine lists such a voice's end and no start, which in a window of marks looks the same as a start before
  the window, so the page side asks the mix for the earlier marks and sends `unplayed` with each of the voice's own.
  The page asks `Watched.marks` for those starts too, so a paged-out announcement cannot hide them.
- **The plan exposes full labels in a native marks disclosure** (scour `panel.ui.Plan` D28).
  The closed disclosure keeps the chart compact and gives keyboard and touch users the same mark text and
  span ends as the SVG tooltips, including lanes beyond the chart's display limit.
- **The panel draws a voice's circle point by point through the app's `screen`** (2026-12-23, scour `panel.agent~b1`
  D42), not as an ellipse fitted to three points: `screen` can be any mapping, and a perspective camera's is not affine.
  Each arc samples down to the stroke width on screen, with at most eight halvings before local edge refinement begins.
  Flat pieces merge only after sampling. The path breaks at nonfinite points and at jumps. Beyond the last halving,
  both halves use bounded refinement so a jump in one half cannot put a stroke across another. Gaps and visible
  excursions narrower than the sample spacing may escape detection. A hidden ring takes 8192 calls of `screen`.
- **The panel keeps a hold only while its clock has the selected mix** (2026-12-27, scour `panel.agent~b2` D70, D74, D78,
  D79, D89). A mix switch installs the new selection before it lets the old clock go, so what the app does from `onWake`
  acts on the new mix. Nothing tells of a drop, so the agent checks at each command, frame, and timer tick, and not at the
  drop: a mix dropped and then closed passes its hold to one left on the clock, as a rebuild does.
- **What the panel draws over the page is followed by one frame loop** (2026-12-23, scour `panel.agent~b1` D53), which runs
  while a subject is outlined, circles are on and the picked mix has one to draw, or picking is armed with the pointer in
  the document, over the panel too:
  the panel can close or move away under a still pointer. Scroll and resize events and mix frames miss a page that lays
  out or animates with the mix paused. While picking, the app's `pick` runs each frame the panel is not under the pointer.
  With no circle to draw, the loop stops and the overlay goes, and the frame or timer that lists a bounded voice starts
  both again (2026-12-27, scour `panel.agent~b2` D68).
- **Picking asks the page what is under the pointer's coordinates, for a move, a frame, and a click alike**
  (2026-12-23, scour `panel.protocol~b1` ids D27, D31). An event's own path is the capturing element while a pointer is
  captured. It still decides that a click belongs to the panel, and what a click with no pointer behind it picks.
- **Page picking follows same-origin frames** (scour `panel.picking` D73, D76).
  Frame documents take part in the page hit path while picking is armed. Events and subject boxes
  are mapped into the top-level viewport. A cross-origin frame ends the page hover.
- **A click with no pointer behind it picks only from its own path** (2026-12-23, scour `panel.agent~b2` D52). One from the
  keyboard has `detail` 0 and reports 0,0, so the app's `pick` is not asked about it. With no subject on the path the
  button keeps its activation and picking stays armed, rather than cancel both: the user has not pointed at anything.
- **A watched pull says which of its channels are arrays** (2026-12-23, scour `panel.protocol~b1` ids D30), as
  `Pulled.arrays`. A column one number wide looks the same for a number and an array of one. The panel guessed from
  the channel's `kind`, which is a label the kit's author picks; the engine knows it from the rest and the channel.
  When an older pull omits shapes, the panel learns them from a probe or an engine pose read
  and caches them for that mix's kit.
- **The panel's outline and circles are popovers in the top layer** (2026-12-23, scour `panel.protocol~b1` ids D29,
  D34). There the viewport places them whatever the page's root does, and a dialog cannot cover them. The top layer is
  stacked in the order things enter it, so they enter again when a dialog, popover or fullscreen element opens, on its
  event or its `open` attribute, not by searching the page each frame. One that opens inside a shadow root gives no
  sign outside it and covers them until they are next drawn afresh. Without popovers they stay fixed elements.
- **The host’s bar content owns its pointer presses.** The rest of the panel bar remains draggable.
- **The mounted panel observes modal dialogs in open shadow roots** (scour `panel.picking` D63, D74).
  It follows DOM mutations and discovers newly attached roots on focus. Outline and circle restacking
  continues to use its own top-layer events.
- **The floating panel is a popover in the top layer too** (2026-12-26, scour `panel.ui.Panel~b1` ids D2, D3), rather
  than worked back to the viewport from what its host does to it. Measuring undid a translation alone, and only when the
  page resized or scrolled; undoing any matrix, and polling for one that moves, would cost more and still trail. The
  panel restacks when fullscreen or modal dialogs change, keeping its manual resize. The overlays enter again
  above it. The docked panel is no popover.
- **The page side settles whose arm stands** (2026-12-23, scour `panel.protocol~b1` D36). Two panels on their own
  connections each count `seq` from 1, so `arm` names its `viewer`, as `seek` does. The latest arm on wins whatever its
  `seq`, and an off from a panel closing counts only for its own arm; the pick button's off names no viewer and always
  counts. A panel does not give up its arm on hearing another's: that event can be older than an arm still on its way.
- **A second press takes back a pick, circles, or hold command still on its way to the page.** The button
  shows the newest outstanding request across its source's panels. The agent answers every numbered
  toggle, even when the page state stays the same. An older agent can settle only the oldest
  outstanding toggle of that kind, when its event matches. Sending an off leaves picking owned
  until the page confirms it ended or was taken over.
- **Outlines follow hovers across a connection renewal.** A row that disappears loses its hover,
  and a row that stays under the pointer is outlined on the replacement page.
- **The page side settles whose outline shows too** (2026-12-26, scour `panel.ui.Panel~b1` ids D4, D15), as it does whose
  arm stands. `outline` names its `viewer`, and the page keeps each viewer's hover: the latest shows, and one that ends
  falls back to the latest left whose subject the mix still has. A null with no viewer, from an older panel, clears them
  all. Each panel sends a separate hover for each pointer, and the page orders all of them.
- **Commands and registry changes from the app run after the agent’s current operation** (2026-12-29,
  scour `panel.agent~b1` D90, D93, D94, D97, D100, D103). A label, screen mapper, patch, weight or
  wake callback can ask for a change while the agent is reading or publishing state. The agent
  handles those requests in order before delivering events. Disposal acts immediately and drops
  the queue. Arming also acts immediately so a picker can disarm or renew the arm for its click.
- **A `dispose` made from inside a subscriber returns before its own events go out** (2026-12-23, scour
  `panel.protocol~b1` D30), as any command sent there does. An event reaches every subscriber before the next one,
  so the one being heard goes to the rest first, then `arming` off, and then the subscribers are let go. Sending the
  teardown at once would keep `dispose` synchronous and lose the others an event.
- **The three.js guide's field takes its ripple from the grid it is drawn on** (2026-12-27, scour
  `site.src.snippets.guides` D73), worked out in the patch, not from a `stagger`. A voice asks its stagger once a
  subject and keeps the answer, so a field laid out again would move its instances and leave the wave on the old
  layout. At rate 0 a mix reuses what it read, so there the host calls `touch` after a reflow. The ripple no longer
  sweeps in from the first instance as the scene starts.

Pointer signals in the playground share a moving circle by radius. Custom easing functions
are cached weakly by identity, so an inline closure does not consume a permanent cache slot.
A mix keeps 128 circles and curves ready and lets go of the one read longest ago for the next
(2026-12-23, the agent's call, scour `apps.playground.blits.expr` D45), so a radius read from a level or a subject never
runs out. Each circle reads the pointer itself, so a signal let go of still follows it for whoever holds it.

### Explainer timelines keep an accepted touch scrub

The timeline sits in a page readers scroll past, so it allows vertical panning and pinch zoom.
Once a single touch passes the horizontal drag threshold, the slider cancels native touch moves
so a diagonal scrub can follow the finger through release. The open playground score uses
`touch-action: none` on its drag targets (ScoreLanes D42) so they can take over immediately.

## Playground score

- Each forward staggered resize stop uses the last pass end measured from that loop’s own entry.
  A backward resize can still step by passes where adding loops leaves its right edge fixed.

- Arrangement and Groups compile editable compositions through the playground’s score adapter, so the stories follow the engine’s placement and editing rules.

- A link drop hits the target’s drawn bar, including its fade slopes. Blank space leaves the anchor alone.

- Color gradients keep both sides of every recorded color change so short cues stay visible.

- **A clip dragged under a group that ends stops 1 ms short of that end** (2026-12-23, the agent's call, scour
  `apps.playground.widgets.ScoreLanes.index` D48). Past it the clip has no bar left to drag back. The preview, the
  release, and the arrow keys share the limit. An end that moves with the clip does not hold it: its own, where that
  waits on its start, or a group's that ends with its last member. A group with an unresolved own end
  follows its members until the engine places that end. For a joined clip end, the score asks the engine
  which deadline remains when the cue moves later. The rebuilt preview draws the winning member at
  the actual drag position, including where the winner changes.
- **A touch on what the open score drags never scrolls the page** (2026-12-23, the agent's call, scour
  `apps.playground.widgets.ScoreLanes.index` D42): `touch-action: none` for open-score drag targets. Collapsed strips allow vertical panning and pinch zoom,
  and seek on a tap or a horizontal drag. Blank lanes, group bars, and clips that cannot move still scroll it, but for
  bars and clips while Alt is held, when a press on one drags a link (2026-12-27, scour
  `apps.playground.widgets.ScoreLanes.ScoreLanes.module` D48).
- **A clip or group that never ends can start a link from its end, but not be dropped on there** (2026-12-27, the
  agent's call, scour `apps.playground.widgets.ScoreLanes.ClipLane` D63, D55, D67, D69). A link from the end writes the
  anchor that ends it. One that waited on that end would wait forever, so a drop takes its start wherever its bar is hit.
- **The right edge of a clip with no passes to edit links its end, and is otherwise part of its body** (2026-12-27, the
  agent's call, scour `apps.playground.widgets.ScoreLanes.ClipLane` D71): an Alt-drag there links the end as on any clip,
  and a plain one moves the clip. It is no control of its own, so it takes no focus and has no name.
- **A fade in that is cut short is shortened from where it is drawn, and not lengthened there** (2026-12-27, the agent's
  call, scour `apps.playground.widgets.ScoreLanes.index` D74). An out or a group's end can stop it before it is over, and
  its handle sits at that stop. Dragging right, over lengthening the part nobody can see, does nothing: an edit never
  goes against the drag, as with passes.
- **A clip or group bar is its own fades times every owner's fade-out, stopped where it is cut** (2026-12-27, the agent's call, scour
  `apps.playground.widgets.ScoreLanes.index` D61, D65), as blits multiplies weights. A clip that enters during an owner's fade starts partway down it, and one cut with no fade stops at the height
  it has reached. Where a link meets the bar's out is still held to the bar.
- **An anchor preset names the authored announcement it offers.** It uses the diagram's query
  picker so a cue with the same name cannot take its place. A beat that can only come from the
  host is labeled as a live wait. A cue's missing end or coast disables presets that require it.
- **A faulted blend selector rests every member for that subject.** Each successful selector read
  still places that subject on the blend's stops. A single-member blend has no selector.
- **A drag on the score previews its release's own result** (2026-12-27, the agent's call, scour
  `apps.playground.widgets.ScoreLanes.index` D56, D57, D59, D63, D64, D71, D72): the edit is applied, compiled, and drawn
  as a release would, over an estimate made from the clip alone. That was cheaper per move, but a clip does not say which
  marks an anchor holds or what waits on it. It is worked out again only when the edit changes, always against the score
  as it was when the drag began. An opening, undo, or edit that replaces that composition cancels
  the drag and releases its pointer. Scrubbing can continue across edits within an opening.
- **The closed score draws no tracks of an earlier composition** (2026-12-27, the agent's call, scour
  `apps.playground.widgets.ScoreLanes.ScoreLanes.module` D46): tracks are sampled only while the lanes are open, so an edit made
  while they are closed leaves the strips their clips' outlines until the lanes open. While open, the last tracks stay until
  new ones are done, which is soon.

## Playground

- Timing edges honor named inputs and parameter routing, with an automatic source port.

- Stagger previews and playback compile expressions at authored level values, then stage recorded
  opening values and slider overrides before sampling subjects.

Frame stepping goes back to a retained playback time. Without one, and when stepping forward, it moves by one host frame at the current rate, or one nominal mix frame when held.

A recorded drag stays within one opening. A playhead jump splits it into segments with the held value at both sides of the jump. Segments are applied in recording order as one undo step.

Playground mixes plot subject positions at construction so live expressions can use `around` even without authored pointer expressions. Live aim refreshes custom placement when it reads `around`.

Mike, 2026-12-27. The playground accepts fixed mix steps of at least 0.1 ms in the mix panel, files, and shared links.

Replay retains each advancing frame on the current branch. A seek to the end of a
compacted prefix cannot reproduce the intermediate inputs and frame gaps that a stateful
patch saw during playback.

The Events panel converts between host milliseconds and the booker’s own clock at the
subscription boundary. The engine estimates a clock offset in host units, and the panel
reports bookings and jumps in the configured clock’s units.

- **A keyed channel that waits its whole period shows its keys where they were authored** (Mike, 2026-12-24, scour
  `apps.playground.blits.load` D177), marked as not playing, over stacking them on the last, making them immovable, or capping the
  wait. They used to stack at the end, and dragging one wrote phase 0. The graph holds the first
  value until the end but for a spike at each key between, as weasel's timeline draws its line through every key. A
  zero-period patch uses a nominal 1000 ms editing scale and plays only the first value.
- **A letter's `col` is its column on screen and its `index` its place in reading order** (Mike, 2026-12-24, scour
  `apps.playground.blits.stages` D14), since `place` and `around` read a place by its column. Joined scripts are not supported:
  one letter to a cell breaks the joins.
- **An edit that comes back to where it began is no undo step** (2026-12-23, scour `apps.playground.app.drafting` D37,
  D41, D49): a drag returned to its start, or a typed number Escape puts back, leaves undo and redo as they were.
  Compositions compare by what they save as, since every edit builds a new object. Recording it would spend an undo on
  nothing and lose the redo stack.
- **A burst of commits belongs to the key, button or wheel that began it** (2026-12-23, scour
  `apps.playground.app.drafting` D32, D35, D36, D38, D42, D47, D48, D51): only that press ending, focus leaving its
  field, the window losing focus, or another edit makes it an undo step. It rests on a timer only while nothing is held.
  A key or the wheel used while a button is held steps in a burst of its own, and the button's next repeat starts
  another (2026-12-27, scour `apps.playground.app.EventsPanel` D63, D66).
- **Voice and announced mark edits preserve the last target of an unchanged anchor** (2026-12-28, scour
  `apps.playground.app.App` D35), as group edits do.
- **Undo and redo across an opened preset, link or file unfold the score** (2026-12-23, scour
  `apps.playground.app.drafting` D54), as opening one does: a group in the composition that comes back may share an id
  with one folded in the other. Undo within one composition keeps its folds. Opening the composition already showing is
  no undo step, but starts its folds over. The Voice tab's panels start over at the same times, clearing the selected voice or group, dropping a selected key
  and what a live control holds (2026-12-25, scour `apps.playground.app.RulesPanel` D19). The diagrams do too, dropping
  Flow's channel fold and folded cards, while each opening keeps the places its nodes were dragged to (2026-12-27,
  scour `apps.playground.app.DiagramTabs` D12, D14) for as long as undo or redo can reach it (2026-12-27, scour
  `apps.playground.app.DiagramTabs` D15). So do the score's tracks, which are empty until the new ones are done, and
  the player, which plays what was opened without the changes made live before, even where it is what was already
  showing (2026-12-27, scour `apps.playground.app.SpecFields` D39). Opening what is already showing is kept outside the
  history, against the opening the steps hold, so undo and redo on either side of it stay in that opening and start
  nothing over (2026-12-28, scour `apps.playground.app.useComposition` D27). Writing it into the value showing left the
  steps beside it with the old one.
- **A wire names the source it was dragged from, not the shortest query** (2026-12-27, the agent's call, scour
  `apps.playground.blits.blend` D88, D91, D84, D94): a top-level wire writes `{ name, resolver: 'first' }`, since a bare
  name means the last of it and a mark announced live would take it over. One that no lasting query picks gets the
  plainest that is right for the authored marks. The score and the Timing tab still draw such a `first` as one link. Anchor presets use the same
  query picker for the voice they suggest and for authored beats. Moving a voice can change a
  time-based pick. The engine compares the requested marks of voices, groups and authored announcements.
- **The playground's tag preset says what its query hears** (2026-12-27, the agent's call, scour
  `apps.playground.blits.blend` D90): "start after the first voice, group or mark tagged "lead"". A query by tag has no
  voices-only form, and naming today's first voice instead would stop showing a tag query.
- **The latest thing asked to open wins** (2026-12-23, scour `apps.playground.app.EventsPanel` D23): a file asks as it is
  chosen, not once it is read, so a preset, link or file opened during a slow read stays, and the read that lost
  neither opens nor reports a fault. A link asks as the address changes, not as `hashchange` reports it, so a read that
  ends between the two loses to it (2026-12-28, scour `apps.playground.app.useComposition` D33). An edit made during the read is no such request: the file opens over it, and undo
  brings the edit back. A refused link or file says so above the panel tabs, whichever tab is open, until anything else
  is asked to open (2026-12-25, scour `apps.playground.app.RulesPanel` D16, D20); an edit leaves it up. A refused
  link's notice also goes once the address holds no link, as after Back: the link was left there to retry, and the notice
  would describe something gone. A refused file has no such place, and stays (2026-12-28, scour
  `apps.playground.app.useComposition` D36).
- **The booker's tag is matched against the tags the composition has** (2026-12-23, scour
  `apps.playground.app.drafting` D30, D52): the text as typed where a voice, group or announced mark carries exactly
  that, else trimmed where one carries that, else as typed. The tags editor trims, but an imported tag may hold outer
  spaces, so always trimming makes one tag unreachable and never trimming misses the other when pasted with a space.
  Whether it takes only one tag is a control of its own (scour `apps.playground.app.EventsPanel` D22), so an empty tag
  field means the empty tag, which an imported voice may carry, and never every voice.
- **The Marks table lists the marks reached newest first, then those to come soonest first** (2026-12-27, scour
  `apps.playground.app.EventsPanel` D61), over one order for the whole table. Newest first throughout would put the
  furthest mark to come on top and push one just announced down past every mark the score still holds.
- **Focus follows a fit step as its arrow moves it** (2026-12-27, scour `apps.playground.app.EventsPanel` D71), over
  staying in the place it was pressed: a second press there moved the other step and undid the first. At either end,
  where the arrow turns off, focus goes to the step's other arrow.
- **The start field takes a time before 0** (2026-12-27, the agent's call, scour `apps.playground.app.SpecFields` D30), as
  blits and `load` do: the clip is already part way through as the mix begins. Clamping it rewrote what was typed. A
  drag on the score still stops at 0, since a clip dragged off the left edge could not be dragged back.
- **A panel asks the edit why it is refused** (2026-12-27, the agent's call, scour `apps.playground.app.SpecFields` D24,
  D25, D31, D36), over a check of its own in each control. `tryVoice`, `tryGroup` and `tryBlend` give the composition or
  the reason, from the checks that refuse it, so a control is off exactly where its edit would do nothing: an anchor
  preset, a span's order, the unblend button. Text that is refused stays in its field with the reason under it.
- **A voice an anchor waits on cannot be deleted** (2026-12-27, the agent's call, scour `apps.playground.app.SpecFields`
  D38), as a group cannot: what waited on it would wait for good, with nothing to say so. One whose anchor finds another
  voice after the deletion does not hold it back.
- **A mean's stamp counts the value already held at weight 1** (2026-12-27, the agent's call, scour
  `apps.playground.widgets.FoldStamp` D10), the default weight, so a voice at weight 1 goes halfway, as a second voice does in
  the mix. Holding it at the voice's own weight would go halfway at any weight above 0, and jump at 0.
- **A stamp ignores bounds on a rule that takes none** (2026-12-27, the agent's call, scour
  `apps.playground.widgets.FoldStamp` D11), as the channel does, over splitting `NumberRuleSpec` in two: the rules panel
  drops such bounds and `load` refuses them, so the split would only restate those checks.

## GPU stagger clock edges

The GPU keeps the staggered subject clock in two parts when it classifies a start, pass seam or
end. The residual breaks a tie at a rounded edge, preserving the CPU's pass until the subject
actually reaches the seam. The start, span and duration carry their own residuals too: an edge at
5 × 1000/60 ms is no f32, and a clock exactly on it would otherwise read as just short of it.
Two f32s hold about 48 bits, so a clock closer to an edge than that counts as on it.

Motion rows also carry a release residual, plus a duration residual for tweens or one
crossing residual per axis for bounded glides. Both anchor clocks and held-clock offsets
retain their residuals. The shader subtracts the release as a pair and uses both parts
to classify a tween jump or glide crossing. Tween ramps interpolate relative to split point times,
and a Bézier tween carries the quotient residual into its solve. Staggered fade-in origins, held
end times and durations also retain residuals. Fade envelopes and tweens share the step and
point comparisons on the split clock.

## Capped fixed steps on seek

Fixed-step batches and generations have a read order within each subject’s history. A snapshot
keeps its position in that order so a later read or rebuild in the same frame still replays.
Older pages use frame order and put the snapshot’s generation first among same-frame rebuilds.

A seek reconstructs each subject from the fixed-step batches taken when that subject was read,
including each capped batch of a catch-up read. A batch records the frame, cursor range, weight,
and whether it ran one reduced-motion callback. It belongs to the subject’s generation, identified
by its step origin and rebuild count. A known log can be empty when no steps have run. A seek
between reads restores the recorded batches first, then takes any remaining due steps as one new
capped batch. With a store, each copy of a record is paged with the reads made up to the next copy.
Older pages with ending ticks still replay those boundaries. When the reads do not reach the
restored state, the mix falls back to transport frames and retains the warning for missing times.
A sampler that throws after stepping, or a step that throws after earlier ticks completed,
still keeps the state copy due at that frame.

## Stress demos

- **Idle accepts size 1 only.** Its one subject and one voice are the runner's smoke workload.
  A capture's size describes the workload it ran.

- **Remote stress capture markers expire after ten minutes without a heartbeat.** A worker
  refreshes each marker every minute through synchronous checks. Local markers use the process ID
  to check liveness.

- **A heatmap or fallback grid axis with more tiles than device pixels blends them** (2026-12-23, the agent's call): its
  tiles meet on whole device pixels while each has at least one, and otherwise keep their exact
  edges. Each device pixel averages the colors by tile coverage before rounding to canvas bytes.
  Full coverage is opaque, and an incomplete row leaves the uncovered part transparent.
- **The timeline's references are always read by projection** (2026-12-23, the agent's call): one whose
  frame lands on a checkpoint could pull it, but then the frame-rate comparison compares two read
  paths as well. A pull that disagrees with a projection is reported against the live read.
- **The timeline's `reversals` counts turns, not commands** (2026-12-23, the agent's call): the reel's
  rate going from 0 or above to below 0 in played frames. A ramp canceled before it turns counts
  none, and neither does a rate a seek restores.
- **One shuttle ramp has one duration, in host time** (2026-12-23, the agent's call): the mix's ramp takes
  host ms and the reel's takes mix ms, so the reel is given the mix time its mix covers meanwhile.
- **A feed item leaves only once its entrance has finished** (2026-12-27, the agent's call): picked from every item, most
  departures at high churn were ones cued that same frame, so the demo timed interrupted entrances
  rather than a feed retiring its rows. The list now settles near one entrance's arrivals above
  about size 13, so feed runs from before and after this are not comparable. An interrupted entrance
  has a test of its own.
- **The feed keeps every arrival** (2026-12-27, the agent's call): one that finds the list full waits for a later
  frame. Dropping it would play a lighter load than the size asks for.
- **A debugger's seek does not rewind the feed's list; playing on brings the mix back to it** (2026-12-27, the agent's
  call): the first frame churned with calls still ahead on the tape cuts them, and with them the
  fades and drops of items long gone. That frame fades those entrances again, cues again any the seek undid, and sends each
  row where the list has it. Scrubbing back to the present makes no call, so it changes nothing. While
  held, nothing arrives or leaves.
- **The deck's presenter makes no press while a debugger holds the mix** (2026-12-27, the agent's call): a held
  seek waits for `free`, so pressing on would land every press at once there. The script moves on by
  the frames held, and draws nothing meanwhile, so a run with no hold plays as before. A postponed
  second press is dropped if the debugger has moved the clock outside the entrance it was meant to cut short.

## Fireworks

- **A bang a stall missed sounds with the burst the late frame draws** (2026-12-28, the agent's call, scour
  `apps.fireworks` D23), over the Tone driver's default of dropping a hit seen more than 50 ms late. The two are in
  step on that frame, and a burst in silence is not. It sounds only while its bloom still plays: one that ended inside
  the stall draws no burst. Crackles keep the 50 ms, so a stall does not pile the missed ones onto one instant. The
  driver refuses an infinite `late`, so the page gives it 20 s, more than a bloom lasts at the slowest speed it sets.
- **A driver states the most it may keep, and `checkDriver` holds it to that** (2026-12-28, scour
  `core.mix.debug.drivercheck` D69, D71). It inferred a bound from three readings of `size`: a bounded log still filling grew in
  both windows and was reported, and a leak that wrote rarely missed one and passed. Moving or adding windows trades one error for the
  other. `limit` is on the run, not the scene, so `make` can work it out from `opts.history.ms`. A `size` with no `limit` is a
  problem in itself, as falling back to the guess would keep both errors. Every run checks its own
  limit after each frame. The short-history endurance runs fill history and then pause, alone and
  on a shared transport when the corresponding driver exposes a size.

### The center of an around ball keeps its weight at radius zero

The center takes `ease(1)` as the radius shrinks to zero. Only a subject exactly at the center receives that weight from a point ball.

### A level drag keeps what it recorded on each pass

A backward scrub starts a new pass. A loop carries the held value through the end of the old lap
and the beginning of the new one. Later passes replace earlier moves where they overlap. The drag
is one undo step.

The recording limit gives the new take priority. Thinning keeps the endpoints when the budget
permits and drops samples with the smallest changes first, starting with redundant samples.
- **Array callback qualification uses fitting writers for both full and incremental passes**
  (2026-12-28, scour `core.lanes.qualify` D16 and D20). A fitting writer can support a
  callback on a channel closed by a third voice. A named callback on a crowd needs support
  of its own. Probing between cues gives the same lane decisions and reasons as cueing them together.

- **A projection owns the first stretch it samples for an unread motion subject**
  (2026-12-28, scour `core.lanes.keys` D20). Its stages and repeated probes share that stretch.
  The subject’s first live read still takes the starting values in effect when it runs.

- **A replacement band changes at its subject's read** (2026-12-28, scour
  `core.lanes.keys` D19). A fill leaves crossings for the general fold to apply and record
  when the subject is actually read.

- **A lane callback’s sample time counts toward `dt` when its subject is read**
  (2026-12-28, scour `core.lanes.crowd.rows` D15). A fill can reuse a sample that
  a probe takes from it. If the subject skips that frame, its next callback counts
  from the previous probe.

## Live playback controls occupy their own layout space

The controls sit above the demo output and can wrap as the viewport narrows or text grows. While playing, the pause hint reserves the same space whether the window is focused or blurred, so switching focus does not move the artwork.

- **The color strip keeps its newest swatch visible.** A playhead over its final color cell moves to
  the pixel immediately after it, including past the right edge when the swatch ends there.
  It waits there until the shared time axis catches up.

- **The plan shades the time ahead in the mix clock's direction.** An agent reports a backward
  clock even while the debugger holds it. Shading starts at the raw clock, and the shared axis leaves
  room in the playback direction. A clock stopped with no ramp uses the forward interval.
- **A rate write before play poses the voice as a cue at its opening rate would.** A reverse endless
  loop has no first pass. A pause before play holds the first frame unless a seek or a fit positioned
  the voice. A ramp from rest uses the first direction it moves. History keeps that opening
  direction when it restores the controls.

- **A pending voice with freeze before shows the frame it will open on.** A reverse cue's default
  end position holds as it would with an explicit seek, while a child skipped by its fit retains
  the fit's held-frame behavior.

### GPU shader compilation during live edits

Mike, 2026-12-27. Each GPU side runs up to two pipeline compilations and keeps only the newest waiting shape. Readiness already handed out for a superseded waiting shape follows its replacement. Closing a side or losing its device settles readiness for work still waiting to start.

A compiled GPU stand-in can fold the channels it supports when the requested kernel exceeds
the device’s binding limits. The oversized kernel is not queued for compilation.

### Subject registration during a GPU fold

A query on the same GPU side from a callback inside its fold answers null.

A fold belongs to one subject registration. A host callback that replaces it abandons that fold and the next attempt uses the latest list and fields. Any exception from the abandoned fold is discarded with it. Repeated replacement fails after a bounded number of attempts so the host can fix the callback and retry.

### Held function-patch frames lend zero velocity

A staggered subject before its first pass or after its last pass lends zero velocity while its edge frame is held. Without a freeze or remap, a patch that uses `setting.elapsed` can still compute a changing value beyond its span. Velocity reads follow the documented hold.

### Paced paths carry eased travel past their ends

A paced Bézier extends along its endpoint tangent by the remaining eased distance. Adding collinear handles to a paced line preserves its overshoot and undershoot.

### A release callback reads the stretch that precedes its change

While a motion is working out a change, a nested read can see earlier changes. The in-progress change and all later changes wait until the callback returns, including stretches already committed.

### Penner bounce fits preserve intermediate contacts

Each bounce contact is a fixed breakpoint of the linear fit, with its exact phase and
height. Error tolerance alone allowed the fitted bounce to miss the surface.

### Motion runs after retirement

Retirement leaves motion runs available to explicit-time reads. A mix remembers the patches it
played by weak reference so a later subject drop can release those runs. A drop keeps the run
while another mix playing the patch still holds the subject.

### Shared runs during subject fades

A subject fade releases the motion run only when no other active voice playing the patch reaches
the subject. The mix that owns the patch's clock performs the release.

### Canceling a fade before the voice starts

A pending voice that has shown nothing starts with its ordinary envelope after a rise cancels its
fade. A voice that freezes before its start can already show a frame and keeps a ramp to preserve
continuity.

### Timing dates passes on the same clock as marks

Timing waits for an unreachable start and omits a pass the clock never reaches. A reached pass can still have an infinite end (scour `core.marks.timing` D36, D39 and D42).

### A reducer reading its mix sees the last sampled reduction

Reads and copies made inside the callback use the prior frame’s answer until the callback returns (scour `core.marks.timing` D41).

### An empty arc part contributes no takeover or blend

It leaves a replacement donor playing, and a fade is carried by a part that has a playable segment (scour `core.marks.arcs` D88 and D90).
### Stored widths for vector replacements

A packed vector lays out each member at a fixed offset. Bare array replacements made with
`last` carry no stored width, even when the replacement type is a tuple. Use
`vec(n, last<number>())` to declare the width of a replacement array member. Custom array
channels without a rest declare `Channel.width` so packing and pulling use the same layout.

A packed vector requires a stored width on every possible array member, including each arm of a
conditional channel. A whole-array mean can omit width when used directly; a packed mean must
declare it before the vector can hand the interpolation its array.

### Reverse rates inside recorded calls

A grouped negative rate or ramp on a mix steers the host drive during the live call. Replay skips that write so forward playback can pass the call again. Nonnegative writes set the recorded pace and also retarget any drive the same live call started.

### Clock queries during a replayed rebase

The outstanding recorded gap holds the pace at the current position. Future queries spend the gap before advancing the pace, and future crossings include it. A host rebase discards its own elapsed time and leaves the recorded gap to later syncs. Announcements take host timestamps, and their mix-time queries use the held pace at those timestamps.

### The engine keeps the same-frame cut for archived announcements

A seek to a mix drop rewinds to before the drop. An announcement made later in that frame leaves the live clock and stays out of prepared history. The engine filters its archived row by announcement order and frame. Stores keep their frame-based cut API.

### Preparing scoped host reads includes the checkpoint interval

A store may return just the most recent scoped host record at the requested time. When an older subject checkpoint can seed the read, preparation also loads from the checkpoint to capture the intermediate changes. The request still covers the same target time, and stores keep the same load contract. A numbered preparation picks the host record and checkpoint by frame, loads the interval by time, and keeps the rows of both loads, since a time load can leave out the record its frame bound named.

### Subject leavings follow retained frames

A leaving stays while a retained frame can restore the life it ended. This includes an earlier frame across a paused gap, and the leaving’s own frame when its read came first. The frame sequence also gives an expiry order when changing grids moves the sampled time backward.

### Explainer tracks show what a scrub to each sample time shows

Offline previews keep history and a tape so the player can seek to their samples when a sync falls
short, including when a scene pauses its mix. A zero rate still holds live playback.

### A history store belongs to one clock

Registry history defaults apply to independently numbered clocks. Archive keys and cuts are local
to a clock, so supply a store on the solo mix or shared transport that owns it.

### Watched reads carry the time they sampled

A grid write can change sample time within one watched visit. The frame keeps the first time,
and each probe and pull carries its own. The panel combines reads for a subject at one time.

### Archived poses keep session references

A pose's emitted sample, base and slope follow the same copying rules in an archive as in a
resident snapshot. The engine copier decides which values it keeps by reference, and the store
receives plain placeholders for them. Enumerable symbol keys are stored as entries that name
their copied container and carry the key as a session reference.
The transport retains the exact references strongly until the archived rows are replaced or cut, or the
transport goes away. A row from another session can restore its plain data, but drops a sample
or individual base or slope channel that needs a reference that session no longer holds.

### Recorded mix calls are synchronous

A `Mix.call` callback finishes before its recorded context closes, both live and on replay.
Callers finish asynchronous work first and make a call for the changes that work produces.
A returned thenable is refused. The usual thrown-callback rule still applies to changes
the callback made before returning.

### Archive callbacks read resident history

While a transport is restoring an archive, its callbacks can read frames already in memory.
A read that needs the archive throws until the restore finishes. If a callback throws during
staging, the preparation remains available for retry. Staging decodes only the rows missing for
each subject life. Installing the archive runs no callbacks and merges records into lazy subjects
without materializing them.

### Numbered archive loads follow frame order

A paused clock can write several snapshots at the same time, and a late fade can file a newer
record at an earlier time. A numbered preparation passes the frame to the store so its lower
bound is the last record at or before that frame for each archive key. A time preparation asks
for the timestamp boundary and keeps subsequent frame records as well. A numbered archive
read requires a numbered preparation because time ordering can omit its earlier checkpoint.

### Placement cycles distinguish prerequisites from bounds

The cue checks the marks it can affect, including marks projected through an owner and the floors and
rank order a span uses. A cycle of prerequisites cannot place. A bound, such as the start clamping an
out or the out cutting off a coast, can participate in a consistent cycle. Refuse a bound cycle only
when its known offsets make it contradictory. Offsets through a variable owner clock or a query that
chooses by time can be unknown, so those bounds alone do not justify refusing a cue.

A layered boundary's custom mark depends on the first layer that defines it. A fixed initial
seek on a plain clock keeps the offset to the first pass that can reach the mark known.

### A cue's `seek` skips the hits behind it

A voice cued with a `seek`, or under an owner with one, never plays the hits the seek put behind it (Mike, 2026-12-29,
scour `apps.playground.blits.clip` D109). A seek of a playing voice already skipped what it jumped over, and a named
mark already went by the first pass that reaches it from the start. Hits did neither: one cued ahead sounded before its
voice started, and a loop cued several passes in played every hit it had skipped together. A voice whose start has gone by
still takes what it missed since that start late. The playground's score draws none before the cue, on clips and headers alike.

### Anchor joins order marks by mix time

A mark carries its mix time alongside its reading on the owner’s clock. Apply an offset on
the owner’s clock before dating and ordering the result. An unshifted mark keeps its date
across changes in the owner’s rate and while that clock holds a reading. Unknown members
supply lower bounds in mix time so an `any` can wait for a potentially earlier mark.

### Pending `next` anchors keep their selected mark

Paging also keeps marks from the earliest sampling time available to a fresh cue, including
a cue made after seeking to a retained frame. Sampling is monotone between grid settings,
so the oldest landing time and subsequent grid settings supply the floor.

While the edge can still move, its `next` query searches from the previous placement sample.
The first search begins at the cue or its earlier placed start. The last usable pick remains a
candidate by identity even if the clock moves its date or its voice leaves. History restores the
search and the selected source, and paging retains the announcements an open edge can still use.

### Waiting children leave at their owner’s opening

A child whose anchored start has no answer can still start while its owner runs backward. It keeps
the owner before the owner reaches its opening, and can wait through a scheduled forward return.
The closing edge is zero on the owner's own elapsed clock. Remapping the clock for children
does not move that edge. A waiting child cannot leave before it was cued.

## Traveled additive layers keep coverage

An additive layer traveling with headroom keeps premultiplied linear intensity and its coverage
in four axes. The fourth axis from -3.5 up to -3 carries fractional coverage, while the exact add
tag -3 means opaque. Reusing the layer in another mode uses its unweighted color and coverage.
Laying it directly as add uses its stored intensity.

## Easing weights keep a mix awake across omitted probes

A live follower that last returned short of its target stays unsettled even if the
host skips that subject for a frame. It settles on a later read that reaches its target.
Dropping the subject or retiring the voice ends that obligation. A host that permanently
stops reading an easing subject can drop it so the mix can sleep.

### GPU landing before the first dispatch

A registered subject counts toward a motion voice's landing as soon as the GPU's
reach and delay answers include it. The landing query uses the stretch a first
read would start. Its result follows the voice clock even if the host never reads
the GPU channel, and asking leaves the GPU's meeting record untouched.

### Permanent motion landing for sleeping mixes

A handle reports whether the latest sample landed. Mix stillness requires the
remaining motion to stay inside tolerance, because a sample that snaps to its
target can be followed by one that moves again. The spring's remaining energy
bounds both its distance from the target and its speed without changing samples.
For an undamped length settle, use the exact orbit peak across the solver coordinates.
- **A seek finishes its landing before notifying bookers.** The debugger counts the visit and the
  reverse drive takes its anchor before a cancellation or listener can seek again. A nested seek
  supersedes the earlier seek's remaining notifications.
- **A store paging failure after successful seek moves is reported after the seek lands.** The store
  may already have accepted records. The seek settles its remaining effects, pins and rebases the
  clock, and delivers the landing before throwing the first paging error.

### Copying values kept by a patch

History copies values held by `setting.keep` as `structuredClone` would. The
patch clone hook copies only the state declared by the patch. A kept value
can belong to a signal with state of its own.

### Frame order in history journals

A grid write can lower the sampled time while frame numbers continue to rise.
A read from a sampled journal takes the newest entry in frame order that fits
the frame cut and the sampled time. A coalesced entry keeps the time of its
latest sample.

### Timing stretches on a reversing clock use the run that played them

When a reversing mix clock will not return to the end of a timing stretch,
both ends use the dates from the run that played it. Its opening can have
a different host date from the corresponding start in `marks`.

### An arc’s early fade carries its first opening

A fade begun before an arc opens carries its enter, or its active part if it
has no enter. The part lists its start when it opens during the fade.
An exit joins a fade only once it has started showing.

### Only blended arcs keep reduced-motion switches

A blended arc keeps one time for each switch during its life. A backdated fade
can land in any earlier blend, as it can land in any earlier fade-in stall.
An arc without a blend has no boundary that such a switch can change.

### An announcement keeps the position where a drive passed it

An announcement uses one host coordinate for its timestamp on either side
of a reversal. Once a drive passes that timestamp, the debugger keeps the
mix reading from the drive, including after the pace resumes. Marks already
behind the clock on the pre-drive pace still follow its moved dates.

### A cue canceled before it opens never answers for its start

An anchor to the start of a voice let go of before it started waits, whether
the voice is still pending, kept in history, or forgotten. Answering with the
time it would have started places a cue by something that never plays, and
`marks` lists no such start.

### Stagger replays follow the tape place, and page their answers

Stagger replays and projections use the tape place to decide which subject departures have happened. The place orders calls and distinguishes frames that share a clock time while paused.

Store-backed mixes page stagger answers and departures on the `stagger` stream as they leave memory. Preparing an older frame restores those entries before replay, so an ongoing voice keeps the answers it gave on the recorded run. A paged voice also keeps the answers it took at cue for its named subjects. Older records, and subjects absent from the saved list, take their answers from the revived spec.

### A blend selector owns separate kept state

When a selector’s ball implies a bound for some members, the frame’s ball limits same-frame
refreshes for all members. Outside that cutoff the shared selector reads zero.

A blend selector keeps state per blend and subject. A patch keeps state per voice and subject.
The same owner object can identify a helper in both callbacks, so the blend gives selector entries
private keys. Projection copies share the key namespace so history can restore those entries with
the member records that carry them.

### Finder callbacks see unresolved membership in projections

A bound and its projection copies share the active finder call. A nested probe sees empty
membership while that call is active. Once it returns, a current copy can use that frame's
answer and a copy at another time resolves membership for its own frame.
A bound that already has this frame's answer keeps it while a copy's finder runs (2026-12-30, the agent's call):
reading it asks the finder nothing.

## Negative ranges for maximum channels

A bounded maximum rests at its finite negative lower bound and fades contributions
toward that bound. A nonpositive range needs a finite lower bound to supply a fade
target. The stock zero-based numeric fast path applies only to the original scale.

## Identity metadata on bounded arrays

A channel can define `clamp` to return an owned bounded array. It sees the original
array when an element exceeds the bounds, so metadata keyed to a frozen array
can follow the clamped result.

## Borrowed object accumulators

The fold saves an owned copy when it borrows an object accumulator. The next merge on
that field sees the original identity while the original still holds the saved contents.
If scratch reuse changed those contents, the merge sees the saved value. The pose gets
the saved value when the fold closes.

### `touch` tells a missing argument from an undefined subject

No arguments invalidates every subject. A single argument selects that subject, including
undefined when the mix admits it. A caller resolves an optional lookup before it touches.


### Packed role arithmetic

A packed role uses a vector's custom interpolation when each writer contributes evenly across
its axes. This also applies to a nested vector containing a heading. Stock interpolation in a
packed role still resolves headings by circular mean. A custom vector fold takes the whole
result whenever every axis took the same total weight.
### A held last frame holds the subject’s clock

When a finite pass ends, a subject that still shows its last frame reads the
end of that pass. This applies while staggered subjects finish, during a fade
after the last pass, and during an explicit after freeze. A stepping patch
takes its last step to that edge. A reverse clock approaching the end from
outside the pass still hides the subject unless the voice freezes after.

- **A panel source identifies its opening state**. Delivery can queue a snapshot behind the
  event that caused a subscription. The wire uses the source's opening flag and uses synchronous
  subscription timing for older sources that omit it.

- **Each page pointer keeps its own hover while picking is armed**. The most recently moved
  pointer shows. When it leaves, the previous pointer still on the page shows again.

- **A picked subject's pose and weights are captured in its watched visit**. A watcher can
  request a subject along with its frame. The engine keeps the weights from host reads and
  fills in missing pose channels before calling any watcher. A subject only the panel reads
  gets its pose and weights from the projection that folded it. A visit that has already ended
  can only report the host reads it kept. Older copies of blits can still plot their host reads.
- **Read-ahead visits known stops when a voice can carry state.** User samplers can call `keep` on
  their first read, and rest-less bands with distinct thresholds can carry an earlier weight
  through a later read. Both get intermediate reads even when the voice has no step function.
  What a sampler keeps goes with its voice, so where only samplers could carry state and no taped
  call is ahead, the stops begin with the earliest voice whose overlap reaches the time read. A long
  queue of short voices then costs a read the one playing, not every one before it.

## Status light controllers belong to the mix

Every view using a mix shares its one tint voice and pulse tag namespace. Separate controllers
would blend the tint twice and could take over each other's pulse tags.

## A socket light starts from the current connection state

A watcher attached during or after closing shows paused until it sees a close event with a reason.
A closed socket exposes no close code, so its initial color cannot establish that it failed.

## Playground startup messages have their own scroll area

The loading and no-script messages use a viewport-height scroll area so their instructions
remain reachable at high zoom, while the full-window app continues to own the viewport.

## React demo events use the stage loop's input gate

The React demo registers input through React's event handlers and calls the stage loop's
`act` from them. This is the gate `d.on` uses to paint after input, including while paused.

## Lamp glow replays the pointer position from its cue

The patch-library demo maps the moving row into fixed lamp coordinates when the pointer or
layout changes. The glow voice owns that point, since a live seek reads host fields from the
current host and only a historical projection reads their recorded values.
### Envelope ramps have full weight at their full endpoint

A fade in or recovery that has reached full progress, and a fade out at its starting
edge, have full weight. Easing shapes the ramp between its edges. The center of an
`around` ball still reads its easing curve at full progress.

### An owned fade dates from how its cue was placed

A child whose start its owner has already reached when the cue is placed inherits
the first start. A clock held exactly at that start dates it from the cue.
A child still pending at the end of placement dates from its first eligible
opening, even if an owner seek opens it in the cue frame.
### The antipodal cut of a weighted heading

A weighted heading uses a wrapped reference. When a member is opposite the mean within the
rounding error of the resultant direction, its offset is the negative half turn, the same
convention as an exact half turn.

### Role bands in history

A role’s band state is written to all its members on a switch. Any of them can lead after a
seek or a projection and must restore the same latch. A member cued since the last switch
can restore it from the newest mark kept by a peer.

### Packed ordered color stops

A packed motion stores the authored ordered layers of each endpoint. During travel it solves
their compact OKLab averages and keeps its tangent in that numeric space. At the start and the
landed end, or while holding the same layers, it gives the authored stack back. History restores
the stored endpoints and tangent directly.

## Calls made while merging fix runs

The agent's, 2026-12-28 to 12-30. The numbers are skulkr fix runs.

- **Idle chains:** a finished voice stays until a frame of reads has gone by since it ended. Taking it out at once cost `swap` 5.6% and
  `swapkeys` 6.2% (`bench/runs/2026-12-30-idle-chains-early-ab.txt`).
- A motion release or rewind goes by the clock it was made on, not its owner (938 over 945). A seek skips a patch only when another
  mix on the same clock plays it now.
- The debugger's detached transport shares the live one's clock (`shareClock`).
- An enter an arc holds where it has no active stays held through a fade begun in the hold (a fix to 937).
- `main`'s easing, remap, stretch and path code stands over 940's, which fixed the same defects.
- 922: `main`'s code stands for every `answers`, `reads`, `mirror` and `met` defect both fixed; only its `core.gpu.side` D67 to D74 came
  in. After a seek back, a GPU answer standing at that frame wins over a later CPU meeting. 922 dropped the CPU record for any
  targeted voice on a GPU mix; here it goes only where the GPU holds an answer (`gpuAnswered`).
- A fade set for the very time an arc ends never begins (`main`, `core.marks.arcs` D95), so 937's test fades just before the end.
- 916: a host timestamp already past goes by the pace's offset, one to come by the drive's (`hostTime`). `main`'s drive landing and
  announcement dating stand. A held drive lands each numeric edge once.
- 916 also ended a voice at once when its owner's clock turned back short of the voice's `out`. It now plays until that clock runs back
  past its start, as `main` had it and `timing` says. An `out` dated by something the clock did read, as an announcement, keeps
  916's date.
- 763: the score refuses a drag that leaves a clip too short to reach the `in` another clip waits on, since blits then gives no `in` and
  the waiting clip never starts. `apps/playground/test/scorePreview.test.ts` was changed for it; the maintainer was told and has not objected.

## A pose always holds a field it promises

- **A pose keeps promising the rest of every channel that has one** (Mike, 2026-12-31), over leaving unwritten channels out. A probe
  spends 13 to 16% of the `named` row writing rests (`runs/2026-12-21-named-prof-v2.0.0-vs-37c_b14.txt`), and saving that would hand
  every host a missing value to check for.
- **So `Kit` refuses a channel with no rest for a field the pose always holds** (Mike, 2026-12-27, scour `core.types.patch` D93). It
  asks for `rest` itself, as `Resting`, over a brand only stock makers could give, so a host's own channel qualifies by having one.
- **A field typed to take `undefined` takes any channel** (the agent's, 2026-12-31), as reading it already answers `undefined`.
- **`PatchKit` is left as it was** (the agent's, 2026-12-31): a patch's kit says how its values combine and promises no pose.

## What a placement waits on

`mix.waits` (Mike, 2026-12-31).

- **A settled side keeps what placed it** (Mike), over asking its query again: a voice cued since can match it, and would be named as
  the cause of a start it had nothing to do with. Each anchor keeps its source with the voice's controls, so a seek puts it back.
- **It names a voice by `id`, as `mix.marks` does, not by handle** (the agent's), so it still answers for one that has left memory.
- **A member with no answer by the time its join settled says `never`** (the agent's), even if its mark comes later.
- **A child whose predecessor has left keeps the turn it was given** (the agent's), though later fits no longer count that one.
- **`next` keeps the beat it picked while its join waits.** The playground's Timing tab drew it asked again each frame, and left an edge
  dark under a voice already playing.

## What a muted voice still does

The agent's, 2026-12-31, for the `muted` Mike asked for on 2026-12-27.

- It lends its velocity to `replaces` and `mix.velocity`. No weight or fade scales that velocity, so a voice silenced by weight lent it
  already, and a solo's voice then starts at the speed it has in the full mix.
- It closes no channel to lanes, since it adds nothing to one. On the GPU it does keep the channels it writes on the CPU: a patch there is
  called by the CPU's fold, which a channel folded on the GPU never runs.
- It is fixed at `cue`. A host that turns a voice up and down writes its `weight`, as `show`'s `muted` cue does.
- A history store keeps the cue’s mute setting with the voice, so revival preserves audible and muted cues even when the template differs.

## A bound changes what is read, not what a read is given

The agent's calls, 2026-12-31, building the bounded weight's step.

- **A read outside the bound counts as a read.** The signal is not called, but its next `dt` counts from it, as it would unbounded.
  The other choice, `dt` since the signal was last called, is what made a `slew` jump.
- **The unbounded voice with lanes off is the reference.** `test/bounded-steps.test.ts` holds the bounded voice, and the unbounded one
  on lanes, to its poses and to every `timestamp` and `dt` it hands the signal.
- **A ball is taken at the first probe or pull of a frame, of any subject.** `around` already promised that a ball moved between two
  probes reaches subjects outside it only in the next frame; lanes kept that and the general path did not.

### A show cue honors an inherited after freeze

A patch layer that holds its last frame cannot also honor an explicit end. Show construction
refuses that combination once the factory gives its layers. A cue can opt into ending with
`freeze: 'before'`. Motions continue to use their scheduled limit.

### Recursive velocity reads

A voice's velocity read may ask for an earlier sample. Asking again for the same voice,
subject and requested time throws: a read that depends on itself cannot contribute a
speed to the tagged total. Handle reads and replacement handoffs follow the same rule.


### Shader callback effects

A shader callback computes the same channels as its WGSL runner. Its setting exposes
sample inputs. A separate plain patch owns any events or retained state, so compiling
the shader cannot change whether those effects happen.


### Reduction before a fade

A host fade resolves reduction before it changes any voice or records the call. This
includes a zero-length owner fade whose retirement needs a natural end mark from its
children. If reduction throws, the fade can be retried from the same state. A rest
mute uses its duration override only for owners.


### Clock and reduction during frame catch-up

Each missed frame uses the clock and reduced-motion setting sampled for that frame.
A frozen voice steps to its edge once. Fixed ticks and reduced steps can share a
catch-up. Signal and host values still follow the reading frame unless history
captured them, since skipped reads did not necessarily sample those inputs.

### Stock motion spaces agree across copies

A stock motion solver has an identity shared by copies of the same release. A vector
compares its member solvers by that same identity, along with their widths and layout.
Empty members occupy no solver stretch, and a single full-width solver moves as it does alone.

### Registry notifications follow the order of changes across releases

A registry change takes its recipients when it is raised. A subscriber added during delivery can
initialize from the current entries without receiving those queued changes. A stop takes effect
before the next delivery to that subscriber, even within the same change. Protocol 1 shares its
queue and routes direct notifications from older copies into that queue through the subscriptions,
using each change object's identity to deliver it only once.

### End anchors can start in the frame that retires their target

A retirement can publish an end that had no predicted time, as with a fade waiting for rest.
Playback and projection place dependent anchors again after the ended voice enters history or the
departed index, then visit placements that became due before finishing the frame.

### Finite speed before span condensation

When uncondensed children cannot fit at any finite rate, retiming still leaves room for
condensation if full overlap can fit at a finite rate. This prevents a feasible span from
spilling. A custom fit that does not condense may receive a higher rate than it needs.

### Seek certainty with external inputs

A handle seek reports held when the output depends on host fields or an input weight the
rebuild cannot recover. A stateless patch can still read a newer external value.

### Stagger bounds and span placement

A span fits with the stagger bounds known at that tape position. A rehearsal sees the same
bounds as its live cue. When a subject reveals a longer stagger, the next placement refits
the span so a queued child can follow the predecessor’s new end. Children that have already
started keep their place. With no other child still to start, there or in a span above, the
span is left as it plays: a fit could only skip or hurry what shows, because something read it.
The frame that reads a longer stagger is placed before the read, so the refit comes in the frame
after it, in a replay as in play.

### Authored exits inside spans

A span budgets a child through its authored end, including a fade where one was scheduled.
The cap belongs to the span’s clock and applies at the start the layout selects. A queue
successor follows the end of an authored fade even if the span refits while it is underway.

### In-memory Rapier snapshots keep body user data by reference

Seeking from a world copy restores each body’s `userData` as it stood when captured, including an
explicit assignment to `undefined`. Copies loaded from a history store use the body description’s
value, so stored snapshots remain plain data.

### Recorded replacement velocities

A replacement's borrowed velocity is a host answer the tape keeps. Both live replay and read ahead
reuse the original cue's loan, including when there was no velocity to borrow. A cue made inside a
replayed `Mix.call` is a new cue and reads the donor then.

A replacement within an arc can borrow from an earlier part of the same cue. It reads that part's
starting velocity with any loan already calculated for it, as if the parts had been cued in order.

### Binding closure on replay

A binding remains closed to new host cues after a drop. When a taped call replays before the drop,
its bound cue can play again. The drop's recorded position also determines whether a repeated
drop must remove a subject restored by a seek.

### Target answers before first sight

A target's first answer is kept through a seek to before that subject was met. This applies to
acceptances and refusals. A stateful patch starts fresh at such a cut, with its saved reach and
delay. A departure only takes effect at its own cut, and dropping a subject lets it be asked again.

- **A turning clock forecasts both pass edges.** The coast is the first edge met through the owner
  chain. Out and end use the first edge that starts a fade, so a held edge can mark coast without
  ending playback.
