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

- **[maintainer] What should GPU readback return for an oversized destination?** (2026-12-07,
  `core.gpu.side` D11, guided fix 35): `GpuSide.read` promises to return the supplied array if it
  fits, while `GpuRead.values` promises the exact result length. The implementation and tests
  return a truncated view. Confirm whether to document that view or return the supplied array.

- **[maintainer] A mix can't start off the debug list** (2026-12-07, `site.src.explainers.kit.scene`
  D24): `mix()` always registers it (`made` → `register` in `src/engine/mix/mixer.ts`), so a scratch
  mix an explainer makes shows in the panel. Fixing it takes a new `MixOptions` field.
- **[maintainer] A debugger hold never fires `Mix.onWake`** (2026-12-07, found by guided fix 5):
  `hold()` calls `transport.woke()`, not `mix.wake()`, so a page learns it is held only when a sync
  leaves the clock unmoved, and an event due on the first held frame can run early. The explainer
  player's `onWoken` and play-on-wake describe a case that never fires.
- **[maintainer] Is "drag, then snap back" a supported use of `fling` with a spring?** (2026-12-07,
  `core.fling` D11): a press can't stop a spring, so a held spring drifts back toward its target
  while the pointer sits still. Narrow `fling` to glides in its types and docs, retarget a spring to
  where it's held on press (losing its old target), or document that it keeps pulling?
- **[maintainer] Under a debugger hold, which time do host timestamps report?** (2026-12-07,
  `core.mix.debug.tap` D7): `mix.timestamp`, the transport's `timestamp`, and marked or booked host
  times could report the real last sync (as the docs say; the transport then keeps and translates two
  clocks) or the frozen time the hold drives (keeps the hold out of history; a doc line on `Hold`).
- **[maintainer] Should every probe stamp rest, so `atRest` can answer for earlier probes?**
  (2026-12-07, `core.mix.signals.signals` D7, guided fix 18): probes stamp only once `restStamps`
  exists, so a frame's first `atRest` can't answer for a probe made before it. Stamping always costs a
  store write and a rest check on every probe, even for mixes that never call `atRest`; the other
  option narrows the documented promise.
- **[maintainer] Should `book` refuse an `ahead` that isn't finite?** (2026-12-07,
  `core.time.transport.book` D17, guided fix 19): with `ahead: Infinity` and a voice that loops
  forever, the booking scan never ends. Refusing a non-finite `ahead` throws for today's working case
  (`ahead: Infinity` with finite voices); the alternative skips endless voices when the window has no end.
- **[agent] A mix without history keeps every clock change back to its oldest live voice's start**
  (2026-12-07, `core.time.transport.book` D8, guided fix 19): a voice that loops forever while the
  rate changes every frame keeps that list growing, so D8's memory bound holds only for finite voices.
- **[maintainer] Should blits refuse a blend under a span that plays its children in sequence?**
  (2026-12-07, `apps.playground.blits.groupEdits` D12): `checkPatchChild` accepts blend members as a
  span's children, and a `queue` span plays them one after another, so the blend never mixes. Options:
  give a blend's members one shared slot in a span (changes span layout), refuse it in the engine, or
  refuse it only in the playground.
- **[maintainer] Should the `blend:` role prefix be reserved?** (2026-12-07,
  `apps.playground.blits.groupEdits` D13): `mix.blend` names its members' role `blend:<n>` in the
  namespace authors write roles in, so an authored role "blend:1" silently joins a blend. Reserve the
  prefix and refuse it at cue (breaks such roles), or make generated roles uncollidable (a non-string
  key, which changes what the panel and `describe` show)?
- **[maintainer] Must a restoring driver's `output()` be right straight after a seek, before the next
  `frame()`?** (2026-12-07, `core.mix.debug` D51, guided fix 22): nothing documents it; `frame()` is
  described only as what the host calls after each sync. Checking for it in `checkDriver` tightens a
  public contract and fails the passing driver in "passes a driver whose frame work reads what its
  taped call set", whose output updates only in `frame()`.
- **[maintainer] How does a step after a pending rebase settle that rebase?** (2026-12-07,
  `core.mix.debug` D15, guided fix 22): under a tape, the rebase's sync moves the transport's host-time
  cursor on by `held`, and `paced().hold` keeps the clock still for the next frame number. Settling it
  without a frame changes `Transport.syncAt` (and `transport.ts`, at 699 lines, needs splitting
  first); the lighter option settles it when the hold is taken, which starts one frame at hold time.
- **[maintainer] Should a step that replays a recorded rate change land exactly?** (2026-12-07,
  `core.mix.debug` D6, guided fix 22): the step computes its end at the old rate and overshoots.
  Landing exactly means stopping at each recorded rate change on the tape (`replay`/`hostAhead`);
  the alternative accepts the overshoot and documents it.
- **[maintainer] In a strict read of the frame where a mix was dropped before the read, does
  `of(dropped)` throw or read the mix?** (2026-12-07, `core.history.tape` D36, guided fix 23): the fix
  (backed out in e4bcfe7b) fails "reads back a mix dropped after the time read, as a seek there puts it
  back" in `test/engine/time/transport/transport.test.ts`, which reads `project(350).of(orbs)` for a mix
  dropped in that frame before anything read it.
- **[agent] An anchor after a departed owner's child lands later under history** (2026-12-07,
  found by guided fix 29): `{ after: { score: 'music', name: 'beat' }, by: 1000 }` to a child that
  ended at 50 after its owner left answers 1050 without history but 1200 with it. The departed
  tests in `test/engine/voice/gone/` assert only the no-history case.
- **[agent] Two within-frame change ordinals** (2026-12-07, `core.voice.gone` D10, guided fix 29):
  `change()` now numbers each change in its frame, per patch, for `same` to compare, because
  `core.history.unpage` D14's ordinal wasn't on that branch. Fold them into one when both are on `main`.
- **[maintainer] From when does an untimed change on an unstamped subject count?** (2026-12-07,
  `core.motion.laws` D16, guided fix 27): the ruling said from the read's own time, but `mix.trace`
  reads many times and needs one shared time; that fix broke "a tween > plays its stretches exactly"
  in `packages/tone/test/curves.test.ts` and was backed out (17ffe1e9). Counting from the mix time
  it was made, as now, breaks a staggered voice, whose voice time differs. Convert `made` into the
  subject's voice time, or say how a trace stamps a change?
- **[maintainer] Does `core.history.tape` D10 happen?** (2026-12-07, guided fix 23): the fixer
  couldn't reproduce it. Rate 0, then a fade at rest, then a handle seek in a second paused frame
  projected the same as live without the ruled stop-at-each-paused-frame change, so it wasn't made.
  Ruling it needs a scenario where the second frame's call reaches the tape.
- **[maintainer] May a blend's `by` read member state?** (2026-12-07, `apps.playground.blits.kit`
  D5): the engine reads `by` with the setting of whichever member asks first, so even the full mix
  depends on order, and a solo can't reproduce it. Document that `by` must not read member state, or
  have the engine always read it as member 0 and say so?
- **[maintainer] May an owned voice's start mark fall before its owner opens?** (2026-12-07,
  `core.time.resolve` D23 and D32, guided fix 12): keeping it at or after the owner's opening breaks
  `test/span-floors.test.ts` "starts before its span began where its floor says", which requires a
  span child to start before its span. Relatedly, should a sibling of a child placed before its
  owner's `seek` start when the owner opens, or keep waiting as `resolve`'s comment says?
- **[maintainer] Should `mix.blend`'s refusal name the member it refused?** (2026-12-07,
  `apps.playground.blits.cueGroups` D5, guided fix 14): the error doesn't say which, so the
  playground can't mark it. Name it in the message, or attach its index to the error?
- **[maintainer] May a show's kind give its voice a `score`?** (2026-12-07, `core.index` D23, guided
  fix 13): a bare anchor matches only voices in the asker's own score, and no query form means "same
  owner, any score", so rewriting it to `{ name, score }` would search the whole transport instead of
  the show's own cues. Either `play` refuses a kind-supplied score, or a new query form is added.
- **[maintainer] A paused transport's tape keeps the calls of held frames that expired**
  (2026-12-07, `core.time.transport.transport` D26, guided fix 8): a seek back to the frame before
  the pause replays every call made during it, so pruning them would replay a different state. The
  only correct fix raises the history floor, and `horizon` with it, to the held mix time once held
  frames expire, which moves what a seek can reach. Should it?
- **[agent] A debug snapshot of an exotic pose still runs its getters twice** (2026-12-07,
  `core.mix.debug` D22, guided fix 7): the debug clone copies plain, `Date` and typed-array values
  itself, but a pose holding a `Map`, `Set`, class instance or nesting past two levels still goes to
  `structuredClone(v)`, which reads every getter again.

- **[maintainer] A span with `freeze: 'after'` never resolves its `played`** (2026-12-07, found by
  guided fix 4): each child's `played` resolves true, the span's stays pending. Bug, or does a frozen
  span count as never finished? The in-order guide listing waits on each line's `played` meanwhile.

- **[agent] A spring on a vec with a quat member costs 3.2× a plain vec** (2026-12-02; re-measured
  2026-12-03). At 10,000 subjects on teitou, `vec([sum(), sum(), quat(), sum(), angle(), sum()])`
  takes 2.29 ms a frame under a spring each against 0.72 for nine sums; keys are within 3× since
  the vec folds on a lane in place (0.52 against 0.19, `bench/runs/2026-12-03-vec-foldat/`). The
  spring solves it in `memberspace.ts` member by member, each plain stretch through its own
  `closed`, so the shared time terms (`prepare`) are worked out once a stretch, and each part is
  copied through scratch. `bench/axis-vec.mjs --modes plain,quat --scenes springs` measures it.
  Closes when the quat mode is within 3× all sums under springs too.

- **[maintainer] Say what range an angle axis answers in** (2026-12-01). A tween on `vec([angle(),
  sum()])` from 0.75 turn to 0 can answer its midpoint as −0.125 turn rather than 0.875: the same
  heading, a whole turn off (weasel `packages/animator/src/engine/codec.angles.test.ts`, which
  normalizes before comparing). `channels.ts` promises only that each value is taken the short way
  round, so this is no breach, but a host comparing or displaying the number has to wrap it itself.
  Needs a ruling: answer within `[0, turn)`, or document that an angle is unwrapped from where it
  started. Closes on the ruling and the doc line (and the wrap, if that is the ruling).

- **[maintainer] A seek that re-evaluates rather than restores** (2026-11-26): history under a mix
  grows with the run, so seeking anywhere in an endless or looping run's past needs unbounded
  records (or a `store`, which bounds memory but not the store). A mix whose voices keep no step
  state could instead be seeked by reading it at the target time, as `project` already reads mixes
  without history, reaching back only to the last host call. Needs a ruling on whether blits takes
  a seek with that limit. No consumer waits on it: weasel's clock bounds its history with a finite
  `ms` instead (2026-11-26). Closes on the ruling, or when such a seek ships.
- **[agent] Move the five timeline libraries onto `@msb235/blits/show`** (2026-11-25), in this order:
  x-xstitch and x-pcb, then beamos, then blinken, then klieg, which first moves its slot crossfade onto
  `mix.arc`. `docs/show.md` has each one's schema as a show and what doesn't fit. The subpath shipped in
  1.5.3. x-xstitch moved 2026-12-03 (`6a43955` there). x-pcb's lab edits layers (`ShowPanel.tsx`)
  and writes the show into its links (`hash.ts`), so old links carrying `layers` need converting on
  read. Closes when each plays its timeline through `play`.
- **[maintainer] Keys on a vector channel travel a curve** (2026-11-25, for Lottie and SMIL motion in
  weasel): a `keys` patch on a `vec` channel lerps each component, so motion between keys is a straight line
  and easing shapes timing only. Lottie adds spatial tangents per key, constant-speed ("roving") keys and
  orientation along the path. Closes when a keys patch can take spatial tangents and a constant-speed
  option, or the owner rules the path belongs in the patch, not the keyframe.

- **[maintainer] A read ahead cannot see a resting frame it skips** (2026-11-23, replay fuzz
  programs 98, 630 and 717, the only programs of 1–1008 still failing on 2026-11-24; 98 is the
  only one of 1–600 failing on 2026-11-27, under "transport" and "transport and store", where it
  shrinks to a looping blend and a `fade({ at: 'rest' })` on one member):
  `fade({ at: 'rest' })` takes a subject out at the first frame its delta equals rest, and a looping
  keys patch rests at each pass start, so play takes it out only where a frame lands exactly there.
  A stepped `patch` does at its pass starts too (630, running back), and a `wave` at a zero
  mid-pass (717). A read ahead past that frame reads at known events and the time read, never at
  the frame, so it still shows the voice. Matching play needs the frames it will play, which a read
  ahead does not know; decide whether a read ahead should treat every pass start as a frame, or
  whether this stays a stated limit of the fuzz.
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
- **[maintainer] A probe of one role's blend alone** (2026-11-23), for rapier's hand-back: a held
  body is placed at its whole shown pose, so voices outside `sim.role` count twice once physics
  takes it back (`packages/rapier/README.md` says so, and a test pins it). Placing it at the role's
  blend needs a public read of one role, such as `probe(subject, out, { role })`; a public
  addition, so it ships in a minor.
- **[maintainer] A child still to start under an owner whose clock runs back: wait, or leave?**
  (2026-11-23) Today it waits, so an owner sought forward later still plays it
  (`test/place-edges.test.ts`, "a child cued into a span running back plays when the span is sought
  into it"), but the owner and mix then stay live for good and `inert` never reads true, though
  `marks` lists both as ended and `docs/schema.html` says the owner "leaves with its last child".
  Leaving fixes the sleep and loses the later seek. Reverted try: `b67c2209` (left where the
  owner's clock reached 0, once the owner had started). A middle way: leave, and let an owner
  seek or rate write that brings its clock back past the child's start revive it.
- **[maintainer] Public renames the 2026-11-09 audit asked about:** `timestamp` on mix-clock
  fields (`Setting`, `Sent`, `Projection`); `Mix.played` (a number) beside `Handle.played` (a
  Promise); glide's `ms` (a time constant) beside tween's (a duration); `lag`'s `floor` beside the
  motions' `settle`; `SpanSpec.share` beside the `share` signal; `SpanSpec.priority` meaning two
  things on a nested span; `blendMode()` returning CSS names; `Ticker.now()` a method where every
  other `now` is a property; `Ticker.hold()` returning a function where `Watched.hold()` returns a
  `Hold`; the teardown verbs (tone's `cancel`, the panel's `dispose`, quarks' driver with none);
  rapier's `Body.drop`/`Body.drive` against quarks' and tone's; the panel's `Source` and `wire`
  colliding with quarks'.
- **[maintainer] A staggered subject that finished its passes: does it show its last frame while
  its voice waits for the others?** Forward it does (staggers 0 and 200 on a 100 ms pass show the
  first subject's last frame from 100 to 300); backward the mirror case shows nothing ("waits for a
  subject staggered ahead of it" in `test/values/motion/backward.test.ts`). Either hold both ways, or show
  nothing both ways, which would snap each subject of a staggered entrance back as it finishes.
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
- **[maintainer] A ticker has no single teardown** (filed 2026-11-15 from automated review).
  `ticker()` (`src/engine/time/transport/ticker.ts`) gives a remover per `add`, `after` and `hold`, and `stop()` only
  cancels the waiting frame: every mix's `onWake` subscription stays, so a mix waking restarts the
  loop. A component that unmounts has to collect every remover itself. And `add` of a mix already
  held shares the one registration, so either caller's remover takes it away from both. Wanted: an
  idempotent `dispose()` that cancels the frame and drops every subscription, or a scoped owner
  that collects removers, and a call on whether a second `add` counts. Either is a public addition,
  so it ships in a minor.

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

- **[maintainer] What should `gpuOf` return after its mix closes?** (2026-12-07,
  `core.gpu.webgpu` D19, guided fix 61): the public test requires a fresh lookup to throw.
  A side obtained before close remains readable and resolves to `null`. Confirm whether to
  document the throw on lookup or keep the closed side available through `gpuOf`.

- **[agent] A channel a new stock kind or a staggered shader patch writes is null while its
  kernel compiles.** A compiled kernel stands in for everything else (`src/gpu/stand-in.ts`), and a
  shader patch playing at one time for every subject folds from its `at`; a staggered one would need
  each subject's time worked out on the CPU, and `at` sees no `lag`.
- **[agent] Lifting "it is parting from subjects"** needs the kernel told which subjects a voice
  faded out of, apart from `Answer.reach`.
- **[maintainer] Every subject count compiles a kernel of its own, and none is let go**
  (2026-11-23, read, not measured): `Kernels.choose` keys a kernel by the count, since each
  output's offset in the kernel is its axes times the count, and a stand-in must have the same
  count, so a host whose list grows a little each frame gets null channels until each new kernel
  compiles, while `built` and `compiledOnes` keep every one until `close()`. Taking offsets from
  `frame.y`, which already holds the count, would drop it from the key; or decide that a changing
  count is not a case the engine serves, and evict kernels of other counts.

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
- **[maintainer] Scour questions on the playground and the engine, waiting on rulings** (raised
  2026-12-06; rule each with `skulkr scour rule <area> <id> fix|dismiss --why "…"`):
  - `apps.playground.blits.compile` D18: a read-only score build lists itself in the debug panel. Should
    `MixOptions` gain a public option to stay off it (the playground calls it `listed`), and named what?
  - `apps.playground.blits.player` D21: blits can't loop a whole score (an owner throws on `loop`; a
    transport has no loop). Should a transport get a loop, retiring `Player.lap`, or is a host seek plus a
    rate write the accepted way, which dismisses this?
  - `apps.playground.blits.presets.index` D5 and D8: the logo preset's rainbow switches on at any hover
    weight under the default replace color rule, as the site's logo does, and its halo lacks the site's
    60° hue turn, which would need averaged colors to fall off with distance. Fade by averaging, or
    switch at once like the site?
  - `apps.playground.blits.score` D26: Score and Timing draw from the saved composition, so a live
    "announce now" from the Events panel never wins a name there. Redraw from live announcements, or is
    a picture of the saved composition intended?
  - `core.color.color` D4: a plain color's coverage can go negative under an easing that overshoots,
    and the renderer reads a negative value as the blend tag. Hold coverage at or above 0 (overshoot
    stops subtracting from the voices it folds with), or move the tag where coverage can't reach (the
    pose shape `toHex`, `css`, hosts, and the GPU path decode changes)?
  - `core` D1: `track<number[]>().velocity()` read before the first sample returns the number 0, since the
    track learns its width from its first sample (`fling` always samples first, so only direct `track`
    users see it). Document the scalar 0, add a `width` option so it answers a zero array, or throw?
  - `core.history.seek.restored` D13: a seek or read back undoes drops but not `mix.place` calls made after
    the moment, so a subject placed later keeps its index and position at a frame where it had none, and
    an `around` voice reading that frame finds it. Rewind `place` too, or are indices host bookkeeping
    that, like the values a host writes, a seek never rewinds?
  - `core.history.unpage` D13 and `core.types.voice` D1: when the clock pauses at one mix time for several frames and they all page
    out, a store keeping the documented `load` contract returns only the last, so seeking to the earlier
    ones always throws. Widen `load` to return every record at that time (stores written to the old
    wording fall short silently), add a load by frame number (new public API), or document that such
    frames can't be sought once paged?
  - `core.history.unpage` D15: with a history store, `marks()` keeps only the first and last mark of each
    name or tag in memory, so it silently skips the ones between until `prepare` loads that time. Throw
    `HistoryMiss` without `prepare` (as `seek` does), document that it lists what's loaded, or keep every
    mark listable?
  - `core.lanes.pull.pull` D7 and `core.types.mix` D15: an array channel with no declared width
    (`last<[number, number]>()`) gets width 1 and `pull` throws, though the `Columns` type accepts it.
    Infer the width from the first value, let `last()` take a width, or require `vec(n, last())` with a
    clear error?
  - `core.lanes.pull.pull` D16: the pull trail keeps the last two frames any pull ran in, not two readings
    per subject, so pulling A, then only B, then A again loses A's velocity for a retarget from
    `'current'`. Document the limit, or keep two readings per subject (a copy per subject on every pull;
    the whole-column copy was chosen for speed)?
  - `core.types.mix` D6: a probe's type promises a value on every channel, but a channel with no rest can
    be absent. Add `| undefined` to rest-less channels in the read types (correct code today becomes a type
    error), or document that hosts declare those fields optional in their pose type?
  - `core.types.place` D10, D14, and D20: should the cue types reject what `play` already refuses at
    runtime, with a clear error? That is an arc cue with no parts (D10), and a kind cue with both `length`
    and `end` (D14) or with `end` and `freeze: 'after'` (D20). Each needs `ArcCue`/`KindCue` to become a
    union, which breaks `extends ArcCue`/`KindCue` and building a cue field by field.
  - `core.time.place` D16: a voice's `out` anchored to a follower that starts at the same voice's `coast`
    is accepted on purpose (`CHANGELOG.md`, the cycle-check entry). With an offset, the coast vanishes
    once the follower is placed, and the follower keeps the old time. Keep accepting it and document that
    the follower keeps the time the coast last gave, or refuse it at cue (which also refuses the no-offset
    case you accepted)?
  - `core.types.voice` D4: on a nested span, one `priority` field sets both how firmly its own budget
    holds and how firmly it holds against its parent's. Split it into two fields (a new public field:
    what name?), or keep one?
  - `site.src.explainers.Home` D17 and `site.src.live.loop` D5, D15: the home page steers the logo's hue
    by seeking it to the home explainer's time every frame, a second clock the demo rules forbid. Keep the
    coupling with a shared `transport()` the logo's sign is remade onto (pausing or scrubbing the explainer
    still holds or scrubs the logo), or drop the steering so the logo's Tint voice runs on its own clock
    (the explainer no longer moves the logo)?
  - `rapier` D3: after a seek back, a replayed frame with no taped call reads the controls live and
    overwrites the recording, so live input (a keyboard) steers the world off its recorded path. Keep
    reading live input during replay (and say so in the README), or play the recorded samples until the
    host makes a call? D13 and D18, branch-aware sample storage, lean on the answer.
  - `site.src.live.examples.blend-modes` D7: the CPU white-balance path rounds to 8 bits before dividing,
    so a channel can differ from WebGPU by one step. Add an engine API to lay a color over an unrounded
    one, or accept one step as `toHex`'s precision?

The goal is to offer everything in blits it feasibly can (2026-10-09); the README lists what is
built and what is deliberately not offered.

- **[maintainer] Where a dot is beyond its grid place** (a per-subject position expression, a
  voice that moves the dot, or other). Decides whether `put` and author-written `within` signals
  are offered.
- **[maintainer] Recording level moves** as a composition field, so they save, share and undo.
- **[maintainer] A booker with its own clock, and link drags on group headers** — wanted or not.
- **[maintainer] The debug panel's hold ends at every playground rebuild**: an edit, or a seek
  back or lap by replay (2026-11-21). The Player closes its mixes and makes new ones with the same
  names; the panel's agent frees the hold as the held mix's `gone` arrives, and the panel shows it
  free while the score plays on at the transport's rate. Which mix the panel picks after is an accident
  of order: `pickOnly` picks whatever mix is alone on the page as the old ones close and the new
  ones register. Decide whether the agent carries the pick and the hold, at its rate, to a mix
  that replaces the held one under the same name. `apps/playground/test/panelHold.test.ts` pins
  today's behavior.
- **[waiting] Three unnamed mixes on the playground's debug panel come from weasel** (seen
  2026-11-21): their channels are `pose`, `alpha`, `path` and `data`, a weasel UI kit's, not the
  playground's. Weasel's own mixes need a name, or `close()`, to keep off a host's panel.

## Companions

- **[maintainer] How should Rapier learn the active tape branch at a fork?** (2026-12-07,
  `rapier.physics` D7, guided fix 55): two branches can begin with different drive changes at
  the same host timestamp. Rapier can see the next redo stamp, but after playback crosses the
  fork that stamp no longer identifies the branch just played. Should the tape expose the
  active branch identity or notify companions when a branch is switched?
- **[maintainer] Which physics steps should a seek replay after a capped frame?** (2026-12-07,
  `rapier.physics` D12, guided fix 55): restoring from a snapshot can apply a single frame's
  `maxDt` to a stretch that originally ran over several frames, skipping valid steps. Removing
  the cap for all replay can also reinstate steps dropped during a real stall. Should the
  engine retain the step ranges it actually executed so Rapier can reproduce both cases?

- **[maintainer] Should a pending handle whose cue a branch cut read `done`?** And go back to
  `pending` if `switchBranch` restores that branch. Scour defects fireworks D14 and D17 and rapier.frames D1 (`Authored.hold` drops a voice only once
  it reads `done`, so a cut cue's voice stays tracked) wait on it:
  with it, D17 needs no app change and D14 is one guard at `apps/fireworks/src/launch.ts:77`;
  without it, the app routes every host call through one helper and still misses the panel's.
  It changes `Handle.state`'s public meaning. Closes when ruled (`skulkr scour rule apps.fireworks D14 D17 …`).
- **[maintainer] blits-quarks: does `drive`'s `carry: 'float'` earn its place?** The exact
  default also matched magicsmoke byte for byte over 1,200 frames. magicsmoke links
  `file:../blits/packages/quarks` until a quarks release carries it; its typecheck, suite and bench
  have not run against the link.
- **[maintainer] blits-tone: should a spring, glide or fling settle at a time it names**, so
  `mix.trace` can bend them as it does fades instead of reading them on the grid?
- **[maintainer] `apps/fireworks` has never been listened to.** One bang peaks at 0.88 of full
  scale, so two at once may clip.
- **[waiting] `node-web-audio-api` frees a channel's samples under a live array**
  (ircam-ismm/node-web-audio-api issue 80); `packages/tone/test/render.ts` copies them until fixed.
- **[agent] blits-rapier: a kinematic goal's weight only switches it on or off**; crossfading
  goals needs a core channel that blends rest-less values. A seek's catch-up steps read a log the
  world keeps itself, which can go if blits ever replays recorded host input.
- **[maintainer] The DevTools extension** is not on the Chrome Web Store. Its `start.js` builds the
  registry and tape from its own bundled copies, so an engine changing either needs a rebuild or
  `watch/2`.

## Site and diagrams

- **[maintainer] Explainers sync their mixes on the kit's fixed frame steps, not the frame's
  timestamp** (2026-12-07, `site.src.explainers.kit.Explainer` D1, guided fix 11): the frame loop
  now calls `Playhead.sync(now)` with the full gap since the last frame, but the mix still steps
  in fixed frames because the kit's replay, `coursesOver`'s tracks, and the `syncing`/`probing`
  callbacks depend on them. Syncing at the raw timestamp would make playback drift from its own
  replay. Keep the fixed steps, or rework replay around raw time?
- **[agent] Give the site's logo mix history, so the panel can seek it** (2026-12-07, `site.src.live`
  D8, guided fix 28): the ruling adds `history` to `MarqueeOptions` upstream in blinken
  (`~/src/blinken`), then re-vendors bree. The panel lists `logo` as "no history" on every page.
- **[agent] The three.js guide listing's `stop()` leaves the field's mix open** (2026-12-07): the
  field listing's mix `f` isn't exported, so `stop()` closes only the meshes' mix.

- **[maintainer] light-board still schedules from the frame loop** (2026-11-21): "Run the show"
  cues each look as the frame loop finds fewer than two cued ahead (`while (running && ahead() < 2)
  next()` in `light-board.ts`), rather than from a voice. What is lit is read back from its voices
  (2026-11-23), so a panel seek back shows the right look; moving the cueing onto voices too is a
  redesign.
- **[maintainer] Two explainer files import from outside `site/src/explainers`** (2026-11-23):
  `hues.ts` takes `logoHues` from `@brand/hues.js`, and `kit/Timeline.tsx` takes the track drawing
  from `@pg/widgets/ScoreLanes/track`, though HANDOFF's Traps say explainer source may import only
  from under `site/src/explainers`. Both predate that line, nothing in the repo enforces it, and the
  site builds. Decide whether the rule still holds; if it does, one route is a lint rule
  (`noRestrictedImports` scoped to the folder) and moving the two shared pieces under it.
- **[maintainer] Should the built-on page's Libraries table list every consumer?** It names
  klieg, magicsmoke, weasel and agnew; the README's status names nine. Which are public decides it.
- **[maintainer] CI never runs `test:gpu`.** It needs real WebGPU, which GitHub's hosted runners
  don't have; it would take a self-hosted runner with a GPU. The other smoke tests run in
  `smoke.yml`.
- **[maintainer] Channel nodes shaped by their fold rule** (parked 2026-11-05). The outline is the
  region the rule sweeps: `sum` leans, `mul` and `min` lower the top, `max` raises the bottom,
  `last` narrows to a funnel. `node spikes/fold-shapes/shapes.mjs > shapes.svg` draws the sketch;
  the inner lines need weasel to take `detail` beside a `Path` outline.
- **[waiting] weasel gaps the site and playground work around** (rechecked on 1.18.0,
  2026-11-08): no per-row layout in labkit's `ControlPanel`, no accessible name apart from a leaf's
  label, `.clearable()` takes only a fixed placeholder, `DiagramView` never reports its first
  layout, no file picker, no editable code pane, no `aria-expanded` on `Button`, the `Transport`
  loop switch drawn as a `⟲` character.
