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

---

## Engine

- **[agent] Reuse poses off the lanes on a frame a grid holds** (2026-12-11): a gridded mix skips
  moving on a frame whose sampled time holds, and its lanes serve the last fill, but a probe off
  the lanes folds again: `keys-` and `fns-` gain nothing on a 12/s grid
  (`bench/runs/2026-12-11-grid-hold.txt`). A per-subject pose kept across held frames must be
  dropped on a stir, a new version or relink, an input change (`reading.inputs`), a host field
  change (`fieldRevision`), and never kept for a voice whose input signal does not report its
  changes; it must still feed the debugger's tap and `stampRest`.
- **[agent] Take the scour fixes' runtime checks back off the per-frame path.** (2026-12-08) The
  2026-12 scour's fixes added validation that slowed the library 10-20%; about 400 of its 2,797 fixed
  defects were inputs the types exclude or no real use reaches. Find the checks those fixes added
  under a mix's `sync` path (`src/engine/`, `src/gpu/`), and move each to where its spec is built or
  replace it with a narrower type. Measure before and after per `bench/README.md`.

- **[agent] A mix without history keeps every clock change back to its oldest live voice's start**
  (2026-12-07, `core.time.transport.book` D8, guided fix 19): a voice that loops forever while the
  rate changes every frame keeps that list growing, so D8's memory bound holds only for finite voices.
- **[agent] An anchor after a departed owner's child lands later under history** (2026-12-07,
  found by guided fix 29): `{ after: { score: 'music', name: 'beat' }, by: 1000 }` to a child that
  ended at 50 after its owner left answers 1050 without history but 1200 with it. The departed
  tests in `test/engine/voice/gone/` assert only the no-history case.
- **[agent] Two within-frame change ordinals** (2026-12-07, `core.voice.gone` D10, guided fix 29):
  `change()` now numbers each change in its frame, per patch, for `same` to compare, because
  `core.history.unpage` D14's ordinal wasn't on that branch. Fold them into one when both are on `main`.
- **[agent] A debug snapshot of an exotic pose still runs its getters twice** (2026-12-07,
  `core.mix.debug` D22, guided fix 7): the debug clone copies plain, `Date` and typed-array values
  itself, but a pose holding a `Map`, `Set`, class instance or nesting past two levels still goes to
  `structuredClone(v)`, which reads every getter again.

- **[agent] A span with `freeze: 'after'` never resolves its `played`** (2026-12-07, found by
  guided fix 4; ruled a bug 2026-12-07): the docs promise a span's `played` settles at its `coast`,
  but it settles only in `closed()` (`src/engine/voice/fade.ts`), run from `release`, which a frozen
  span never reaches. Run the `closed` check when a frame passes the span's coast mark too; then let
  the in-order guide (`site/src/snippets/guides/in-order/sequence.ts`) await the span's `played`.

- **[agent] A spring on a vec with a quat member costs 3.2× a plain vec** (2026-12-02; re-measured
  2026-12-03). At 10,000 subjects on teitou, `vec([sum(), sum(), quat(), sum(), angle(), sum()])`
  takes 2.29 ms a frame under a spring each against 0.72 for nine sums; keys are within 3× since
  the vec folds on a lane in place (0.52 against 0.19, `bench/runs/2026-12-03-vec-foldat/`). The
  spring solves it in `memberspace.ts` member by member, each plain stretch through its own
  `closed`, so the shared time terms (`prepare`) are worked out once a stretch, and each part is
  copied through scratch. `bench/axis-vec.mjs --modes plain,quat --scenes springs` measures it.
  Closes when the quat mode is within 3× all sums under springs too.

- **[agent] Say what range an angle axis answers in** (decided 2026-12-08): angles stay unwrapped,
  continuous from where the motion started (a tween from 0.75 turn to 0 may answer −0.125). Document
  that on `angle()` and `vec(axes)`, and that a host comparing or displaying the number wraps it
  itself.

- **[agent] Add a seek that re-evaluates rather than restores** (decided 2026-12-08): an opt-in
  `HistoryOptions` mode whose seek re-reads the mix through the `project` path and keeps only the
  host calls since the last cut. It refuses at cue a patch with `step` or a motion, and throws on a
  seek before the oldest kept call. Document the mode on `Mix.seek`.
- **[agent] Move the five timeline libraries onto `@msb235/blits/show`** (2026-11-25), in this order:
  x-xstitch and x-pcb, then beamos, then blinken, then klieg, which first moves its slot crossfade onto
  `mix.arc`. `docs/show.md` has each one's schema as a show and what doesn't fit. The subpath shipped in
  1.5.3. x-xstitch moved 2026-12-03 (`6a43955` there); x-pcb, beamos and blinken 2026-12-09
  (`198b897`, `91c6440` and `45e5152` there; beamos and blinken keep their own authoring shapes and
  compile them to shows). klieg is left. Closes
  when each plays its timeline through `play`.
- **[agent] Turn a subject to face along a keys path** (for SMIL `rotate="auto"` and Lottie's
  auto-orient in weasel): a keys option naming an angle channel that takes the direction a
  path-traveling vec track (`Keyframe.handles`, `KeysOptions.pace`) moves in at each phase. Closes
  when weasel's SMIL import plays `<animateMotion rotate="auto">` as Chromium does.

- **[agent] State that a read ahead cannot see a resting frame it skips** (decided 2026-12-08;
  replay fuzz programs 98, 630, and 717): keep the limit and state it in the `project` docs and on
  `VoiceFade.at`. A read ahead reports `held` for channels a voice with `out.rest` could rest on
  before the read time (`resting()` in `ahead.ts`), and the replay fuzz's ahead check accepts
  differences on channels that aren't `exact`.
- **[agent] A seek back within memory may miss an announced mark a later one displaced as an end**
  (2026-11-23, reasoned, not reproduced): with a store, memory keeps only the ends of the marks it
  has paged (`endMarks` in `src/engine/history/paging.ts`) and lets go of one once another takes its place. A mark
  announced already behind memory displaces one at the next sync, so a seek back within memory to
  before it was announced finds neither, and an anchor cued after that seek picks wrongly. One
  route: raise the transport's `floor` to the displacing mark's frame, so such a seek loads.
- **[agent] A retarget's departure speed across the wrap on an angle channel blits did not make**
  (2026-11-23): `slopeFor` takes the short way only on a channel vouched with a `turn`. A
  `{ ...angle(), lerp }` copy wraps its pose through the copied `scale`, so a subject crossing
  180° just before a `from: 'current'` takeover reads a speed of about −360° per frame, and the
  voice swings the long way (rotation.test's takeover from 153° on such a channel). One route:
  read the speed through the channel's own lerp, which knows the short way.
- **[agent] A motion voice sought back into a subject's stagger may go `inert` before the subject
  is read again** (2026-11-23, unconfirmed whether it is a bug): after a handle `seek` sends a
  record back before its start, `inert` reads true about 12 ms after the delay runs out, though no
  probe has read the subject since; the record still showed `since` 100 and `probed` 1600. It
  behaves the same on main before the 2026-11-23 inert fix. Decide what `inert` should say there,
  then test it beside "goes inert past the stagger" in `test/values/motion/motion-edges.test.ts`.
- **[agent] Add a probe of one role's blend alone** (decided 2026-12-08), for rapier's hand-back:
  `probe(subject, out, { role })` folds only that role's voices, at their full-fold weights. Use it
  in rapier's `shownOf`, rewrite the rapier README's "count twice" passage, and flip the test that
  pins it. Ships in a minor.
- **[agent] A child still to start under an owner whose clock runs back leaves** (decided
  2026-12-08), as a finished child does. Port the reverted `b67c2209` by hand, rewrite the
  place-edges test and the stress case to reach the child with a mix seek, and add a `CHANGELOG.md`
  entry.
- **[maintainer] Public renames the 2026-11-09 audit asked about** (decided 2026-12-08: new names
  ship with deprecated aliases in one minor; names still to choose): `timestamp` on mix-clock
  fields (`Setting`, `Sent`, `Projection`); `Mix.played` (a number) beside `Handle.played` (a
  Promise); glide's `ms` (a time constant) beside tween's (a duration); `lag`'s `floor` beside the
  motions' `settle`; `SpanSpec.share` beside the `share` signal; `SpanSpec.priority` meaning two
  things on a nested span; `blendMode()` returning CSS names; `Ticker.now()` a method where every
  other `now` is a property; `Ticker.hold()` returning a function where `Watched.hold()` returns a
  `Hold`; the teardown verbs (tone's `cancel`, the panel's `dispose`, quarks' driver with none);
  rapier's `Body.drop`/`Body.drive` against quarks' and tone's; the panel's `Source` and `wire`
  colliding with quarks'.
- **[agent] A staggered subject that finished its passes holds its frame both ways** (decided
  2026-12-08): running back, it keeps its first frame while its voice waits for the others, as it
  keeps its last frame forward. Add `holdsFirstAt(now)` to Voice, the mirror of `hidesPastAt`, and
  use it in `shownTime`, `lanes/keys/keyfill.ts`, `lanes/keys/fill.ts`, `lanes/crowd/crowd.ts`, and
  the GPU's `HOLDS_FIRST` flag (`gpu/row-clock.ts`, `gpu/prepare.ts`). Flip
  `test/values/motion/backward.test.ts`'s "waits for a subject staggered ahead of it" to expect 100,
  say so in the `loop`/`stagger` docs, and add a `CHANGELOG.md` entry.
- **[waiting] Deprecated names stay until a major release made for other reasons** (no 2.0.0 for
  them alone, 2026-11-21). Removing any of them breaks callers, so each waits past its "one release"
  for the next major. What goes then:
  - `plot(subjects, xy, cell)`, `cell` as a third argument: the overload in `src/types/mix.ts`, the
    warning in `src/engine/mix/plot.ts` (a number there throws instead), its test in `test/plot-axes.test.ts`,
    the line in `docs/schema.html`, and `{ cell }` in `bench/frame.mjs`, `bench/recaddr.mjs` and
    `bench/plotleak.mjs`.
  - `locus` on a voice and `loci` on a mix, renamed `role` and `roles` in 0.15.0: the fields in
    `src/types/voice.ts` and `src/types/mix.ts`, the translation and warnings in `src/engine/voice/cue.ts`, the
    tests and fuzz ops that still cue with them (`grep -rn 'locus\|loci' test`), and the site's
    `locus` redirect page and glossary entry.
  - `color({ lerp })`, deprecated since `ink()` took over its `'oklch'` path (`'oklab'` is plain
    `color()`): `ColorOptions` and the warning in `src/values/color/color.ts`, and its tests in
    `test/values/color/color.test.ts`.
- **[agent] Give a ticker a single teardown** (decided 2026-12-08): add an idempotent
  `Ticker.close()` to `src/engine/time/transport/ticker.ts` that unwakes every mix, clears its fns
  and holds, and cancels the pending frame; later calls do nothing or throw. Count each `add`
  separately, so one caller's remover leaves the other's. The site's ticker snippets show `close()`.

- **[agent] A record's "unmet since the seek" mark (`metSeq`) is lost or kept wrongly in three
  places** (2026-11-24, read from the code, not reproduced): a record that comes back from a store
  or a revive, or one a lane reads without going through `remember`, counts as met, so an untimed
  `to` or `push` the host makes on it after a seek back lands at once instead of at the subject's
  next read; and a record first read after a seek, then sought back to a frame after that read,
  still counts as unmet. The last needs the host's reads to differ from the recorded run. One
  route: carry `metSeq` in the packed record and set it in the lane's read as `remember` does.
- **[agent] A record `mix.redone` marks may keep its sent count into a later rebuild where it should
  not** (2026-11-24, reasoned, not reproduced): a seek back past a handle `seek` marks the put-back
  record so its next rebuild keeps the count play sent from. A record so marked that is not read
  before a new handle seek (one at rest until a rise, say) carries the mark into that seek's
  rebuild, so steps play would send again are held back. One route: clear the mark at the next
  handle seek on the voice, read or not.
- **[agent] Unconfirmed suspicions from the 2026-11-24 review pass**, each read from the code, not
  reproduced; confirm with a failing test before fixing, and drop the line if it does not fail.
  - `wave` takes `cycles` of `NaN` or `±Infinity`, or a `depth` key set to `undefined`, and writes
    NaN rather than refusing at cue; `glide` takes bounds with min above max.
  - A pending voice cued backward and then given `rate = 1` keeps `anchorElapsed` at its end and
    `beginless` as fixed at cue, so it may end at once; the docs do not say which is meant.
  - `unpackHeld` (`src/engine/history/pack.ts`) puts a packed record's `kept` array and `state` into the live
    record uncopied, and `setting.keep` empties `unkept` with `shift()`, so two revives from one
    descriptor object may share the first's changes.
  - The `Along` store (`src/engine/history/seek/store.ts`) may lose a delete once a later copy sets that key again, so
    an earlier copy asked afterwards rebuilds the record from the live mix.
- **[agent] Probe history keeps an object subject alive through a channel value that references it**
  (2026-12-07, `core.lanes.pull.probes` D13): `Probes.other` holds a probe's non-numeric values
  strongly, and `copySample` keeps class instances by identity, so a `last<Model>()` channel whose
  value is (or points back to) the subject itself pins the subject and its row for good, though
  object subjects are weakly keyed. Keep those values on the chain head instead, where the subject's
  weak entry owns them, and measure the probe frame before and after (`bench/README.md`).

- **[agent] A drive held at rate zero never lands a pending voice's host start** (2026-12-09,
  `core.time.transport.stamps` D18): at its floor, `driven` (`src/engine/time/transport/drive.ts`)
  moves waiting voices only when something stirred them and never advances `transport.u`, while the
  live path lands host-time waiters whenever host time moves. Fixing it means deciding what host
  time means under a drive (`drive.wall` against `u`) and how held steps are stamped on the tape.
- **[agent] A live subject's send page can overwrite an earlier life's row in the same frame**
  (2026-12-09, `core.history.unpage-voice` D15): `logSend` pages `sent` with no `lifeOrder`, outside
  `PagedLives`, so it replaces the row the earlier life's leaving paged under the same key. Merge
  lives across page writes (hold a frame's multi-life rows until every life has paged, then page the
  merged `{ lives }` row). Land with or after D16, which changes the same rows.
- **[agent] A drop's `Masked` store nests one wrapper per projected stage** (2026-12-09,
  `core.history.seek.places` D22): `drop` wraps `lastPoses` per stage and `mirror` hands each stage
  the previous one's store, so a pose lookup recurses once per dropping stage. Flattening it needs a
  versioned overlay that takes writes without copying per stage (D16 did the read-only case).
- **[agent] A drop made under a debugger hold behind the tape's end replays as "not on this
  transport"** (2026-12-09, `site.src.live.examples.preview-picks` D29, `site.src.live.examples.threshold-wipe`
  D37): `debug/hold.ts` leaves a host
  call under such a hold unrecorded, so the recorded drop runs again on replay and throws. Refuse or
  queue the drop under the hold, or make a replayed drop of an absent mix a no-op.
- **[agent] A span fit that throws leaves an already-adopted child with no handle** (2026-12-09,
  `core.voice.cue` D41): `enter` adds the child to the span and registers it before `refit` calls the
  host's `fit`, and `cue` makes the handle and tapes the cue only after, so a throwing `fit` leaves a
  cued voice with a null handle, no tape entry, and a place in later fits. Refuse before the voice
  exists (a trial fit before adoption) or undo the registrations, as history.unpage D8 and
  gone.filed D4 did for other host throws. Making the handle first fixes the null but not the tape.
- **[agent] A mix that joined on a branch a later call replaced stays on the transport for good**
  (2026-12-09, found adding `transport.has`): a seek back does not take off a mix that joined
  after the frame sought, so once a call starts a new branch, that mix is synced every frame with
  no voices and `has` answers false for it, while `drop` and `marks` still count it. Take it off
  (or let it go) when its branch is replaced; the preview-picks demos close such mixes but cannot
  drop them.
- **[maintainer] Breaking alternatives set aside when the 2026-12-09 delve's questions were ruled to
  their non-breaking defaults** (each ruled `fix` as docs, or dismissed; take one up only on a call
  to break): a public way for the host to tell a mix to forget a primitive key, or weak symbol keys
  once the target reaches ES2023 (`core.history.paging` D34); counting a subject positioned through
  the host's array plus `moved()` as placed (`core.history.seek.places` D18); a horizon the host
  gives a paged mix, past which placements and drops are dropped (`core.history.seek.places` D21);
  `setting<S, H>()` requiring `state` and `host` (`core.testing` D55); contravariant patch subject
  parameters with `cue` generic over a narrower subject type (`core.types.voice` D39).

## Speed

Measure every change on the fleet before the next starts; `bench/README.md` has the method.

- **[agent] Measure what `metSeq`, `bandLog` and `mix.sends` cost** (2026-11-24): the review
  pass added a field and a band-change log to every record, and a per-record send log under
  history, without timing or weighing them. Run the record-heavy benches against `62ce1c10`.

- **[agent] `redo` at 1,000 subjects and 32 voices: an audit slowdown that did not reproduce.**
  Three runs read the end of the 2026-11-09 audit (`41628a3b`) slower than its base (`efc4950`):
  +4.8%, +2.4% and +3.7% (`bench/runs/2026-11-11-audit-redo-quiet.txt`). Three later solo runs did
  not: +1.5% on keiei, −1.5% on studio, −0.6% on teitou
  (`bench/runs/2026-11-11-redo-bisect-*.txt`, 2026-11-12). Each audit branch tip alone, and each
  merge on main, read within spread of the base, so no commit carries it. Any real effect is under
  about 2%, less than one build's run-to-run spread on this row (7–11 ms). Reopen only if a new
  run reads it above 3% again.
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
- **[agent] Running back past a voice's end costs `own` and `keys` 1–3%** (`4a6cc4e`, accepted
  under the tuning bound, 2026-10-17).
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
- **[agent] Stop compiling a kernel per subject count** (decided 2026-12-08): the WGSL reads each
  output's offset from the count in `frame.y`. Take the count out of `Kernels.choose`'s key and out
  of the stand-in's same-count check, and test that a count growing each frame stays at one kernel.

- **[agent] Unconfirmed gpu suspicions from the 2026-11-24 review pass** (read, not reproduced):
  a subject listed twice in `subjects()` is indexed by its first place in `Answers` and its last in
  `numbering.ts`, so the earlier copy's motion row may go stale; a kernel that fails to compile
  gets no stand-in even where an older kernel could fold the frame; offsets and level codes are
  stored as raw bits in f32 buffers, so small ones are subnormal and a GPU that flushes subnormals
  on load would read 0 (teitou does not).

## Playground

- **[agent] A loaded composition that reuses a folded group's id opens that group folded**
  (2026-12-07, `apps.playground.app.VoicePanel` D6, guided fix 30): f30e75bb drops folds once
  their group leaves the composition, but not when a new composition arrives with that id still
  present.
- **[agent] The combined flow diagram puts a group's parameters on its cluster's one label line**
  (2026-12-07, `apps.playground.blits.flow` D7, guided fix 9): `boxLabelOf` writes "g · owner ·
  rate 2×" because weasel's `DataCluster` takes only a one-line `label`. Drawing the parameters and
  detail as rows under it needs a cluster-rows feature in weasel first.
- **[maintainer] Scour questions on the playground and the engine, waiting on names** (raised
  2026-12-06; rule each with `skulkr scour rule <area> <id> fix|dismiss --why "…"`):
  - `core.types.voice` D4 (decided 2026-12-08: add it; name to choose): on a nested span, one
    `priority` field sets both how firmly its own budget holds and how firmly it holds against its
    parent's. Split it into two fields; the new public field needs a name.
  - `site.src.live.examples.blend-modes` D7 (decided 2026-12-08: add it; name to choose): the CPU
    white-balance path rounds to 8 bits before dividing, so a channel can differ from WebGPU by one
    step. Add an engine function that lays a color over an unrounded one; it needs a name.
- **[agent] An explainer's boomerang plays back by host time, not the mix's clock** (2026-12-11,
  seen ruling `site.src.explainers.kit.Explainer` D54): on the way back,
  `site/src/explainers/kit/playhead.ts` `sync` seeks the mix each frame by the frame timestamp's
  gap, so the reverse leg keeps its own time. Check it against CLAUDE.md "Demos run on blits": if
  the engine can run a mix backward, play the way back on its `rate`; if not, say why in a comment.
- **[maintainer] Should companion factories refuse a mix whose subject type can't hold their
  subject?** (raised 2026-12-11) `tone` D26 and `quarks` D21: `wire` casts a `Sound` or an
  `Emitter` to the mix's subject type, so a mix typed for other subjects accepts one and a patch
  reading their fields throws. Recommended: constrain the subject type so it fails to typecheck,
  in the next batched release. Rule both with `skulkr scour rule` once answered.

The goal is to offer everything in blits it feasibly can (2026-10-09); the README lists what is
built and what is deliberately not offered.

- **[agent] Let a dot move beyond its grid place** (decided 2026-12-08): an optional, capped
  `place?: Expr` on `Composition`, checked in `load`. The Player writes `xy` and calls `moved()`
  before each sync and seek, and the stage draws place plus `offset`.
- **[agent] Record level moves** (decided 2026-12-08): an optional, capped `moves` field on `Level`,
  and a record switch on the transport, one undo step per drag. The Player sets levels from the
  moves before each sync.
- **[agent] Build a booker with its own clock, and link drags on group headers** (decided
  2026-12-08): `book.clock?: { rate }` with a "jump" button on the Events tab, and header lanes that
  take the clips' Alt-drag and write the group's `anchor`. Remove both lines from the README's "Not
  in this version".
- **[agent] Keep the debug panel's hold across a playground rebuild** (decided 2026-12-08): on
  `gone`, the panel agent remembers the held mix's name, rate, and hold, and adopts the first mix of
  that name registered before the next frame. Flip `apps/playground/test/panelHold.test.ts`. Ships
  in the panel's lockstep release.
- **[waiting] Three unnamed mixes on the playground's debug panel come from weasel** (seen
  2026-11-21): their channels are `pose`, `alpha`, `path` and `data`, a weasel UI kit's, not the
  playground's. Weasel's own mixes need a name, or `close()`, to keep off a host's panel.

- **[agent] The playground smoke's "owner fade" and "marks and hits" scenes draw nothing on CI
  some runs** (2026-12-11): the Smoke workflow failed on `86a07f597`, `4b1416ad0`, `640e84f80` and
  `a0ec9ebb0` but passed on `a47328162` between them, with "desk drew nothing", "timing drew
  nothing" and "read back and ahead panel missing" (`apps/playground/scripts/smoke.mjs`). Find
  whether a scene draws late or the smoke reads too early, and make it reliable.

## Companions

- **[agent] blits-quarks: move magicsmoke off `drive`'s `carry: 'float'`** (decided 2026-12-08):
  `carry: 'float'` stays, but magicsmoke switches to the exact default, which matched it byte for
  byte over 1,200 frames. Run magicsmoke's suite and bench against the link on the fleet.
- **[agent] blits-tone: settle a spring, glide, or fling at a time it names** (decided 2026-12-08):
  `shapeOf` in `trace-plan.ts` plans a law motion with no pending change as stretches, with the
  closed form minus the line as their bend. Drop spring, glide, and fling from the tone README's
  grid limit.
- **[maintainer] `apps/fireworks` has never been listened to.** Its limiter landed in `95024087`;
  listen once, then close this.
- **[waiting] `node-web-audio-api` frees a channel's samples under a live array**
  (ircam-ismm/node-web-audio-api issue 80); `packages/tone/test/render.ts` copies them until fixed.
- **[agent] blits-rapier: a kinematic goal's weight only switches it on or off**; crossfading
  goals needs a core channel that blends rest-less values. A seek's catch-up steps read a log the
  world keeps itself, which can go if blits ever replays recorded host input.
- **[agent] The DevTools extension stays unpacked** (decided 2026-12-08). `page.ts` warns "page
  runs a newer blits; rebuild the extension" when it sees a newer `watch/N` key than its own. Add
  the DevTools rebuild to the panel-lockstep release steps.

## Site and diagrams

- **[agent] The logo draws 30 frames a second while it stands still** (2026-12-11,
  `bench/runs/2026-12-11-site-spin-*.json`): off Home, `playLogo` (`site/src/live/logo.ts`) draws
  every frame until 30 s without input, though for most of a standing scene nothing moves (each
  4 s hue holds for its first 2.8 s). Each frame folds the whole sign on the CPU in blinken's
  `pullChannels`, 20–100 ms a frame on the dev server under load, so it is most of the site's
  frame time on every page. Sleeping until the next change can't be done from the site today:
  blinken takes a frame gap over 250 ms as the page coming back and rebases its own mix, so a
  timed sleep comes back to the same moment. A fix picks one: (a) the logo plays on a transport
  of its own, which blinken leaves alone, and sleeps until the next hue sweep or scene; (b) blinken
  gains a way to sleep a marquee until its next change.
- **[agent] A playing explainer re-renders React every frame** (2026-12-11): `Explainer.tsx` sets
  `t` and `frame` state on each animation frame, so the whole explainer, its ledger, timeline and
  control panel, renders 60 times a second, though only the canvas, the ledger's numbers, and the
  playhead move. The canvas could draw from the frame loop directly, and the ledger and timeline
  take the frame from a store they subscribe to.

- **[maintainer] A theme change rebuilds the logo's mix mid-score, so scrubbing Home back past it
  loses the logo's hue** (2026-12-11, `site.src.explainers.Home` D32): `playLogo`
  (`site/src/live/logo.ts`) destroys the sign and makes a new one when `prefers-color-scheme`
  changes, because blinken fixes a marquee's housing when it is made. Under Home, the new mix joins
  the shared transport at the current time, so a seek to before that join finds it off the transport
  (`transport.has` false) and the logo stops following Tint. A fix picks one: (a) blinken changes a
  marquee's housing in place, so a theme change keeps the mix (a blinken release); (b) the logo
  notices `!transport.has(m)` after a seek and rebuilds itself at the new position.
- **[maintainer] Releasing a debugger hold syncs one frame on stale host input** (2026-12-11,
  `site.src.explainers.kit.player` D60): under a panel hold, `Player.sync` and `Player.step`
  (`site/src/explainers/kit/player.ts`) skip `scene.beforeSync`, since writing input would put a
  call on the tape being inspected. On the frame the hold lets go, the mix syncs on the previous
  input and the new one is written after, so Signal's slew and gate lag a frame while `record`
  reports the new input. A fix decides how the player learns before syncing that the frame will
  play: (a) a public engine or panel query for hold state; (b) after a late write, sync again at the
  same timestamp, confirming a zero-dt sync re-samples signals; (c) record the input in effect at
  the sync. Settle with it what `record` reports on that frame.
- **[maintainer] The Time explainer's twin keeps its own clock** (2026-12-11,
  `site.src.explainers.kit.scene` D20, D29): `Explainer.tsx` syncs the twin's `Playhead` with the
  same browser timestamp as the main one, so when the panel changes the main mix's rate or holds it,
  the twin plays on and shows a different moment of the hidden-tab gap. The twin can't share the
  main mix's `transport()`: a transport rebase moves both, and the "with rebase()" half is the
  point. A fix picks one: (a) the twin follows the main mix's score time with `twin.seek(head.t)`,
  undoing 084df5b8c's live sync; (b) the twin keeps a live clock that copies the main mix's `rate`
  and skips its sync on any frame the main playhead didn't move.

- **[agent] Keep focus-settle fades off the tape** (2026-12-11, `site.src.live.guides.three` D125):
  `fadeToRest` (`site/src/live/settle.ts`) fades voices through handle writes, which the tape records
  like a reader's edit. A branch made inside a recorded settle fade (seek into it, then click) cuts
  off the recorded rise, and the demo's voices fade out for good; the React stage's `BreatheSwitch`
  also reads the replayed fade as "stopped". A fix decides how a settle rests a mix without taped
  voice writes (a mix-level gain the loop owns, a settle that skips recording, or rising any
  settle-faded voice on a branch) and how the switch then tells its own stop from a settle.
- **[agent] Give the site's logo mix history, so the panel can seek it** (2026-12-07, `site.src.live`
  D8, guided fix 28): the ruling adds `history` to `MarqueeOptions` upstream in blinken
  (`~/src/blinken`), then bumps the site's `@msb235/blinken` pin. The panel lists `logo` as "no history" on every page.
- **[agent] The three.js guide listing's `stop()` leaves the field's mix open** (2026-12-07): the
  field listing's mix `f` isn't exported, so `stop()` closes only the meshes' mix.

- **[agent] Let explainer source import `@brand/*` and `@pg/*`** (decided 2026-12-08):
  `sourceFiles` resolves those two through the site tsconfig's paths and throws on any other
  specifier that isn't a package. Widen `Source.astro`'s glob and GitHub links to match, and replace
  HANDOFF's trap about explainer imports with that check.
- **[agent] List every public consumer on the built-on page** (decided 2026-12-08): add blinken to
  the Libraries table and an Apps table with wod in `site/src/pages/built-on.mdx`, and fix the
  README's stale "v1.4.0" status.
- **[agent] Shape channel nodes by their fold rule** (decided 2026-12-08, unparked): one
  `registerOutline` per fold rule (`blits:sum`, `mul`, `max`, `min`, `last`, `angle`), each with a
  `path` and `detail` ported from `spikes/fold-shapes/shapes.mjs`, registered in the playground's
  FlowDiagram. Then delete the spike.
- **[waiting] weasel gaps the site and playground work around** (rechecked on 1.18.0,
  2026-11-08): no per-row layout in labkit's `ControlPanel`, no accessible name apart from a leaf's
  label, `.clearable()` takes only a fixed placeholder, `DiagramView` never reports its first
  layout, no file picker, no editable code pane, no `aria-expanded` on `Button`, the `Transport`
  loop switch drawn as a `⟲` character.
