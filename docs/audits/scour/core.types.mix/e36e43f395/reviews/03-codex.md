## Trace exactness requirements rule out shapes the implementation can fit
- where: src/types/mix.ts:323 (Mix.trace)
- scenario: Trace a triangle wave on a sum channel at unit rate. The planner recognizes waves and emits their linear breakpoints, but the public contract says exact traces require keys or a tween. The same contract excludes moving fades and forward ramps, which the planner can model, and says four overlapping bends are the limit where the fitter accepts eight.
- evidence: read
- severity: low
- size: function
- cause: stale exactness criteria
- confidence: sure

## An exact trace can omit a jump at the end of its window
- where: src/types/trace.ts:47 (Run.exact)
- scenario: Trace a sum channel with a two-step key easing through the timestamp of its midpoint jump, using that timestamp as `to`. The planner excludes the endpoint from its interior knots and the exact linear path extrapolates from two samples before the jump. The returned last value is the left-hand value even though probing at `to` gives the post-jump value, and the run claims exactness.
- evidence: read
- severity: medium
- fix: src/engine/trace/trace.ts
- size: function
- cause: exact path omits endpoint samples
- confidence: sure

## Approximate trace points need not be one grid interval apart
- where: src/types/trace.ts:48 (Run.exact)
- scenario: Trace a function patch over 12 ms using the default 5 ms grid. The implementation emits times 0, 5, 10 and 12 relative to the start. The advertised spacing is 5 ms for every point pair, but the last pair is 2 ms apart. Known interior knots can also split a grid interval.
- evidence: read
- severity: low
- size: line
- cause: grid spacing described as uniform
- confidence: sure

## A negative rate on a sleeping mix throws during sync instead of assignment
- where: src/types/mix.ts:222 (Mix.rate)
- scenario: Sync an empty standalone mix without history and read `inert` as true. Assign `rate = -1`. The assignment succeeds and the getter reports -1 because the sleep path queues the write before validating reverse playback. The next sync advances the frame and then throws while applying the queued rate. The assignment should reject the unsupported rate before changing what the host sees.
- evidence: read
- severity: medium
- fix: src/engine/time/transport/transport.ts
- size: function
- cause: sleep deferral precedes reverse-rate validation
- confidence: sure

## A decreasing host timestamp silently rebases the clock
- where: src/types/mix.ts:211 (Mix.sync)
- scenario: Call `sync(100)` and then `sync(90)` without `rebase()`. The transport explicitly treats the lower timestamp as rebasing. A host following the documented contract expects a throw and cannot catch the clock reset using that contract.
- evidence: read
- severity: medium
- size: line
- cause: documented rejection differs from clock behavior
- confidence: sure

## A finite horizon can describe a range that seek always refuses
- where: src/types/mix.ts:367 (Mix.horizon)
- scenario: Make a mix with `history: { ms: 1000 }` and no tape, and sync it. The horizon is computed from the retained frames and can be finite, but seeking to the current time still throws because there is no tape. The documentation promises that a seek at or beyond the horizon lands.
- evidence: read
- severity: low
- size: line
- cause: retained history range described as unconditional seekability
- confidence: sure

## Drop retains an object subject in the last pull buffer
- where: src/types/mix.ts:490 (Mix.drop)
- scenario: Pull a pose for an object, call `drop(object)`, release the host's references, and keep the mix alive without calling pull again. Drop unlinks the subject's chain but leaves the object in the mix's remembered pull list, so the dropped object remains strongly reachable despite the drop contract.
- evidence: read
- severity: medium
- fix: src/engine/voice/drop.ts, src/engine/lanes/pull/pull.ts
- size: function
- cause: pull cache invalidated without releasing its subject
- confidence: sure

## Pull rejects a custom rest-less channel holding a numeric tuple
- where: src/types/mix.ts:283 (Mix.pull)
- scenario: Use a custom rest-less channel whose pose value is `[number, number]`. Probe returns the pair and the column type allows a Float64Array for it. Pull still assumes one element per subject because the custom channel has neither a rest nor an internally registered width. Even a buffer with two places per subject throws when writing the pair.
- evidence: read
- severity: medium
- fix: src/types/channel.ts, src/engine/fold/channels.ts, src/engine/lanes/pull/pull.ts
- size: design
- cause: custom rest-less arrays have no width metadata
- confidence: sure

## In-place fold can mutate a nested array rest
- where: src/types/channel.ts:33 (Channel.fold)
- scenario: Define a custom channel with rest `[[0, 0], [0, 0]]`, a scale, and a fold that changes one inner coordinate in place. Without a custom copy, the mix copies the outer array with spread and passes an accumulator whose inner arrays still alias the rest. Probing one subject then changes the starting value for later probes.
- evidence: read
- severity: medium
- fix: src/engine/mix/debug/clone.ts, src/engine/voice/cue.ts
- size: function
- cause: shallow copy of an in-place fold accumulator
- confidence: sure

## Trace rejects a numeric channel key admitted by its public type
- where: src/types/trace.ts:65 (NumberChannel)
- scenario: Use a sum kit with a numeric property key such as `0`. Calling `trace.of(subject, 0)` type-checks, but throws that the mix has no channel 0. The mix indexes the key as the string "0" from Object.keys, and trace casts the argument without converting it.
- evidence: read
- severity: low
- fix: src/engine/trace/trace.ts
- size: line
- cause: runtime lookup skips property-key normalization
- confidence: sure

## Exact traces erase small jumps inside the window
- where: src/types/trace.ts:47 (Run.exact)
- scenario: Trace a steps-eased sum channel whose contribution jumps from 0 to 0.0000005 inside the window. The planner finds the breakpoint and the neighboring stretches supply different values at the same time, but the trace coalesces them under its 0.000001 tolerance. The output connects the previous point to the post-jump value as a slope and still reports exact.
- evidence: read
- severity: low
- fix: src/engine/trace/trace.ts
- size: function
- cause: jump deduplication uses a value tolerance
- confidence: sure

## Dropping a mix leaves its future bookings scheduled
- where: src/types/transport.ts:117 (Transport.drop)
- scenario: A transport mix books a future sound from one of its marks. Drop it before the scheduled time. Drop removes the mix from the membership list, so later transport syncs no longer service its booker, but it never cancels the pending reservation. The sound can still play for the dropped mix.
- evidence: read
- severity: medium
- fix: src/engine/time/transport/transport.ts, src/engine/time/transport/book.ts
- size: function
- cause: member removal bypasses booker cleanup
- confidence: sure

## Files read

src/types/channel.ts
src/types/mix.ts
src/types/trace.ts
src/types/transport.ts

<!-- done: 12 findings, files read: 4 -->
