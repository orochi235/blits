## A new vector track returns a scalar before its first sample
- where: src/fling.ts:78 (track.velocity)
- scenario: Call track<number[]>().velocity() before adding a sample. It returns the number 0, so destructuring the advertised array throws. This also affects tuple tracks.
- evidence: read
- severity: medium
- size: design
- cause: initial shape is hard-coded to scalar
- confidence: sure

## A change in sample width makes the velocity NaN
- where: src/fling.ts:70 (track.velocity)
- scenario: Add [0] at 0 ms and [1, 2] at 10 ms to a track<number[]>(). The second axis reads undefined from the first sample and returns NaN. The interface only requires chronological samples and accepts both arrays. An incompatible sample should be rejected or start a new window.
- evidence: read
- severity: low
- size: function
- cause: latest width applied to all prior samples
- confidence: sure

## Identical timestamps can grow the sample buffer indefinitely
- where: src/fling.ts:51 (track.add)
- scenario: A source with rounded timestamps can call add repeatedly within the same tick. A source using a fixed replay timestamp can do this indefinitely. Every call stores another sample because the age stays zero, so neither retained memory nor velocity computation is bounded for these time-ordered inputs.
- evidence: read
- severity: low
- size: function
- cause: age-only retention
- confidence: sure

## A vector glide gets scalar commands with the default axis
- where: src/fling.ts:175 (fling)
- scenario: Pass a two-axis glide starting at [10, 20] and omit axis or specify y. The call type-checks, but pointerdown passes scalar 0 to push and scalar 10 to set. Those commands have the wrong axis count for the patch. The option and value shape should agree or be rejected before starting the drag.
- evidence: read
- severity: medium
- size: design
- cause: axis option alone determines command shape
- confidence: sure

## Release movement at a hard edge can be mistaken for stillness
- where: src/fling.ts:211 (fling.up)
- scenario: With give 0, move a bounded subject from 50 to the upper edge at 100 in 20 ms, then release at 30 ms farther beyond that edge. The held value remains 100, so the release contributes no sample and the old 2500 units/s is pushed. The displayed subject moved 0 from the last move to release, so that interval belongs in the velocity fit. This can send a spring-edged glide visibly past the edge.
- evidence: read
- severity: medium
- size: function
- cause: held position used as a proxy for pointer movement
- confidence: sure

## Teardown during an overscrolled drag leaves the subject held outside its bounds
- where: src/fling.ts:229 (fling teardown)
- scenario: Drag a spring-edged glide past its limit and tear down the binding before releasing, for example when disabling a drag interaction. The listeners disappear, but the last set keeps the glide outside indefinitely. Canceling the active drag with a zero push would let it settle.
- evidence: read
- severity: medium
- size: function
- cause: teardown skips active drag cancellation
- confidence: sure

## An infinite give corrupts the held position after crossing an edge
- where: src/fling.ts:106 (resist)
- scenario: Set give to Infinity to allow unlimited overscroll. The validation accepts it, but any finite drag beyond a bound evaluates to Infinity times zero and passes NaN to set. The option should be rejected or yield a finite held position.
- evidence: read
- severity: low
- size: line
- cause: nonfinite give passes validation
- confidence: sure

## Grabbing a glide far outside its bounds can snap it on release
- where: src/fling.ts:111 (unresist)
- scenario: Grab a subject already 200 units beyond an edge with give 120, then release without moving. Down keeps the subject where it was. Up runs place, which maps the capped inverse to 118.8 units past the edge and jumps the subject by 81.2 before starting the return.
- evidence: read
- severity: medium
- size: function
- cause: release reapplies a clamped inverse at zero travel
- confidence: sure

## Motion on the unused pointer axis can restart a stale fling
- where: src/fling.ts:204 (fling.move)
- scenario: With the default y axis and stop 40, move from y=0 to y=60 at 20 ms. At 80 ms move only in x, then release at 85 ms. The y position has been still for 65 ms, but the horizontal move adds a y sample and resets the stop test. The fit over the recent samples still yields positive y velocity, so the subject coasts instead of releasing at rest.
- evidence: read
- severity: medium
- size: function
- cause: every pointermove refreshes the sample time
- confidence: sure

## A missing kind can pass preflight through the object prototype
- where: src/show.ts:108 (check)
- scenario: Pass a normal kinds object and a show with a valid first cue followed by kind "toString" or "constructor", neither registered. Preflight accepts the inherited function, allowing the first cue to be created before playback fails with an unrelated patch error. The missing kind should be rejected before anything is cued.
- evidence: read
- severity: medium
- size: line
- cause: kind membership includes inherited Object members
- confidence: sure

## Numeric ends before a cue's start throw instead of making it an instant
- where: src/show.ts:144 (playKind)
- scenario: Play a kind cue with start 100 and end 50. The negative inferred length throws before the factory runs. Keep the same effective times but use an anchor for end, and the cue reaches the placement resolver and becomes the documented zero-length instant.
- evidence: read
- severity: low
- size: line
- cause: numeric placement end treated as an explicit negative length
- confidence: sure

## Large shows can fail while computing the longest fade
- where: src/show.ts:218 (play)
- scenario: Play a generated show of 200,000 valid short cues with no owner fade override. Spreading all cue fade lengths as arguments to Math.max can exceed the JS engine's argument limit and throw before scheduling any cue. The maximum only needs a running scan.
- evidence: read
- severity: low
- size: line
- cause: argument spread over an unbounded cue array
- confidence: sure

## A length after an any anchor can skip its fade-out
- where: src/show.ts:44 (shifted)
- scenario: Start a cue on any of two start marks. One occurs at 100 ms and the other is still pending. Give the cue length 200 and fade.out 50. Its start resolves at 100, but the shifted any for its end stays unresolved until 300 because one alternative is still pending. On a sync at 275 the cue is still at full weight instead of halfway through its fade.
- evidence: read
- severity: medium
- fix: src/engine/time/place.ts, src/types/place.ts
- size: design
- cause: offsetting any members postpones when the join becomes known
- confidence: sure

## A thrown step escapes checkPatch after the checker catches it
- where: src/testing.ts:134 (checkPatch)
- scenario: Check a stateful patch whose step always throws. The read pass catches the error and adds a diagnostic, then the state validation calls stepped again outside the try block. checkPatch throws rather than returning the diagnostic. A throw from state, clone, pack, or unpack also escapes their respective checks.
- evidence: read
- severity: medium
- size: function
- cause: only the delta read pass guards callback failures
- confidence: sure

## Checking a patch can throw on a valid subject with a function property
- where: src/testing.ts:110 (checkPatch)
- scenario: Use a subject such as { id: 1, onHit: () => {} } with an ordinary patch that only reads id. A mix can play it, but cloning the subject before the protected read falls back to structuredClone and throws before the checker produces any results.
- evidence: read
- severity: medium
- size: function
- cause: mutation check assumes subjects are structured-cloneable
- confidence: sure

## The checker can miss differing or mutated Map state
- where: src/testing.ts:135 (checkPatch)
- scenario: Let step write a random number to a Map created by state, and let at always return a fixed delta. Both maps have zero enumerable own keys, so same reports equal and checkPatch returns no problem for the nondeterministic step. The same comparison misses mutations to a Map on the subject. With a cyclic plain object it can recurse until it throws.
- evidence: read
- severity: medium
- fix: src/engine/history/history.ts
- size: function
- cause: structural comparison uses enumerable string keys alone
- confidence: sure

## The checker discards kept state between step and at
- where: src/testing.ts:105 (checkPatch)
- scenario: A patch increments a counter obtained from setting.keep in step and reads the same counter in at. A mix retains the per-subject value, but every synthetic step and phase gets a fresh keep map, so at sees its initializer instead of the stepped counter. Code that expects a kept record initialized by step can fail in the checker alone.
- evidence: read
- severity: medium
- size: function
- cause: a new setting owns new storage for each invocation
- confidence: sure

## The synthetic step setting always reports elapsed zero
- where: src/testing.ts:105 (checkPatch)
- scenario: Check a patch that switches to an alternate integration branch once setting.elapsed exceeds 100 ms. The check runs 30 ticks by default, but the step callback sees elapsed 0 on all of them so it cannot find a failure in that branch as a real voice advances.
- evidence: read
- severity: medium
- size: line
- cause: step settings update timestamp but omit elapsed
- confidence: sure

## The checker rejects packed state that the patch contract allows
- where: src/testing.ts:146 (checkPatch)
- scenario: A patch packs its state as a Map and unpacks it with get. That data survives structuredClone as required by Patch.pack, but checkPatch round-trips it through JSON, passes {} to unpack and throws. Typed arrays can likewise lose their type in the check.
- evidence: read
- severity: medium
- size: line
- cause: JSON used in place of the contract's structured-clone round trip
- confidence: sure

## A shallow state clone passes despite sharing nested mutable state
- where: src/testing.ts:139 (checkPatch)
- scenario: Return { ...state } from clone for a state containing a nested mutable object. Equality succeeds and the top-level references differ, so checkPatch reports no problem. A later projection can mutate the live state through the shared object, contrary to the clone contract.
- evidence: read
- severity: medium
- size: function
- cause: aliasing check only compares the top-level object
- confidence: sure

## The checker accepts a clone that mutates its source before copying
- where: src/testing.ts:138 (checkPatch)
- scenario: A clone callback increments state.x and returns { ...state }. The checker compares the copy with the already incremented source and passes it. Calling this clone for a projection edits the live state instead of merely copying it.
- evidence: read
- severity: medium
- size: function
- cause: equality baseline is taken after the callback can mutate it
- confidence: sure

## Infinite step counts hang the checker
- where: src/testing.ts:100 (checkPatch)
- scenario: A caller computes steps as duration / stepMs and accidentally passes Infinity, for example with a zero stepMs. A patch with step causes the unguarded loop to run forever. Invalid step counts should fail before invoking the patch.
- evidence: read
- severity: low
- size: line
- cause: unchecked loop limit
- confidence: sure

## Files read

src/fling.ts
src/gpu.ts
src/index.ts
src/lean.ts
src/shared.ts
src/show.ts
src/testing.ts
src/types.ts
src/warn.ts

<!-- done: 22 findings, files read: 9 -->
