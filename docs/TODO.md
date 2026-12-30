# blits TODO

What is still open in blits and its companions, for whoever picks the work up. Shipped work is in
`CHANGELOG.md`; the design and the calls behind it are in `docs/schema.html` ("Chosen while
building", "Decided against", "Open") and `docs/decisions.md`. How to measure, and what was tried
and backed out, is in `bench/README.md`; raw runs are in `bench/runs/`, named by date.

When work merges, retire its entry here in the same change.

Owner tags:
- **[agent]** — an agent can take it alone
- **[maintainer]** — needs a call from the owner first
- **[waiting]** — nothing to do until something outside happens
- **[scour]** — a scour optimization: a structural change that the skulkr defect data says would end a
  recurring cluster of defects, with the count to re-read once the areas have delved the changed code

---

## Engine

- **[agent] Fold `norm` on the CPU as a scaled sum of signed powers** (scour `core.color.blend-modes` D39). `norm`'s
  merge takes the root after each pair and raises it again for the next, so a rounding error left by a cancellation
  comes back as its p-th root, about 1e-8 at power 2 and larger as the power rises. Root the sum once, after the last
  contribution, as the GPU does. This needs a fold accumulator and a finishing step a number channel does not have, in
  fold, stack, roles and vec members. Closes when equal voices that cancel give 0 at every power in any cue order, and
  CPU and GPU agree.
- **[agent] Give a folded blend layer a form no signed coverage can take** (scour `core.color.color` D39). A `color()`
  average may hold negative coverage, and one landing on -1 to -5, or in [-3.5, -3), is read by `tagged()` as a blend
  layer. Keep coverage and mode on separate axes: moving the tags further out only makes the collision unlikely. That
  breaks whoever stores four-number blend poses, which the changelog names. It touches `blend-modes.ts`, `color.ts`,
  `stacked-modes.ts`, the lanes' axis counts, and the WGSL copies in `channels.ts` and `over.ts`, and the new width must
  avoid ink's 5 numbers and an ordered stack's 4k+2. Closes when such a sum shows the backdrop through `toHex`,
  `layHex`, `css` and the GPU, while every folded layer renders as it does now.
- **[agent] A seek to a mix drop keeps what siblings did after it in that frame** (scour `core.history.seek.places` D38).
  The tape goes back to before the drop, but placements, subject drops, cues, controls, rates and grids are cut by
  frame number, so a later one in that frame stays in force and is played again. Give the cut the drop's place on the
  tape, as announcements have. Closes when, for each of those made on a sibling or the transport after a mix drop in
  one frame, a seek to that frame reads the state from before the drop, and playing on makes each once.
- **[agent] Page the older versions of a live motion stretch to the history store** (scour `core.motion.laws.changes`
  D43). With a store, each backdated correction adds a `prior` version to the current stretch that stays in memory
  until the stretch is superseded, because `versionsFrom` answers -Infinity. Page versions replaced before
  `history.ms`, keyed by the frame of the change that replaced them, and relink them in `restretch`
  (`voice/gone/lives.ts`) when they are loaded, for the current stretch and for released lives. Closes when a test with
  a `store` corrects one live stretch many times, the versions in memory stay bounded by `history.ms`, and a prepared
  seek and a projection to a frame before each correction read what live play showed.
- **[agent] Keep the pull trail per subject, as probes are kept** (2026-12-21, scour `core.lanes.pull.trail` D36 D37
  D38 D40 D42, one cause). Pull keeps its history per batch and by position, holding subjects strongly: an order is
  stamped on the whole batch as it ends, so an outer pull outranks a read nested in it (`pull.ts` `++mix.sampleOrder`,
  `trail.ts` move-to-last); a frame grows a `Pulled` per distinct list while `at` stands still, for good at rate 0;
  `forget` adds the subject to every pull's strong `forgotten` set; and `mix.pulled`, `pulledHeads` and the trail lists
  keep dropped subjects reachable, `drop.ts` only marking them. Keep a row per subject in one buffer, numbered on the
  chain head and weak through it with a `FinalizationRegistry`; each row write takes its own order when read, a later
  read at the same mix time overwrites, and `forget` releases the row. Release pull's position caches on drop, or hold
  them weakly. `33feb671c` chose marking over scanning for churn speed (0.333 to 0.267 ms a frame), so A/B `churn^` on
  the fleet, and check the bulk column copy `trail.ts` defends. Closes when a `--expose-gc` test finds a subject a
  `pull` read collected once the host lets go of it, `Pulled` (`trail.ts`) holds no list of subjects, and `churn^` reads
  within 5% on `bench/ab.sh`.
- **[agent] A voice's `met` and `metRead` hold object subjects strongly** (2026-12-21, scour `core.voice.records.held`
  D13): a subject met inside a stagger and never read or dropped stays reachable until the voice ends
  (`voice/records/held.ts` `waits`), though `voice.subjects` keys them weakly. Holding them weakly needs an iterable
  weak set, and a meaning for `landed` and `landsIn` (`rests.ts`), which iterate it: a collected subject counts as not
  waiting. Covers `rests.ts`, `seek.ts` and `unpage-voice.ts`, and the cost of a `WeakRef` per meeting. Closes when a
  `--expose-gc` test beside those in `test/held-keys.test.ts` finds an object subject met inside a stagger, and never
  read, collected while its voice still plays.
- **[agent] History drops frames from the middle of a held run without paging them** (2026-12-21, scour
  `core.history.unpage-voice` D37): `Frames.push` (`history/frames.ts`) splices out frames of a run held at one mix time
  once they are `heldMs` of host time old, while `pageTransport` (`paging.ts`) pages only the front of the list. Page
  what the splice drops, or keep the held run's ends, so `reachable()` and the frames prepared for a seek agree with what
  is kept. Closes when a test with a `store` holds the clock at rate 0 for longer than `heldMs`, and every frame number
  read there can be prepared and sought to once the run has been paged.
- **[agent] An owner's `weightOf` reads its last probed frame, not this one** (2026-12-21, scour
  `apps.playground.blits.stamps` D58, recurs D50; `apps.playground.blits.load` D166, D178): the playground guesses whether an owner was read this frame from its
  children's weights (`course.ts` weighing), and each patch to that guess misses the next case. Have the engine say
  whether it read the owner this frame, through `weightOf` or beside it (`src/types/voice.ts`), then delete the guess.
  Closes when `weighing` (`course.ts`) asks the engine in place of its `opening` set and its look at the children's
  `weightOf`, and `apps/playground/test` passes.
- **[agent] A follower restored between copies takes too long a step after a seek back** (2026-12-18, measured):
  history copies what `slew`, `lag`, and `gate` keep every `every` ms (200 by default), and a seek back puts the last
  copy back with the time it was made at. If the host changes the input in the first frame after the seek, with no
  probe where it landed, the whole time since the copy is spent on the new input: a `lag` of 150 ms reads 0.63 where
  play read 0.11, and a `slew` is already there. `every: 0` is exact, and so is a probe at the landing. Stepping the
  time before the seek toward the copy's own input is no fix: it breaks a seek into the middle of a change made since
  the copy, which is right today. It needs each change of the input kept beside the record, as `bandLog` keeps a
  band's, with its memory and paging settled. Closes when the `it.fails` tests in `test/follower-seek.test.ts`, which
  show it, pass.
- **[agent] Find what else slowed `churn^`, `mixed` and `glowb^` since `6fd784e9a`** (2026-12-08,
  narrowed 2026-12-11): main reads 1.05-1.35x slower than `6fd784e9a`
  (`bench/runs/2026-12-11-scour-cost.txt`), but that range is 4,811 commits, not the scour's
  checks alone. Profiles of both (`churn^`, `tweens^`, `fns-`) put the growth in `Trail.forget`
  (fixed: `churn^` 0.80x), `drop`'s own time, and `keepProbed`'s extra write, which is a behavior
  fix. The earlier candidates (`VoiceSetting` getters, `apply`'s array checks, a follower's `dt`
  branches, `contribution`'s slope checks) are factory-time `refuse` calls or NaN/infinite-`dt`
  behavior, not checks to remove. Next: profile `drop` by line under `churn^`, and bisect `mixed`
  and `glowb^` over the range with `bench/ab.sh`. Closes when
  `bench/ab.sh 6fd784e9a . 9 churn^ mixed glowb^` reads each row within 5%, or a `bench/README.md`
  bullet names the commit behind each one left and why it stays.
- **[agent] A change made asleep replays from the time sought, not from its wake** (2026-12-16, older
  than 1.11.0): seek back to between the change and the wake, or to the sleep's own frame and then
  forward past the wake, and the voice counts the change from wherever the mix next moves. With a
  wake at 3000 and a seek to 3200 it shows 20 where live play showed 40. Scrubbing back and forward
  hits it. Keeping the wake's time with the controls (`dozedAt`, `releaseOnWake` in
  `history/history.ts`) should close it. Closes when a test in
  `test/engine/time/transport/doze.test.ts` seeks to between the change and the wake, and to the
  sleep's own frame, and reads after each what live play showed.
- **[agent] A subject probed between a seek made asleep and the wake is stepped over the sleep** (2026-12-18,
  measured; `7da35e5f4` does it too): its record is made at the sleep's frame, and the wake moves where it counts
  from but not `held.stepped`. In `test/rebuilt-at.test.ts`, a probe after the seek turns 0 at the wake into 800. Closes
  when the test there of an owner given a seek in a sleep passes with that probe added.
- **[agent] A `freeze: 'before'` voice cued while the mix sleeps skips its fade in** (2026-12-16).
  Closes when a test in `test/engine/time/transport/doze.test.ts` cues one with a `fade.in` while
  `inert` and reads it climb from the wake.
- **[agent] 6 scenes replay differently after a seek back, and 6 read differently under `project`**
  (2026-12-18, measured; 1.11.0 fails every one too), of 4,000 in
  `test/hardening/back.test.ts`, which lists them exactly. Closes when both lists of `KNOWN` there
  are empty and the test passes, a fix taking its seed off. In
  `.playwright-mcp/batch-2026-12-16/repros-4/`, `node shrink2.mjs <seeds>` gives the smallest scene
  that fails.
  - `back` and `project` 166 and 248: a child waiting in a span whose owner is stopped, then sought
    past the child's start. Not traced.
  - `back` 93, 985, 1790, and 3148, and `project` 3165 and 3597: not traced. Most turn or stop an owner and then seek.
- **[agent] A child's start mark moves when its owner's rate changes** (2026-12-17, measured): a child that
  started at 50 reports `start` at 125 once its owner goes to rate 2 at 200, as if the owner had
  always run at 2. `startOf` (`src/engine/time/place.ts`) asks `mixTime`, which knows only the
  owner's clock now; a `rate` on the child itself keeps 50. `startedAt` has the right time. Closes
  when the `it.fails` in `test/time-map.test.ts` that shows it passes.
- **[agent] `project` steps a child short once its owner runs back past its seek** (2026-12-18, measured, and older
  than the hold ruling): a stateful child sought near its end at 240 plays 400 from 340 on, and `project(360)` reads 300.
  Sought at 260, it plays 364 at 340 and reads 304. Closes when the `it.fails` in
  `test/engine/history/tape/project.test.ts` that shows it passes.
- **[agent] `originOf` answers unlike the log for about 1 chain in 260** (2026-12-21, measured), where
  `test/hardening/crossings.test.ts` counts them by what happened in the chain; `BLITS_CHAIN_SEEDS=2001-12000` sweeps
  past the 2,000 the suite runs. Some are not wrong: a child taken back before its start waits for it again, which the
  walk's log reads as play. The rest are not traced. Closes when the two `originOf` rows of `KNOWN` there count nothing
  but a child waiting again, each with its cause beside it.
- **[agent] `crossing` and `endReached` count a time a step passes over but never lands past** (2026-12-21, measured):
  seed 7102 of `BLITS_CHAIN_SEEDS=2001-12000`. Its owner's stepped remap goes from 475 to 550 at once, where one clock would
  read the time in between and another, sought at 550, takes over short of it. The sweep counts that seed without
  failing on it, so this closes when a test in `test/time-map.test.ts` built from its chain passes for both.
- **[agent] A rate written on a clock older than the voice's last rebuild keeps that clock's stamp**
  (2026-12-17, read, not reproduced): `unfit` can put a child back on a clock from before a seek
  rebuilt its records (`clockRebuilds` in `src/engine/voice/voice.ts`). A host `rate` write then
  makes a new clock carrying the old stamp, so `endReached` takes no kept end, reading `endOrigin` alone
  until the next rebuild. No fuzz seed reaches it. Closes when a test puts a child back that way,
  writes its `rate`, and reads the kept end from `endReached`, or a comment at `clockRebuilds` says
  why no call can.
- **[agent] A seek of an owner's owner can lose a span's children** (2026-12-16): the same scene under
  a plain owner keeps them. With one such seek added, 116 of 412 random scenes differed
  (`visitOne` in `src/engine/mix/move.ts`). A span opened past its children's end is already fixed.
  Closes when a sweep in `test/hardening` seeks an owner's owner over random spans and finds every
  scene as it is under a plain owner.
- **[agent] A voice faded before it starts vanishes once its owner runs back past that start**
  (2026-12-16), where its owner started it mid-fade. A voice faded after its start fades out whole.
  Closes when a test in `test/owner-fade-past-start.test.ts` turns the owner back over the start and
  reads both fade out alike.
- **[agent] A seek back leaves a voice's `latest` where subjects met after the frame sought raised it**
  (2026-12-17): `restoreVoice` in `src/engine/history/seek/seek.ts` puts back records, `met` and
  fades, but not the longest stagger, so `still` waits for those subjects and the mix reads not
  inert where straight play was. The same `latest` sets a voice's end and the marks an anchor reads,
  so putting it back needs them checked too. Closes when the `it.fails` in
  `test/values/motion/motion-edges.test.ts` that shows it passes, with a test beside it of the end
  and marks after such a seek.
- **[agent] A seek back to before a voice first called `setting.keep` still treats it as keeping
  state** (2026-12-15, found by the field census, `src/engine/history/census.ts`): `Voice.keeping`
  decides where its records count from (`sinceOf`), and neither a seek back nor a read back puts it
  back, so a fade in counts from the voice's last rebuilding seek instead of its start. Clearing it
  by the frame that set it was tried and dropped: a seek back and forward that reads nothing never
  sets it again, so a `slew` weight under a fade in then departed from straight play. It has to come
  back on as play passes the time it first went on. Closes when the `it.fails` test in
  `test/engine/history/seek/seek.test.ts` passes, with the one beside it.
- **[agent] A subject first probed late reads 0 on a voice that freezes before and runs back**
  (2026-12-16, older than 1.11.0), or whose owner does: an owner at rate -1 with a child that freezes
  both ways, sought to 60 at 170, shows 28.6 ms of steps played straight and 0 first probed late.
  Closes when a test plays both scenes straight and first probed late, and reads the same from each.
- **[agent] A spring on a vec with a quat member costs 3.2× a plain vec** (2026-12-02; re-measured
  2026-12-03). At 10,000 subjects on teitou, `vec([sum(), sum(), quat(), sum(), angle(), sum()])`
  takes 2.29 ms a frame under a spring each against 0.72 for nine sums; keys are within 3× since
  the vec folds on a lane in place (0.52 against 0.19, `bench/runs/2026-12-03-vec-foldat/`). The
  spring solves it in `memberspace.ts` member by member, each plain stretch through its own
  `closed`, so the shared time terms (`prepare`) are worked out once a stretch, and each part is
  copied through scratch. `bench/axis-vec.mjs --modes plain,quat --scenes springs` measures it.
  Closes when the quat mode is within 3× all sums under springs too.

- **[agent] The re-evaluating seek, `history: { seek: 'replay' }`** (unbuilt; Mike approved the
  shape 2026-12-11: "ok continue with those ideas"; decided 2026-12-08 as an opt-in
  `HistoryOptions` mode). The calls, all made: `seek: 'replay'` beside the default `'restore'`; the
  cut is the oldest kept call, with the voices cued then copied whole, so memory holds one copy and
  the calls since; a seek re-reads from the cut by playing those calls forward; refused on a
  transport and with a `store` at first; `horizon` reads the oldest kept call; `cue` refuses a
  patch with `step` or a motion; a seek before the oldest kept call throws; documented on
  `Mix.seek`. Why it is unbuilt (read 2026-12-11): nothing in the engine turns a copy back into the
  live mix. A read ahead (`history/tape/project.ts`, `copyAhead` in `tape/copy.ts`) copies voices
  into a read-only mix whose records read through the live one (`Along` stores), and a seek back
  (`history/seek/seek.ts`, `restoreVoice`, `park`) rebuilds the live voice objects in place from the
  per-frame records this mode is meant to skip. The work is that missing piece, in its own
  `history/replay/` modules: `cut.ts` takes the cut (each cued voice copied with records of its own,
  plus what a seek back now rebuilds from history: chains, lanes, the due queue, the marks index,
  owners' `Holding`, places, bookers) and moves it forward as `ms` lets calls go, by playing the
  copy to the new cut on a transport of its own; `seek.ts` puts the cut's state into the live
  voices by id (the host's handles hold those objects), parks the rest as a seek back does,
  `tape.goto`s the cut and plays the calls up to `t` with `replay`; `refuse.ts` holds the cue,
  transport, and store refusals. Size it as its own session. Closes when `seek: 'replay'` is a
  `HistoryOptions` choice, `test/lifecycle.test.ts` has its row, and `test/hardening/back.test.ts`
  passes under it.
- **[agent] Move the five timeline libraries onto `@msb235/blits/show`** (2026-11-25), in this order:
  x-xstitch and x-pcb, then beamos, then blinken, then klieg, which first moves its slot crossfade onto
  `mix.arc`. `docs/show.md` has each one's schema as a show and what doesn't fit. The subpath shipped in
  1.5.3. x-xstitch moved 2026-12-03 (`6a43955` there); x-pcb, beamos and blinken 2026-12-09
  (`198b897`, `91c6440` and `45e5152` there; beamos and blinken keep their own authoring shapes and
  compile them to shows). klieg is left. Closes
  when each plays its timeline through `play`.
- **[maintainer] Public renames the 2026-11-09 audit asked about** (decided 2026-12-08: new names
  ship with deprecated aliases in one minor; names still to choose): `timestamp` on mix-clock
  fields (`Setting`, `Sent`, `Projection`); `Mix.played` (a number) beside `Handle.played` (a
  Promise); glide's `ms` (a time constant) beside tween's (a duration); `lag`'s `floor` beside the
  motions' `settle`; `SpanSpec.share` beside the `share` signal; `blendMode()` returning CSS names; `Ticker.now()` a method where every
  other `now` is a property; `Ticker.hold()` returning a function where `Watched.hold()` returns a
  `Hold`; the teardown verbs (tone's `cancel`, the panel's `dispose`, quarks' driver with none);
  rapier's `Body.drop`/`Body.drive` against quarks' and tone's; the panel's `Source` and `wire`
  colliding with quarks'. Closes when `docs/decisions.md` records a name, or a no, for each of
  these, and the new names ship with their deprecated aliases.
- **[waiting] Drop the root `overrides` on `@msb235/blits`** (2026-12-17): `@weasel-js/animator` 2.1.0 peers on blits
  `^1.11.0` (still so on 2.1.0, 2026-12-22), so npm refuses weasel beside 3.0. The override is dev-only; the published
  panel bundles weasel. Closes when a weasel whose peers take `^3.0.0` is installed here, and the override and its lines in
  `scripts/release.mjs` are gone. weasel's side is its own TODO entry on the animator's `face`.
- **[agent] Let the host make a mix forget a primitive subject key** (`core.history.paging` D34): with a `store`, a
  subject that is a symbol, bigint, or boolean stays in `Keys.primitives` (`src/engine/history/page-records.ts`) for the
  mix's life. Additive, so any 3.x can take it. Closes when a test pages a symbol subject, has the host let it go, and
  finds it out of `Keys.primitives`.
- **[agent] A horizon for a paged mix** (`core.history.seek.places` D21; scour `core.voice.gone.lives` D58): with a
  `store`, placements, drops, and the departures of finished voices are kept for good (`departureReach` in
  `voice/gone/departed.ts` answers -Infinity). An option naming how far back a seek may reach would let them go.
  Expiring departures at the in-memory window instead would lose `next` anchors the engine answers today. Additive, so
  any 3.x can take it. Closes when `HistoryOptions` has it, and a test with a `store` finds the placements, drops, and
  departures before it gone, a `next` anchor within it still answered, and a seek past it refused.

- **[agent] Finish the one-notice design** (2026-12-16,
  `docs/superpowers/specs/2026-12-15-one-notice-one-stamp-design.md`): `retimed`, `Stamp` and
  host-callbacks-first are unbuilt. `retimed` must also count `seeks` where a clock jumps. Closes
  when `src/engine/voice/retimed.ts` and `src/engine/stamp.ts` exist, a test holds `clockMoved` to
  that first file, and the spec's four steps are each built or marked dropped there.
- **[agent] Finish the structural rewind** (2026-12-16,
  `docs/superpowers/specs/2026-12-15-structural-rewind-design.md`, "Building it"): steps 3 to 6 are
  unbuilt. Closes when the spec marks each of the four built or dropped, with the suite,
  `test:general`, `test:hardening`, and `bench/same.sh` clean after each.
- **[agent] What the callback fuzz found and nothing has fixed** (2026-12-16): the `it.fails` tests in
  `test/callbacks.test.ts` and `test/clock-notices.test.ts`, and the seeds under `OPEN` in
  `test/hardening/callbacks.test.ts`. Each says what is wrong; closes when all of them pass.
- **[agent] Split `src/testing.ts`** (agreed with Mike 2026-12-09): move it to `src/testing/index.ts`
  and split it and `src/testing/deep.ts` into `setting.ts`, `check.ts` (`checkPatch` by stage),
  `state.ts` (`checkClone`, `checkPack`), `brands.ts`, `snapshot.ts`, `equal.ts` and `shared.ts`.
  Update `package.json`'s exports, the `vitest.config.ts` alias and `site/tsconfig.json`. First check
  that no fix run is queued for `core.testing` or `core.deep`: skulkr names areas by path, so moving
  the files orphans their ledgers. Closes when `src/testing.ts` is gone, `src/testing/` holds those
  seven files and `index.ts`, and `npm run check` and the site's typecheck pass.
- **[maintainer] A seek forward in one jump gives a follower one step, toward the input as it stands at the landing**
  (2026-12-18, cause found; it was filed as a `lag` of a `level` replaying to another value): a `level` set at frame
  46 and read each frame to 66 stands at 0.904, and a seek back to 40 and one seek to 66 at 0.945, as if it had been
  set at 40. Seeks or syncs a frame at a time are exact. The tape keeps the host's calls, not what its signals read,
  so nothing says when the input changed. To fix it, a forward seek would play recorded input again (the rapier entry
  under Companions waits on the same), and the call to make is whether recorded input beats what the host's signal
  reads now. Closes when `docs/decisions.md` records that call, and, if recorded input wins, a test in
  `test/follower-seek.test.ts` reads 0.904 at 66 after one seek from 40.

- **[agent] A remapped retarget jumps on its first read** (2026-12-24, scour `core.fold.contribution` D50). `segment`
  (`src/values/motion/key-segment.ts`) puts a `from: 'current'` voice's base at source phase 0, but a `remap` whose window or
  curve starts elsewhere is first read partway along that segment. Put the base at the source phase the remap begins at,
  counted from the voice's own start and not from a late first read, and drop the stops behind it in the way it travels, so a
  window played backward leaves from there too. The bend that matches the subject's speed moves with it (`slopeFor` and
  `leaveFrom` in `contribution.ts`), as do the GPU's packed keys and the docs for `from` and `Remap.window`. Decide what later
  passes of a loop and a curve that turns back past its start read, and record it in `docs/decisions.md`. Closes when tests
  retarget through a late window, a backward one, and a curve not starting at 0, and the first frame reads what the
  subject showed, played, sought back, and on the GPU.
- **[agent] Record the inputs under a weight, not the weight they make** (2026-12-27, scour
  `apps.playground.blits.expr` D53). With `history.inputs`, `base` (`src/engine/fold/weigh.ts`) records the whole
  output of a signal marked `input`, so a weight reading a level and an `around` ball replays the old ball, though the
  ball is to be read where it is now. Record what each input signal under the weight read, and compute the weight
  again on a read back. Closes when a seek back and a `project` of `level * around` read the recorded level and the
  ball where it is now, with lanes on and off, bounded or not, under an owner, and from a paged store.
- **[agent] An idle subject's chain holds retired voices** (2026-12-27, scour `core.voice.records.chain` D23). A
  subject kept but not read again holds each voice its chain last linked (`changed` and `relink` in
  `voice/records/chain.ts`), after `gone/release.ts` let the voice go. No pose is wrong. Two ways, neither chosen:
  sweep chains older than the oldest step `Steps` holds, which cannot reach object subjects under `lanes: false`; or
  have records hold the voice's `ref`, which covers every mode but adds a load per record in the fold. Closes when a
  `--expose-gc` test in `test/released.test.ts` reads a subject once, never reads or drops it again, and finds the
  voices that retired since collected, with lanes on and off, and `swap` and `churn^` read within 5% on `bench/ab.sh`.
- **[agent] Require a rest on every channel of a required pose field** (Mike, 2026-12-27, scour `core.types.patch`
  D93). `Kit` (`src/types/channel.ts`) asks for a rest only where a channel has the brand `last()` gives, so `mean()`
  or a custom channel with none is accepted for a required field, and the pose lacks a value its type promises. Add a
  type for a channel known to have a rest, return it from every stock maker that has one, carry it through `vec` only
  where every member has it, and have `Kit` ask for it on required fields. Breaking for a host that annotates its own
  channel `Channel<V>`; name the wrong pose in the changelog. A yes to "Should a pose stop promising rest in every
  channel?" would change what `Kit` asks, so check that first. Closes when `kit<{ x: number }>` refuses `mean()` and a
  custom channel with no rest, and the companions typecheck.

## Speed

Measure every change on the fleet before the next starts; `bench/README.md` has the method.

- **[agent] A plain cue costs about 1.6× what it did in 3.1.1** (2026-12-29, msb-uai,
  `bench/runs/2026-12-29-placement-shortcut.txt`): 100 cues at numbers, no owner and no anchor, take 0.82 ms against
  0.52, about 3 µs more each. They never reach the placement check, so something else on the way through `cue` does it.
  Never profiled or bisected. A child cued under an owner still to be placed (`waiting`) costs 10 µs against 2, which
  is the check itself: 3.1.1 skipped it there and so missed real cycles. Closes when `bench/placement.mjs`'s `free` is
  within 5% of 3.1.1, or a README bullet says why not. Measure it before a release.
- **[agent] The `spans` row costs 13.5 ms a frame at 1,000 subjects** (studio, 2026-12-22, `FRAMES` 100, 300 and
  1500 all 13.5–14.2, so nothing piles up): about 1,100 one-subject clips under 110 staggered spans of one owner, near
  60× `named`'s cost a voice. Never profiled. Closes when a `cpuprof.sh spans` run names what leads and it is cut, or
  a README bullet says why a span's clip costs that.
- **[agent] What is still slower than v1.11.0** (2026-12-16, `bench/README.md`, "Regressions since v1.11.0"):
  `signal` 10,000×3 at about 1.07, its rounds overlapping; `spring` 10,000×1 at 1.06 to 1.07 in two solo runs, never
  bisected; and `fns`'s second frame after cueing, 2.0 to 2.4 ms against 2.8 to 3.1, never bisected. Closes
  when each is within 5% or has a README bullet saying why not.
- **[agent] Fold `mean` channels on lanes** (2026-12-11): a voice writing a `mean` goes off lanes
  for `'kind'`, since lanes vouch only stock numeric ops. A lane needs a running weight per subject
  and slot beside its value, and `pull`'s copy-out the NaN for an unwritten one that `last` uses.
  Closes when a voice writing a `mean` is no longer off lanes for `'kind'` (`qualify.ts`), and a
  crossfade of `vec(2, mean())` goals at 10,000 subjects is measured against `vec(2, sum())`, or
  "Tried and backed out" says why not.

- **[agent] Measure what `metSeq`, `bandLog` and `mix.sends` cost** (2026-11-24): the review
  pass added a field and a band-change log to every record, and a per-record send log under
  history, without timing or weighing them. Closes when `bench/README.md` has the record-heavy rows,
  in ms and kB a frame, against `62ce1c10`.

- **[agent] A host probing into its own object under `retargets: true`** keeps two poses a
  subject in `Probes` (`src/engine/lanes/pull/trail.ts`), costing a 10,000-subject probe frame 8–22%, about 14 ns a
  probe: `keys` 1.033 against 1.172 ms, `tweens` 0.608 against 0.745 (measured: teitou, 7 rounds,
  `RETARGETS=1`, `bench/runs/2026-11-21-probes-retargets-after.txt`; 18–57% before the per-kit
  noter). What is left is finding the row and turning its halves over; no hot spot (inferred).
  Closes when `RETARGETS=1` reads `keys` and `tweens` within 5% of a run without it, or a
  `bench/README.md` bullet says the rest is what two poses a subject cost.
- **[agent] Steady `tweens^`/`weasel^` frame** (10k one-voice-per-subject tweens by `pull`, and
  one tween voice over 10k subjects): 0.225 and 0.236 ms on msb-uai in flight, 0.175 for `tweens^`
  landed, against 0.03–0.05 for a hand loop (measured, 2026-11-21, `FRAMES=5000`,
  `runs/2026-11-21-steady-tweens-retime.txt`), from 0.271, 0.297 and 0.203 by folding a bare tween's
  sum inline and weighing a lane flat once every fade in is over. What is left, from profiles before
  that change (`runs/2026-11-21-steady-tweens-prof{,-inflight}/`, measured): `bareRows` 45% of
  `tweens^` in flight, of it about a fifth the fold line; `pullRun` 17–21%, spread over its
  per-subject checks and stamps, which `bench/README.md` lists as tried; `Trail.record` 6%, copying
  the list and every column for a retarget that may never come; `runMotion` 49% of `weasel^`, no line
  over 8%. The other `foldNumber` call sites were taken up the same day (`foldAxes`, and
  `foldNumber` written out): `keys^` 18% faster (U 0), `springs^` 7% (U 2), `frozen^` 18% (U 5, at
  the edge of p < 0.05 for 6 rounds); `keyses^`, `role`, `keys-` 3–11% but within spread, and
  `tweens^`, `weasel^`, `fn^` unmoved (teitou, 6 rounds, `runs/2026-11-21-fold-sites.txt`). Closes
  when a profile on main leaves no function here to cut and a `bench/README.md` bullet gives the two
  rows' floor, or both read under 0.1 ms.
- **[agent] A voice over every subject cued among a crowd** (`swap`, 1.97 ms on msb-uai,
  2026-11-21). Measured, a profile's share of the probe loop (`runs/2026-11-21-swap-lines.txt`):
  the fill's `one`/`call` 28%, the bench's own patch among it 8%; the chain lookup and relink 25%,
  of which the `chains` WeakMap 6% and `sight` 4%; placing every subject on the new voice's lane 5%;
  `meet` 6%; the fold 10%, its copy out 3%. A host's `{}` out costs 5% over `mix.pose()` (studio,
  `runs/2026-11-21-swap-baseline.txt`), a host's cost. No one part leads, and each left is 1–3%
  a line, under the row's run-to-run spread (inferred from the profile, not timed apart). Closes
  when `swap` reads under 1.5 ms on msb-uai, or a `bench/README.md` bullet gives this profile as why
  it stays.
- **[agent] A role costs about 20% over its voices played apart, a blend about 33%** (teitou,
  2026-10-26). Both bench rows already run inline (`runRole`). A profile of `fn:10000:3`, `role`,
  `signal` and `blend` (msb-uai, 2026-11-21, 3 runs each, `bench/runs/2026-11-21-role-prof.txt`)
  puts the role's extra time in gathering and folding (`runRole`, `gatherScalar`, `meetRole`,
  `foldAt`, together about 19% of its samples) and in more samples landing in the patch itself
  (22% against 18%; why is not found). A blend costs what `signal` does: its extra over three
  plain voices is the signal (`by`, `signalled`, `base`), which the host writes. Running inline past
  a member yet to start was backed out (bench/README.md), and clearing `taken` once and dropping
  `meetRole` from the inline route had been (2026-10-26). Closes when `role` and `blend` each read
  within 10% of their voices played apart, or a `bench/README.md` bullet says what the rest buys.
- **[agent] Starting 10k one-subject tweens** takes a 28–31 ms first frame (31–37 on teitou, 2026-12-16), where fn
  voices took 12–12.5 before their own regression above (msb-uai, 2026-11-21, three processes of `node bench/start.mjs 10000 9 tweens fns`,
  `bench/runs/2026-11-21-row-alloc-start.txt`), and no one cost leads. The first frame allocates
  34 MB against 17. What tweens spend that fns don't, in a round's profile (teitou, 2026-11-21,
  `runs/2026-11-21-row-alloc-start-tree.txt`): rebuilding the crowd (`regroup` 3.1 ms, of it
  `join` 2.4) and `requalify`'s own share of it, the general path's first sample of each subject
  (`moved` 2.7 against 1.3 for fns' `contribution`, of it `Motions.fresh` 0.9), and collection
  5.0 against 3.2. Allocation that dies young is not the lever, measured three ways: cutting
  `join`'s and `regroup`'s, a 64 MB young generation (`runs/2026-11-12-tween-start-semispace.txt`),
  and writing the first stretch straight into its run with no stretch object (31.8 against 31.7 ms,
  `runs/2026-11-21-row-alloc-fresh-direct-ab.txt`; its bytes only moved to `moved`). Left: the
  rebuild's work itself, and what survives per row (crowd arrays, `Seat`, the `seats` entry),
  which a scavenge copies; the second is inferred, not measured. `Voice`'s boxed doubles are made
  at cue, outside this frame. Closes when `node bench/start.mjs 10000 9 tweens fns` reads the
  tweens' first frame within 1.5× the fns', or a `bench/README.md` bullet says what survives per row
  and why.
- **[agent] Cueing a staggered voice naming 1M subjects takes 35 ms on the stock mixer, 41 on
  the gpu engine** (teitou, Chromium, 60 cues a row, `bench/runs/2026-11-21-named-places.txt`,
  2026-11-21), and about 80 in node (`bench/cue-wide.mjs`). Nearly all of it is `Named` building
  its map of places, with collection after: the "rest of `cue`, inlined" a third earlier read off
  a profile was one sample carrying the profiler's start-up (`bench/README.md`, Traps; measured).
  The map is what finds two subjects named twice, so a cue cannot skip it for a list it has not
  seen. A later voice of the mix naming an equal list shares it since 2026-11-21: three such cues
  on one mix, as gpu-reach's `MIX=owned` makes, take 5.7 ms for each after the first, from 126
  (orochi, shared, `bench/runs/2026-11-21-cue-wide-share-ab.txt`, measured). A Set builds no
  faster and the stagger calls are 1.4 ms (`runs/2026-11-21-cue-wide-places.txt`). Left: the
  first such cue, and a list named for the first time in a mix. The gpu row is not re-timed;
  nothing it runs changed. The frame after such a cue costs 30 times the cue (next entry). Closes
  when `bench/cue-wide.mjs` reads a first cue under half its 80 ms, or a `bench/README.md` bullet
  says that finding a subject named twice costs that.
- **[agent] The first frame after one voice of 1M subjects takes 1.15 s, after three 1.9–2.3 s**
  (teitou, quiet, node, `CUES=1|3 FIRST=1 bench/cue-wide.mjs`: a sync and a probe of every
  subject, `bench/runs/2026-11-22-cue-wide-numbers-ab.txt`, 2026-11-22). It is mostly per subject,
  not per voice, and linear from 100k up (`runs/2026-11-22-cue-wide-first-scale.txt`). The profile
  (`runs/2026-11-22-cue-wide-first-prof-tree/`) puts it in holding each subject weakly in many
  places at once: the lanes numbering it (`Numbers.take`, a `WeakRef` and a registry cell, 16%),
  a voice's `subjects` WeakMap (11%), `Filed`'s list entry, the chain store, plus the long group's
  `has` and collection (9%). A cell's unregister token cost 0.17 µs a subject and was dropped on
  2026-11-22 (1.35 s to 1.15 at one voice, measured). A `WeakRef` alone costs 0.12 µs and a WeakMap
  entry 0.06 (`runs/2026-11-22-weakcost.txt`, measured). `Filed`'s `seen` entry left the first read
  on 2026-11-22: the count is read off the subject's list, 164 to 148 ms at 200k subjects (teitou,
  12 rounds, U 29 of 144, `runs/2026-11-22-filed-seen-ab.txt`). `bench/firstmaps.mjs` counts what a
  first read enters. Left: the `WeakRef` and cell, which find a subject by its number; a voice's
  `subjects` entry, one per voice, which finding records through the subject's chain could replace
  (not tried); the chain store and `Filed`'s list. Closes when finding records through the subject's
  chain has been tried, and `CUES=1 FIRST=1 bench/cue-wide.mjs` reads the frame with the entry gone
  or "Tried and backed out" has it.
- **[agent] A stop grows with N** (0.52 µs at 1,000 subjects, 1.46 at 10,000, 2.41 at 40,000;
  msb-uai, 2026-11-21, `bench/runs/2026-11-21-row-alloc-restart.txt`) though nothing walks more.
  Every part of it grows (`bench/stopparts.mjs`, `runs/2026-11-21-row-alloc-stopparts.txt`;
  `bench/stopprof.sh`, `runs/2026-11-21-row-alloc-stopprof.txt`), and so does the bench's own
  two-array swap-remove, so the growth is read as cold memory (inferred). Counted with
  `bench/stopmaps.mjs` (`runs/2026-11-21-stop-maps-count.txt`, measured): a stop touches three maps
  holding an entry per subject or voice, `chains`, `named`'s lists and the lanes' `seats`, and a
  steady frame none. `lastPoses`, `restStamps` and `strays` are empty in this shape, so folding them
  into `chains` would save it nothing. One or two more such maps cost a stop 0.3–0.45 µs at 40,000
  (teitou, 8 rounds, `runs/2026-11-21-stop-maps-extra.txt`; noisy, two read less than one). `seats` left the stop on 2026-11-21: a
  stop reads a crowd voice's seat off the voice, 2.765 against 3.040 µs at 40,000 (msb-uai,
  `--quiet` on a loaded node, 16 rounds, U 74.5 of 256, `runs/2026-11-21-stop-seat-ab3.txt`;
  2.825 against 3.035 on teitou, `-stop-seat-ab2.txt`); steady frames did not move
  (`-stop-seat-ab.txt`). Left: `named`'s list. Sharing one entry with the chain head was tried and backed out
  (2026-11-21): a stop at 40,000 read 7% less, but `churn` 19% and `tween-` 4% more, as every
  general-path probe reads the head through one more object (studio, `runs/2026-11-21-stop-kept-ab.txt`).
  Moving the list onto the head itself would avoid that load but has to follow the head through
  every relink (not tried). The fade's growth (0.36 to 1.03 µs) touches no map: it is
  the voice, its handle and its patch read cold (inferred). Closes when moving the list onto the
  head has been tried, and `bench/restart.mjs` reads a stop at 40,000 with it or "Tried and backed
  out" has it.
- **[agent] A voice leaving the general path still requalifies every voice where a voice still
  present writes one of its channels, and so does a role member leaving a lane.** A requalify
  costs 1.4 to 2.9 ms at 10,000 crowded voices (`bench/requalify.mjs` `direct`, teitou, a shared
  node's spread). One ending alone on its channels has skipped it since 2026-11-21: a frame one
  ends reads 0.52 ms, from 3.74 (`bench/runs/2026-11-21-requalify-reorder-ab.txt`, measured).
  Where its channel stays written, a channel it closed may open, so skipping needs the remaining
  writers shown off lanes for reasons of their own. Not built. Closes when `bench/requalify.mjs`
  reads the frame such a voice ends as it does one alone on its channels, about 0.5 ms, or "Tried
  and backed out" has it.
- **[agent] While a voice naming no subjects and bounded by nothing plays off lanes, every subject
  reads one at a time.** A stateful one over 10,000 crowded tweens reads 1.56 ms a frame steady
  against 0.17 with none (teitou, shared, `bench/runs/2026-11-21-offlane-unnamed-prof.txt`,
  measured). The profile puts 41% of the frame in reading the voice itself (`contribution`, which
  any path pays) and most of the rest in the per-subject walk around it: `readAll`, `foldWith`'s
  copy and chain walk, `prepare`, `writeValue`. A path that wrote the laned columns in runs and
  folded only the off-lane voice's channels per subject could save part of that walk, under half a
  millisecond here (inferred from the profile, not built). Its cue and end frames cost 1.2–2.2 ms
  each, which looks like every subject's chain relinking (inferred, not profiled). Since
  2026-11-21 such a voice bounded by `within` or an `around` ball sends only the subjects within
  it, and those it left holding a weight, to the general path, and `atRest` reads every other
  subject from the lanes (`Lanes.alone`). Closes when that path is built and `bench/requalify.mjs`'s
  `unnamed` row (`EVERY=1 MS=1e9`) is timed with it, or "Tried and backed out" says the saving is
  too small.
- **[agent] Churn under other reorderings.** `pull` renumbers a swapped-in subject into the freed
  number, and since 2026-11-21 leaves a list shifted up by `splice` as numbered (`reorder-splice`
  9.73 to 0.60 ms a frame at 10,000 subjects, measured). Left: that 0.60 against 0.18 in order is
  every subject after the gap missing the position `pull` remembered it at and read alone (inferred
  from `readAll`, not profiled since). A shuffled list reads 0.24 against 0.18 (measured); a free
  number cannot fix it, which needs numbers swapped between live subjects. Under history, roles or
  a bound `src/engine/subject/renumber.ts` still declines; extending it there needs tests proving each store it
  would carry. Closes when `bench/reorder.mjs` reads `reorder-splice` within 1.5× a list in order,
  and `renumber` carries history, roles, and a bound with a test of each, or a comment there says
  why one stays out.
- **[maintainer] Should a pose stop promising rest in every channel?** A probe writes the rest of every channel no voice
  wrote, as `position` and `color` in `named`: `foldWith` is 13–16% of that row
  (`runs/2026-12-21-named-prof-v2.0.0-vs-37c_b14.txt`). While the pose promises it, nothing cheaper is safe: the host
  owns the pose and may edit it between probes, and comparing a rest costs what writing it does (2026-12-22). Closes
  with a ruling in `docs/decisions.md`.
- **[agent] Work nobody will see**: astv's `typing` shape (2% probed) spends 55% in the general
  path's fold; lanes do nothing for it, since astv's text runs write `last` over row objects. Closes
  when `typing` in `bench/frame.mjs` spends under a quarter of its profile in that fold, or a
  `bench/README.md` bullet says why a probe that sparse has to.

## gpu engine

- **[agent] A channel a new stock kind or a staggered shader patch writes is null while its
  kernel compiles.** A compiled kernel stands in for everything else (`src/gpu/stand-in.ts`), and a
  shader patch playing at one time for every subject folds from its `at`; a staggered one would need
  each subject's time worked out on the CPU, and `at` sees no `lag`. Closes when a test in
  `test/gpu-stand-in.test.ts` reads each of the two from the CPU while the kernel compiles, or
  `docs/decisions.md` records that null there is meant.
- **[agent] Lifting "it is parting from subjects"** needs the kernel told which subjects a voice
  faded out of, apart from `Answer.reach`. Closes when `unstageable` (`src/gpu/eligible.ts`) no
  longer gives that reason, and `npm run test:gpu` compares a voice parting from one subject with
  the CPU.
- **[agent] gpu offsets and level codes ride as raw bits in f32 buffers** (from the 2026-11-24 review pass, read,
  not reproduced): `table.ts` and `levels.ts` write u32 bits into `array<f32>` (`kernel.ts`), read back with
  `bitcast<u32>` (`wgsl/timing.ts`), so a small one is subnormal and a GPU that flushes subnormals on load would read
  0 (teitou does not). The pass's other two suspicions were fixed: repeated subjects (`dbe9733c2`, `5c6e2a48d`) and
  a failed kernel's stand-in (`2aca01a48`). Closes when those buffers are bound as `array<u32>`.

- **[agent] Page GPU drop snapshots to the history store, and put them back on a paged seek** (2026-12-24, scour
  `core.gpu.table` D21). With a store, `Reads.read` (`src/gpu/reads.ts`) and `Met` (`src/gpu/met.ts`) never trim what they
  keep for each drop, since a seek to a paged frame needs it, so it grows for the voice's life. So does what `Answers`
  (`src/gpu/answers.ts`) keeps of a dropped subject's `target` answer. Give `PagedStream` a stream
  of its own for a GPU subject's earlier timing: `left` and `met` records are unpacked as CPU records and motion meetings.
  Closes when both stay bounded over many drops with a store, and a seek to a paged frame before a drop reads the `dt`
  live play did.
## Playground

The goal is to offer everything in blits it feasibly can (2026-10-09); the README lists what is
built and what is deliberately not offered.

- **[maintainer] The Both view says a group's timing twice** (2026-12-14). A group's flow node
  lists `start` and `end` among its parameters, and the timing view's summary under them repeats
  them ("owner · at 300 ms · gone by 2800 ms"), boxed or not (the "owner fade" preset shows it).
  Closes when one of the two descriptions gives way in `both.ts`, by a call on which reads better.
- **[agent] Split the playground's `Player`** (2026-12-11): `apps/playground/src/blits/player.ts`
  runs past 600 lines, holding the op log and replay, the seek paths, the live acts, and the
  picked subject's plots. The op log and replay (`apply`, `remember`, `replay`, `seekBack`) are
  the natural first module to move out, beside `playerOps.ts`. Closes when those four are in a
  module of their own, `player.ts` is under 500 lines, and `apps/playground/test` passes.
- **[waiting] Three unnamed mixes on the playground's debug panel come from weasel** (seen
  2026-11-21): their channels are `pose`, `alpha`, `path` and `data`, a weasel UI kit's, not the
  playground's. Closes when a weasel that names its own mixes, or calls `close()` on them, is
  installed here, and the debug panel lists none unnamed.

- **[agent] A turn of over 180° a frame traces backward in the score** (2026-12-24, scour `apps.playground.blits.load`
  D174). `advanceTurn` (`apps/playground/src/blits/course.ts`) guesses the way an angle turned from two wrapped poses. Have
  the engine answer a voice's continuous angle, then delete the guess; a finer grid only raises the speed it fails at.
  Until then, say in the playground's README that a trace cannot tell a turn that fast. Closes when a `keys` patch
  turning 270° a frame traces forward.
- **[agent] Have the engine say what each placement waits on** (2026-12-27, scour `apps.playground.blits.timing`
  D75-D80, D82-D87, D89, D92, D93, D95-D98): the Timing tab models anchor resolution, owner clocks, and span layout a
  second time, and each patch misses the next case. Add a public read that changes nothing, built on `resolve` with
  `keep` false and on the span's last fit. For each anchored slot of a handle it gives every join member and query:
  the voice or announcement picked, and the host time it answers after its offset, or that it is still unknown. For a
  span's child it gives which child the fit laid it after, when that one let it go, and whether a spill jumped it past
  the order. It must answer after a seek either way, on a new tape branch, with an owner pending, reversed, ramping,
  or at rate 0, and for marks announced live. Closes when `lit` (`timingLive.ts`) reads it, `noteClock`, `rampShift`,
  and the `controls` journal are gone from `timingClock.ts`, `Player.liveRate` only ramps, the read has its row in
  `test/lifecycle.test.ts`, and each scenario in these defects has a passing test.
- **[agent] Mute an ordinary voice without changing its weight** (Mike, 2026-12-27, scour `apps.playground.blits.kit`
  D102). A solo cues its silent siblings at `weight: 0` (`cueAll` in `apps/playground/src/blits/cueGroups.ts`), so a
  patch that reads its weight can come to rest at another time than in the full mix, or never. Add `muted` to
  `VoiceSpec` with the meaning it has on `BlendMember`: the patch runs at its real weight and only its output is left
  out. The fold honors it in and out of a role, on lanes and the GPU, and it is kept through a seek, a projection, and
  paging. `show`'s `muted` cue stays weight 0, as `docs/show.md` lets a host unmute it by writing the weight. Closes
  when `cueAll` passes it, a sibling whose patch reads `weight` ends at the same time in the solo as in the full mix
  after `fade({ at: 'rest' })`, played forward, sought back, and projected, and `muted` has its row in
  `test/lifecycle.test.ts`.

## Companions

- **[agent] blits-quarks: `carry: 'float'` can miss the frame a capped host loop emits on** (Mike, 2026-12-27, scour
  `quarks` D32). `Sum.add` (`packages/quarks/src/carry.ts`) takes a step as the difference of two running totals of
  `mix.played`, which can round to a hair under the step that was added. Have the engine report the exact capped step
  each sync played, in a form that covers several syncs between two writes, and have `Sum` add those. Closes when
  `float-carry.test.ts` matches the hand loop across a sweep of rates, frame times, clock offsets, and `maxDt` caps,
  and the new reading has its row in `test/lifecycle.test.ts`.
- **[agent] blits-quarks: move magicsmoke off `drive`'s `carry: 'float'`** (decided 2026-12-08):
  `carry: 'float'` stays, but magicsmoke switches to the exact default, which matched it byte for
  byte over 1,200 frames. Closes when magicsmoke's `drive` call passes no `carry`, and its suite and
  bench pass on the fleet against the link.
- **[maintainer] `apps/fireworks` has never been listened to.** Its limiter landed in `95024087`;
  closes when someone has listened once and "Nobody has listened to it" in
  `apps/fireworks/README.md` says what they heard.
- **[waiting] `node-web-audio-api` frees a channel's samples under a live array**
  (ircam-ismm/node-web-audio-api issue 80); `packages/tone/test/render.ts` copies them until fixed.
  Closes when a release that fixes it is installed, that copy is gone, and `packages/tone/test`
  passes.
- **[waiting] blits-rapier: a seek's catch-up steps read a log the world keeps itself** (2026-12-11):
  closes when blits replays recorded host input and `applyLog` (`packages/rapier/src/world.ts`) is
  gone, or `docs/decisions.md` rules that it never will.

## Site and diagrams

- **[waiting] GitHub's six `domutils` alerts, two of them high** (2026-12-29): it reaches only the site's build, through
  `astro`, `svgo` and `css-select` 6, where it reads our own SVGs. No published package has a dependency. The patched
  4.1.0 needs `css-select` 7, and `svgo` 4.1.0 asks for `^6`. Overriding both by hand gave a lockfile with no
  `css-select` in it. Closes when an `svgo` that takes `css-select` 7 is installed through `astro` and the alerts clear.
- **[agent] Check `/examples/blend-modes/` under `?panel`** (2026-12-09): headless Chrome lost the
  demo's GPU context, so it needs a real browser. Closes when someone picks two modes there, holds
  the clock, scrubs back past the second pick, and sees the large preview switch back.
- **[agent] A theme change rebuilds the logo's mix mid-score, so scrubbing Home back past it
  loses the logo's hue** (2026-12-11, `site.src.explainers.Home` D32): `playLogo`
  (`site/src/live/logo.ts`) destroys the sign and makes a new one when `prefers-color-scheme`
  changes, because blinken fixes a marquee's housing when it is made. Under Home, the new mix joins
  the shared transport at the current time, so a seek to before that join finds it off the transport
  (`transport.has` false) and the logo stops following Tint. A fix picks one: (a) blinken changes a
  marquee's housing in place, so a theme change keeps the mix (a blinken release); (b) the logo
  notices `!transport.has(m)` after a seek and rebuilds itself at the new position. Decided
  2026-12-11: (a), a blinken release. Closes when that blinken is installed, `playLogo` no longer
  listens to `prefers-color-scheme` to rebuild, and a scrub of Home back past a theme change keeps
  the logo on Tint.
- **[agent] Releasing a debugger hold syncs one frame on stale host input** (2026-12-11,
  `site.src.explainers.kit.player` D60): under a panel hold, `Player.sync` and `Player.step`
  (`site/src/explainers/kit/player.ts`) skip `scene.beforeSync`, since writing input would put a
  call on the tape being inspected. On the frame the hold lets go, the mix syncs on the previous
  input and the new one is written after, so Signal's slew and gate lag a frame while `record`
  reports the new input. A fix decides how the player learns before syncing that the frame will
  play: (a) a public engine or panel query for hold state; (b) after a late write, sync again at the
  same timestamp, confirming a zero-dt sync re-samples signals; (c) record the input in effect at
  the sync. Settle with it what `record` reports on that frame. Decided 2026-12-11: (b), once a
  zero-dt sync is confirmed to re-sample signals; fall back to asking if it doesn't. Closes when a
  test in `site/src/explainers/kit/player.test.ts` changes the input under a hold, lets go, and
  finds that frame's pose and `record` both on the new input.
- **[agent] The Time explainer's twin keeps its own clock** (2026-12-11,
  `site.src.explainers.kit.scene` D20, D29): `Explainer.tsx` syncs the twin's `Playhead` with the
  same browser timestamp as the main one, so when the panel changes the main mix's rate or holds it,
  the twin plays on and shows a different moment of the hidden-tab gap. The twin can't share the
  main mix's `transport()`: a transport rebase moves both, and the "with rebase()" half is the
  point. A fix picks one: (a) the twin follows the main mix's score time with `twin.seek(head.t)`,
  undoing 084df5b8c's live sync; (b) the twin keeps a live clock that copies the main mix's `rate`
  and skips its sync on any frame the main playhead didn't move. Decided 2026-12-11: (b). Closes
  when a test in `site/src/explainers/kit/players.test.ts` changes the main mix's rate, then holds
  it, and finds the twin at the same moment after each.

- **[waiting] weasel gaps the site and playground work around** (rechecked on 1.18.0,
  2026-11-08): no per-row layout in labkit's `ControlPanel`, no accessible name apart from a leaf's
  label, `.clearable()` takes only a fixed placeholder, `DiagramView` never reports its first
  layout, no file picker, no editable code pane, no `aria-expanded` on `Button`, the `Transport`
  loop switch drawn as a `⟲` character. Closes when each of these is in the weasel installed here
  and its workaround is gone, one coming off the list as it lands.
