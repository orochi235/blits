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

- **[agent] Find what else slowed `churn^`, `mixed` and `glowb^` since `6fd784e9a`** (2026-12-08,
  narrowed 2026-12-11): main reads 1.05-1.35x slower than `6fd784e9a`
  (`bench/runs/2026-12-11-scour-cost.txt`), but that range is 4,811 commits, not the scour's
  checks alone. Profiles of both (`churn^`, `tweens^`, `fns-`) put the growth in `Trail.forget`
  (fixed: `churn^` 0.80x), `drop`'s own time, and `keepProbed`'s extra write, which is a behavior
  fix. The earlier candidates (`VoiceSetting` getters, `apply`'s array checks, a follower's `dt`
  branches, `contribution`'s slope checks) are factory-time `refuse` calls or NaN/infinite-`dt`
  behavior, not checks to remove. Next: profile `drop` by line under `churn^`, and bisect `mixed`
  and `glowb^` over the range with `bench/ab.sh`.
- **[agent] A change made asleep replays from the time sought, not from its wake** (2026-12-16, older
  than 1.11.0): seek back to between the change and the wake, or to the sleep's own frame and then
  forward past the wake, and the voice counts the change from wherever the mix next moves. With a
  wake at 3000 and a seek to 3200 it shows 20 where live play showed 40. Scrubbing back and forward
  hits it. Keeping the wake's time with the controls (`dozedAt`, `releaseOnWake` in
  `history/history.ts`) should close it.
- **[agent] A subject probed between a seek made asleep and the wake is stepped over the sleep** (2026-12-18,
  measured; `7da35e5f4` does it too): its record is made at the sleep's frame, and the wake moves where it counts
  from but not `held.stepped`. In `test/rebuilt-at.test.ts`, a probe after the seek turns 0 at the wake into 800.
- **[agent] A `freeze: 'before'` voice cued while the mix sleeps skips its fade in** (2026-12-16).
- **[agent] 7 scenes replay differently after a seek back, and 6 read differently under `project`**
  (2026-12-18, measured; 1.11.0 fails every one too), of 4,000 in
  `test/hardening/back.test.ts`, which lists them exactly, so a fix takes its seed off. In
  `.playwright-mcp/batch-2026-12-16/repros-4/`, `node shrink2.mjs <seeds>` gives the smallest scene
  that fails.
  - `back` and `project` 166 and 248: a child waiting in a span whose owner is stopped, then sought
    past the child's start. Not traced.
  - `back` 93, 985, 1790, 3148, and 3524, and `project` 394, 3165, 3328, and 3597: not traced. Most turn or stop an owner and then seek.
  - `project` 4373, past the 4,000: a child waiting for its owner is given a rate that runs it back, so it never reads its
    start, but a record made before that write keeps the date it had, and its fade in with it.
- **[agent] A child's `seek` or `rate` written while its owner runs back should hold** (ruled 2026-12-17,
  `docs/decisions.md`). Today it doesn't: with the owner at rate -1, `seek(400)` on a child at 1970
  shows 400 in that frame and 1960 ten ms later, and `rate = 3` changes nothing. An owner that runs
  back over a child's change takes the change back (`unfit` in `src/engine/time/span-clock.ts`), and
  the next frame is already behind it. It changes what a frame shows, so it lands in a commit of its
  own, apart from the time map's step 3, whose stints have to say which way the owner ran.
- **[agent] `owns({ start: -Infinity, rate: -1 })` throws at the next sync** (2026-12-17, measured):
  "Cannot read properties of undefined (reading 'owner')", from `visitOne` in
  `src/engine/mix/move.ts`. Refuse the start, or let it play.
- **[agent] A child's start mark moves when its owner's rate changes** (2026-12-17, measured): a child that
  started at 50 reports `start` at 125 once its owner goes to rate 2 at 200, as if the owner had
  always run at 2. `startOf` (`src/engine/time/place.ts`) asks `mixTime`, which knows only the
  owner's clock now; a `rate` on the child itself keeps 50. `startedAt` has the right time. An
  `it.fails` in `test/time-map.test.ts` shows it.
- **[agent] `lastRunBack` misses a crossing in about 1 of 4,000 chains** (2026-12-18, measured):
  `test/hardening/crossings.test.ts` checks it against what each clock read. Of 12,000 random chains, 725, 3040, and
  9671 are wrong, two of them where an owner stood at, or stepped to, the edge of its remap as it was sought.
  `BLITS_CHAIN_SEEDS=2001-12000` sweeps past the 2,000 the suite runs.
- **[agent] `originOf` is wrong for about 1 time in 1,200** (2026-12-18, measured), where `test/hardening/crossings.test.ts`
  counts them by what happened in the chain. Two causes are known: an owner's stepped remap crossed at the edge it stood on,
  and a seek on a clock still waiting, which replaces the clock it had.
- **[maintainer] A child sought back after its end keeps its old `coast`** (2026-12-18, read). A voice with no owner
  reports the `coast` it has yet to reach, and so does a child whose topmost owner was sought; a child sought itself, or
  through an owner in between, reports the one it already reached. `crossing` (`src/engine/time/map.ts`) keeps the difference, which is older than the clock list.
- **[agent] A rate written on a clock older than the voice's last rebuild keeps that clock's stamp**
  (2026-12-17, read, not reproduced): `unfit` can put a child back on a clock from before a seek
  rebuilt its records (`clockRebuilds` in `src/engine/voice/voice.ts`). A host `rate` write then
  makes a new clock carrying the old stamp, so `endReached` takes no kept end, reading `endOrigin` alone
  until the next rebuild. No fuzz seed reaches it; decide whether the new clock takes `rebuilds`.
- **[agent] A seek of an owner's owner can lose a span's children** (2026-12-16): the same scene under
  a plain owner keeps them. With one such seek added, 116 of 412 random scenes differed
  (`visitOne` in `src/engine/mix/move.ts`). A span opened past its children's end is already fixed.
- **[agent] A voice faded before it starts vanishes once its owner runs back past that start**
  (2026-12-16), where its owner started it mid-fade. A voice faded after its start fades out whole.
- **[agent] A seek back leaves a voice's `latest` where subjects met after the frame sought raised it**
  (2026-12-17): `restoreVoice` in `src/engine/history/seek/seek.ts` puts back records, `met` and
  fades, but not the longest stagger, so `still` waits for those subjects and the mix reads not
  inert where straight play was. The `it.fails` in `test/values/motion/motion-edges.test.ts` shows
  it. The same `latest` sets a voice's end and the marks an anchor reads, so putting it back needs
  them checked too.
- **[agent] `timing` misses an `out` or `end` anchored to another voice while an owner's ramp is
  turning it back** (2026-12-16): one given as a number is placed where the turn will put it
  (`outOf` in `src/engine/marks/timing.ts`), but one resolved from a sibling's mark is read as the
  last sync left it. The expected failure is in `test/timing.test.ts`. Either resolve the anchor
  there as `place` does, without writing what it resolves, or say in the docs that it waits a sync.
- **[agent] A handle seek right after a mix seek back lands one frame late** (2026-12-11, read
  from a run, cause not traced): in `test/place-edges.test.ts`'s span fixture (a span turned back
  at 250, a child cued into it), syncing to 380, `m.seek(350)`, then `s.seek(500)` and `sync(360)`
  shows the child as if the span read 500 at 360, not 490 (x 25 against 24.29); syncing straight
  to 350 instead reads 24.29. Either the host call after a seek back is stamped at the next sync
  rather than the sought frame, or the reading is right and the docs should say so.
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
  transport, and store refusals. Size it as its own session.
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
  colliding with quarks'.
- **[waiting] Drop the root `overrides` on `@msb235/blits`** (2026-12-17): `@weasel-js/animator` 2.1.0 peers on blits
  `^1.11.0`, so npm refuses weasel beside 2.0. The override is dev-only; the published panel bundles weasel. Closes
  when a weasel whose peers take `^2.0.0` is installed here, and the override and its lines in
  `scripts/release.mjs` are gone. weasel's side is its own TODO entry on the animator's `face`.
- **[waiting] Breaking alternatives set aside when the 2026-12-09 delve's questions were ruled to
  their non-breaking defaults** (each ruled `fix` as docs, or dismissed; take one up only on a call
  to break): a public way for the host to tell a mix to forget a primitive key, or weak symbol keys
  once the target reaches ES2023 (`core.history.paging` D34); counting a subject positioned through
  the host's array plus `moved()` as placed (`core.history.seek.places` D18); a horizon the host
  gives a paged mix, past which placements and drops are dropped (`core.history.seek.places` D21);
  `setting<S, H>()` requiring `state` and `host` (`core.testing` D55); contravariant patch subject
  parameters with `cue` generic over a narrower subject type (`core.types.voice` D39). Parked for the next major release (decided 2026-12-11).
- **[waiting] Kits reject a channel narrower than the pose's values, in 3.0** (ruled 2026-12-11,
  `core.types.mix` D50): a kit accepts a channel whose `merge` arithmetic can't handle the values
  its pose holds. Tightening `Channel`'s type breaks kits that typecheck today, so it waits for the
  next major release.
- **[waiting] Copy only plain data, in 3.0** (decided 2026-12-15;
  `docs/superpowers/specs/2026-12-15-plain-state-design.md`, approach B): would remove most of
  `src/engine/mix/debug/clone.ts` and `src/testing/deep.ts`. It withdraws documented promises
  (`Probed.pose`, the default state clone, shared views in folds, `checkPatch`'s symbol, descriptor,
  `Map` and buffer checks); folds, `checkDriver` and debugger snapshots would still need an isolating
  copy; and channels whose values change in place would need a way to be sampled.

- **[agent] Finish the one-notice design** (2026-12-16,
  `docs/superpowers/specs/2026-12-15-one-notice-one-stamp-design.md`): `retimed`, `Stamp` and
  host-callbacks-first are unbuilt. `retimed` must also count `seeks` where a clock jumps.
- **[agent] Finish the structural rewind** (2026-12-16,
  `docs/superpowers/specs/2026-12-15-structural-rewind-design.md`, "Building it"): steps 3 to 6 are
  unbuilt.
- **[agent] What the callback fuzz found and nothing has fixed** (2026-12-16): the `it.fails` tests in
  `test/callbacks.test.ts` and `test/clock-notices.test.ts`, and the seeds under `OPEN` in
  `test/hardening/callbacks.test.ts`. Each says what is wrong; closes when all of them pass.
- **[agent] Split `src/testing.ts`** (agreed with Mike 2026-12-09): move it to `src/testing/index.ts`
  and split it and `src/testing/deep.ts` into `setting.ts`, `check.ts` (`checkPatch` by stage),
  `state.ts` (`checkClone`, `checkPack`), `brands.ts`, `snapshot.ts`, `equal.ts` and `shared.ts`.
  Update `package.json`'s exports, the `vitest.config.ts` alias and `site/tsconfig.json`. First check
  that no fix run is queued for `core.testing` or `core.deep`: skulkr names areas by path, so moving
  the files orphans their ledgers.

## Scour optimizations from the defect read of 2026-12-17

A second read of the scour defects (4,483 undismissed, by keyword over each defect's cause and claim, precision
sampled by hand, each cause confirmed in the code), past the four specs of 2026-12-15 (one notice one stamp, plain
state, structural rewind, timetable). 98.5% of the corpus is fixed, one site at a time; what each entry names is the
structure that keeps producing them.

- **[scour] [agent] Turning a time back into a mix time is written six ways.** 83 defects (1.9%), 49 in
  `engine/time` (d-22d1b535aa, d-4d3a92b17f, d-039e5d4183, d-28f94b9327). The design is
  `docs/superpowers/specs/2026-12-17-one-time-map-design.md`. Its step 2 is done: every inverse is in
  `src/engine/time/map.ts`, which `test/owners.test.ts` enforces, and two pairs of walks are one. Left is step 3:
  one list of the clocks a voice ran on in place of `clocks`/`Past`, `originPrefix`, `earlier`/`later`, and
  `rebuilds`, so the queries left there share one search. Then step 4, the transport's clocks.
- **[scour] [agent] Shared scratch buffers and ambient context reused across user callbacks.** 63 (1.4%), 1 high
  (d-a4aa60242b `geometry/parts.ts`, d-463ffcf898 `color/lch.ts`, d-dfa548a434 `fold/weigh.ts`, d-0f0e9af7d8
  `motion/motions.ts`). 29 module-level `let`s in `src/`, among them four `depth` counters each guarding re-entry
  its own way, swappable scratch arrays (`closed.ts` `ys`/`dys`), and an ambient `found` in `time/map.ts`.
  Change: a scratch stack taken and given back around each call, and a read context saved and restored rather than
  reset.
- **[scour] [agent] Lookup tables with no single release point.** About 50 (1.1%) (d-74cc8e5585 `voice/due.ts`,
  d-e13fb5fd4b `records/relink.ts`, d-0b81533884 `marks/scored.ts`, d-609de32c26 `time/place.ts`). 78 module-level
  Map/WeakMap/Set tables, `WeakRef`/`FinalizationRegistry` in 8 files, and hand-tuned sweeps (`held.ts`
  `rememberKey`'s `nextSweep`), each with its own expiry. Change: one retire event for voices, subjects, and mixes
  that every table registers against; the structural-rewind spec's declared fields could carry it, since these
  tables sit outside its counts. History retention is left to that spec.
- **[scour] [maintainer] "Dropped", "parked" and "done" are checked method by method.** 52 (1.2%) (d-e7b494177f
  and d-2ec76b63c1 `mix/mixer.ts`, d-c468723fc1 `types/transport.ts`, d-a120b1b784 `voice/handle.ts`). `.dropped`
  is tested at 45 sites and `.gone` at 62; a method that skips the test is a defect. Change: an explicit lifecycle
  phase per public object, checked once at the API boundary (for instance, a handle facade per phase). Public
  surface, so it needs a call.
- **[scour] [agent] The CPU and WGSL copies of the same math drift apart.** 51 (1.1%) (d-a443e4ed95
  `gpu/kernel.ts`, d-19190c332c `shader-patch.ts`, d-86d03f3ac2 `wgsl/lch.ts`, d-c8310de811 `wgsl/closed.ts`). Two
  copies are a decision (`docs/decisions.md`, 2026-11-02), and `test/gpu-twins.test.ts` compares them, but has
  defects of its own (d-29207ba4f6). Change: generate the WGSL from the law tables, or a property test over every
  law, CPU against GPU.
- **[scour] [agent] Shader rewriting goes by token spelling, without scope.** 27 (0.6%) (d-185435c448,
  d-413e38cc48, d-e6f702f5ab). A shared tokenizer exists; a reserved namespace for generated names would end the
  rest.
- **[scour] [maintainer] Exclusive options are separate optional fields told apart by key presence.** 31 (0.7%)
  (d-2ba40508d8, d-f6442cc670, d-a4838ac67b). Change: discriminated unions. Public types, so it needs a call.
- **[scour] [agent] Site demos keep state outside the mix that the debugger cannot rewind.** About 156 by filter
  (3.5%; about 70% true on a 30-row sample) (d-50be01297d `explainers/Patch.tsx`, d-c7f084284f
  `threshold-wipe.ts`, d-bba774a66d `guides/debugging.ts`, d-2a7384c6a9 `kit/playhead.ts`). About 19 of 40 demo
  files subscribe to `onSeek` by hand to repaint. Change: a demo harness that draws from mix reads every frame and
  takes host input through one gate, as `live/settle.ts` already does for the focus settle.

## Speed

Measure every change on the fleet before the next starts; `bench/README.md` has the method.

- **[agent] The `spans` row of `bench/frame.mjs` throws** (2026-12-17, measured, on `main` too): "cue start
  must be a time in ms, got NaN", from `nextSpan` in its `churn`.
- **[agent] What is still slower than v1.11.0** (2026-12-16, `bench/README.md`, "Regressions since v1.11.0"):
  `signal` 10,000×3 at about 1.07, its rounds overlapping; `spring` 10,000×1 at 1.06 to 1.07 in two solo runs, never
  bisected; and `fns`'s second frame after cueing, 2.0 to 2.4 ms against 2.8 to 3.1, never bisected. Closes
  when each is within 5% or has a README bullet saying why not.
- **[agent] Fold `mean` channels on lanes** (2026-12-11): a voice writing a `mean` goes off lanes
  for `'kind'`, since lanes vouch only stock numeric ops. A lane needs a running weight per subject
  and slot beside its value, and `pull`'s copy-out the NaN for an unwritten one that `last` uses.
  Measure a crossfade of `vec(2, mean())` goals at 10,000 subjects against `vec(2, sum())`.

- **[agent] Measure what `metSeq`, `bandLog` and `mix.sends` cost** (2026-11-24): the review
  pass added a field and a band-change log to every record, and a per-record send log under
  history, without timing or weighing them. Run the record-heavy benches against `62ce1c10`.

- **[agent] A host probing into its own object under `retargets: true`** keeps two poses a
  subject in `Probes` (`src/engine/lanes/pull/trail.ts`), costing a 10,000-subject probe frame 8–22%, about 14 ns a
  probe: `keys` 1.033 against 1.172 ms, `tweens` 0.608 against 0.745 (measured: teitou, 7 rounds,
  `RETARGETS=1`, `bench/runs/2026-11-21-probes-retargets-after.txt`; 18–57% before the per-kit
  noter). What is left is finding the row and turning its halves over; no hot spot (inferred).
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
  `tweens^`, `weasel^`, `fn^` unmoved (teitou, 6 rounds, `runs/2026-11-21-fold-sites.txt`).
- **[agent] A voice over every subject cued among a crowd** (`swap`, 1.97 ms on msb-uai,
  2026-11-21). Measured, a profile's share of the probe loop (`runs/2026-11-21-swap-lines.txt`):
  the fill's `one`/`call` 28%, the bench's own patch among it 8%; the chain lookup and relink 25%,
  of which the `chains` WeakMap 6% and `sight` 4%; placing every subject on the new voice's lane 5%;
  `meet` 6%; the fold 10%, its copy out 3%. A host's `{}` out costs 5% over `mix.pose()` (studio,
  `runs/2026-11-21-swap-baseline.txt`), a host's cost. No one part leads, and each left is 1–3%
  a line, under the row's run-to-run spread (inferred from the profile, not timed apart).
- **[agent] A role costs about 20% over its voices played apart, a blend about 33%** (teitou,
  2026-10-26). Both bench rows already run inline (`runRole`). A profile of `fn:10000:3`, `role`,
  `signal` and `blend` (msb-uai, 2026-11-21, 3 runs each, `bench/runs/2026-11-21-role-prof.txt`)
  puts the role's extra time in gathering and folding (`runRole`, `gatherScalar`, `meetRole`,
  `foldAt`, together about 19% of its samples) and in more samples landing in the patch itself
  (22% against 18%; why is not found). A blend costs what `signal` does: its extra over three
  plain voices is the signal (`by`, `signalled`, `base`), which the host writes. Running inline past
  a member yet to start was backed out (bench/README.md), and clearing `taken` once and dropping
  `meetRole` from the inline route had been (2026-10-26).
- **[agent] Starting 10k one-subject tweens** takes a 28–31 ms first frame against 12–12.5 for fn
  voices (msb-uai, 2026-11-21, three processes of `node bench/start.mjs 10000 9 tweens fns`,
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
  at cue, outside this frame.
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
  nothing it runs changed. The frame after such a cue costs 30 times the cue (next entry).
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
  (not tried); the chain store and `Filed`'s list.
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
  the voice, its handle and its patch read cold (inferred).
- **[agent] A voice leaving the general path still requalifies every voice where a voice still
  present writes one of its channels, and so does a role member leaving a lane.** A requalify
  costs 1.4 to 2.9 ms at 10,000 crowded voices (`bench/requalify.mjs` `direct`, teitou, a shared
  node's spread). One ending alone on its channels has skipped it since 2026-11-21: a frame one
  ends reads 0.52 ms, from 3.74 (`bench/runs/2026-11-21-requalify-reorder-ab.txt`, measured).
  Where its channel stays written, a channel it closed may open, so skipping needs the remaining
  writers shown off lanes for reasons of their own. Not built.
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
  subject from the lanes (`Lanes.alone`).
- **[agent] Churn under other reorderings.** `pull` renumbers a swapped-in subject into the freed
  number, and since 2026-11-21 leaves a list shifted up by `splice` as numbered (`reorder-splice`
  9.73 to 0.60 ms a frame at 10,000 subjects, measured). Left: that 0.60 against 0.18 in order is
  every subject after the gap missing the position `pull` remembered it at and read alone (inferred
  from `readAll`, not profiled since). A shuffled list reads 0.24 against 0.18 (measured); a free
  number cannot fix it, which needs numbers swapped between live subjects. Under history, roles or
  a bound `src/engine/subject/renumber.ts` still declines; extending it there needs tests proving each store it
  would carry.
- **[agent] A probe pays for every channel in the kit, written or not**; skipping unwritten ones
  needs the pose to stop promising rest in every channel.
- **[agent] Work nobody will see**: astv's `typing` shape (2% probed) spends 55% in the general
  path's fold; lanes do nothing for it, since astv's text runs write `last` over row objects.

## gpu engine

- **[agent] A channel a new stock kind or a staggered shader patch writes is null while its
  kernel compiles.** A compiled kernel stands in for everything else (`src/gpu/stand-in.ts`), and a
  shader patch playing at one time for every subject folds from its `at`; a staggered one would need
  each subject's time worked out on the CPU, and `at` sees no `lag`.
- **[agent] Lifting "it is parting from subjects"** needs the kernel told which subjects a voice
  faded out of, apart from `Answer.reach`.
- **[agent] Unconfirmed gpu suspicions from the 2026-11-24 review pass** (read, not reproduced):
  a subject listed twice in `subjects()` is indexed by its first place in `Answers` and its last in
  `numbering.ts`, so the earlier copy's motion row may go stale; a kernel that fails to compile
  gets no stand-in even where an older kernel could fold the frame; offsets and level codes are
  stored as raw bits in f32 buffers, so small ones are subnormal and a GPU that flushes subnormals
  on load would read 0 (teitou does not).

## Playground

- **[maintainer] The Both view says a group's timing twice** (2026-12-14). A group's flow node
  lists `start` and `end` among its parameters, and the timing view's summary under them repeats
  them ("owner · at 300 ms · gone by 2800 ms"), boxed or not (the "owner fade" preset shows it).
  Closes when one of the two descriptions gives way in `both.ts`, by a call on which reads better.
- **[maintainer] Scour questions on the playground and the engine, waiting on names** (raised
  2026-12-06; rule each with `skulkr scour rule <area> <id> fix|dismiss --why "…"`):
  - `site.src.live.examples.blend-modes` D7 (decided 2026-12-08: add it; name to choose): the CPU
    white-balance path rounds to 8 bits before dividing, so a channel can differ from WebGPU by one
    step. Add an engine function that lays a color over an unrounded one; it needs a name.
The goal is to offer everything in blits it feasibly can (2026-10-09); the README lists what is
built and what is deliberately not offered.

- **[agent] Split the playground's `Player`** (2026-12-11): `apps/playground/src/blits/player.ts`
  runs past 600 lines, holding the op log and replay, the seek paths, the live acts, and the
  picked subject's plots. The op log and replay (`apply`, `remember`, `replay`, `seekBack`) are
  the natural first module to move out, beside `playerOps.ts`.
- **[waiting] Three unnamed mixes on the playground's debug panel come from weasel** (seen
  2026-11-21): their channels are `pose`, `alpha`, `path` and `data`, a weasel UI kit's, not the
  playground's. Weasel's own mixes need a name, or `close()`, to keep off a host's panel.

## Companions

- **[agent] blits-quarks: move magicsmoke off `drive`'s `carry: 'float'`** (decided 2026-12-08):
  `carry: 'float'` stays, but magicsmoke switches to the exact default, which matched it byte for
  byte over 1,200 frames. Run magicsmoke's suite and bench against the link on the fleet.
- **[maintainer] `apps/fireworks` has never been listened to.** Its limiter landed in `95024087`;
  listen once, then close this.
- **[waiting] `node-web-audio-api` frees a channel's samples under a live array**
  (ircam-ismm/node-web-audio-api issue 80); `packages/tone/test/render.ts` copies them until fixed.
- **[waiting] blits-rapier: a seek's catch-up steps read a log the world keeps itself** (2026-12-11):
  it can go if blits ever replays recorded host input.

## Site and diagrams


- **[agent] Check `/examples/blend-modes/` under `?panel`** (2026-12-09): pick two modes, hold the
  clock, and scrub back past the second pick; the large preview should switch back. Headless Chrome
  lost the demo's GPU context, so it needs a real browser.
- **[agent] A theme change rebuilds the logo's mix mid-score, so scrubbing Home back past it
  loses the logo's hue** (2026-12-11, `site.src.explainers.Home` D32): `playLogo`
  (`site/src/live/logo.ts`) destroys the sign and makes a new one when `prefers-color-scheme`
  changes, because blinken fixes a marquee's housing when it is made. Under Home, the new mix joins
  the shared transport at the current time, so a seek to before that join finds it off the transport
  (`transport.has` false) and the logo stops following Tint. A fix picks one: (a) blinken changes a
  marquee's housing in place, so a theme change keeps the mix (a blinken release); (b) the logo
  notices `!transport.has(m)` after a seek and rebuilds itself at the new position. Decided 2026-12-11: (a), a blinken release.
- **[agent] Releasing a debugger hold syncs one frame on stale host input** (2026-12-11,
  `site.src.explainers.kit.player` D60): under a panel hold, `Player.sync` and `Player.step`
  (`site/src/explainers/kit/player.ts`) skip `scene.beforeSync`, since writing input would put a
  call on the tape being inspected. On the frame the hold lets go, the mix syncs on the previous
  input and the new one is written after, so Signal's slew and gate lag a frame while `record`
  reports the new input. A fix decides how the player learns before syncing that the frame will
  play: (a) a public engine or panel query for hold state; (b) after a late write, sync again at the
  same timestamp, confirming a zero-dt sync re-samples signals; (c) record the input in effect at
  the sync. Settle with it what `record` reports on that frame. Decided 2026-12-11: (b), once a zero-dt sync is confirmed to re-sample signals; fall back to asking if it doesn't.
- **[agent] The Time explainer's twin keeps its own clock** (2026-12-11,
  `site.src.explainers.kit.scene` D20, D29): `Explainer.tsx` syncs the twin's `Playhead` with the
  same browser timestamp as the main one, so when the panel changes the main mix's rate or holds it,
  the twin plays on and shows a different moment of the hidden-tab gap. The twin can't share the
  main mix's `transport()`: a transport rebase moves both, and the "with rebase()" half is the
  point. A fix picks one: (a) the twin follows the main mix's score time with `twin.seek(head.t)`,
  undoing 084df5b8c's live sync; (b) the twin keeps a live clock that copies the main mix's `rate`
  and skips its sync on any frame the main playhead didn't move. Decided 2026-12-11: (b).

- **[waiting] weasel gaps the site and playground work around** (rechecked on 1.18.0,
  2026-11-08): no per-row layout in labkit's `ControlPanel`, no accessible name apart from a leaf's
  label, `.clearable()` takes only a fixed placeholder, `DiagramView` never reports its first
  layout, no file picker, no editable code pane, no `aria-expanded` on `Button`, the `Transport`
  loop switch drawn as a `⟲` character.
