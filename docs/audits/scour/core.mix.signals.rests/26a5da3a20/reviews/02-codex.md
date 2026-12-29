## An unread stagger that has already landed can erase another subject's landing estimate
- where: src/engine/mix/signals/rests.ts:288 (landsIn)
- scenario: Cue a 300 ms tween with subjects delayed by 100 and 200 ms. Probe the first before its delay and leave it unread. Probe the second after its delay. At 450 ms the first subject's hypothetical run has landed and the second still has 50 ms left. The first subject's zero from `freshLandsIn` makes the handle report zero for the whole voice. The estimate should skip that already-landed subject, as it does for an already-landed GPU-only subject.
- evidence: read
- severity: medium
- size: function
- cause: zero conflates landed and unknown for unread staggered subjects
- confidence: sure

## Touching an input wrapper skips host inputs that have never reported
- where: src/engine/mix/signals/signals.ts:213 (input)
- scenario: Wrap `input(() => slider)` with the documented `input(read, [base])` pattern to clamp the slider, use the wrapper as a blend selector, and call the returned wrapper's `touch()` after the first slider change. The traversal skips the base because it has never reported. The global counter advances but the base gets no change stamp and never starts reporting. A change report through the wrapper should reach its declared host input on the first touch.
- evidence: read
- severity: medium
- size: function
- cause: touch traverses only already-reporting inputs
- confidence: sure

## Shared signal dependencies are revisited once per path when checking for input changes
- where: src/engine/mix/signals/signals.ts:15 (inputChangedSince)
- scenario: Extend the shared-dependency construction in `test/engine/mix/signals/around.test.ts` to roughly 30 layers of two wrappers, with reporting host inputs at the bottom and each wrapper choosing one of its two declared inputs. Use the final wrapper as a weight on an owner, then change an unrelated level and probe again in the same frame. Weight-cache validation follows both dependency edges at every layer and checks over a billion paths even though the graph has around 60 nodes. One change check per shared dependency suffices.
- evidence: read
- severity: medium
- size: function
- cause: recursive dependency traversal lacks a visited set
- confidence: sure

## One multi-input report can wake a mix twice when its wake listener syncs it
- where: src/engine/mix/signals/sleepers.ts:49 (report)
- scenario: Put a frozen voice weighted by `peak(a, b)` to sleep with two levels. Call `touch()` on a wrapper declaring both levels. Have the wake listener sync and read `inert` again, as a caller resuming the frame loop may do. The report stamps the first level and wakes the mix, which consumes the report and registers on both levels again. The same report then stamps the second level and wakes the newly registered mix. The listener should receive one wake for the report the sync already consumed.
- evidence: read
- severity: medium
- size: function
- cause: notifications interleave with publishing the inputs of one report
- confidence: sure

## A finite arc can sleep before it removes its landed active motion
- where: src/engine/mix/signals/rests.ts:156 (still)
- scenario: Cue an arc with a 1000 ms hold, a 100 ms tween from 0 to 10 as its only active part, and no exit. Probe a subject until the tween has landed. The arc owner counts as still because it has no span fit, and the landed child counts as still too. A host that stops syncing on `inert` leaves the contribution at 10 and the arc's completion pending. Syncing to the end of the hold would retire the arc and remove the contribution.
- evidence: read
- severity: medium
- size: function
- cause: owner stillness checks span coasts but omits arc ends
- confidence: sure

## A frozen voice lets the frame loop sleep midway through a rise
- where: src/engine/mix/signals/rests.ts:149 (still)
- scenario: Let a finite voice with `freeze: 'after'` finish at a nonzero pose. Fade it over 100 ms, sync halfway, then call `rise({ over: 100 })` and sync 10 ms later. The voice is frozen again with a rise envelope still changing its weight. The rest check ignores `voice.back` and returns true, so a sleeping loop can leave the pose at a partial weight indefinitely.
- evidence: read
- severity: medium
- size: line
- cause: rise envelope omitted from the stillness check
- confidence: sure

## A resumed fade-in counts its interruption as progress when deciding to sleep
- where: src/engine/mix/signals/rests.ts:154 (still)
- scenario: Give a short voice `freeze: 'after'` and a 1000 ms fade-in. Start a long fade-out 200 ms after the voice opens, then cancel it at 700 ms with `rise({ over: 0 })`. At 1100 ms the fade-in has advanced for about 600 ms because its envelope excludes the 500 ms stall. The stillness check uses time since first shown and lets the frame loop sleep before the rest of the fade-in.
- evidence: read
- severity: medium
- size: function
- cause: fade-in deadline ignores saved stall intervals
- confidence: sure

## Landed staggered object subjects stay strongly retained after the host releases them
- where: src/engine/mix/signals/rests.ts:225 (landed)
- scenario: On a long-lived tween with a stagger, probe incoming object subjects once before their delays expire and then let the host release them. Continue syncing and reading `landed`. Once each subject's hypothetical run lands, the check continues without removing it from the strong `voice.met` set. The subjects cannot be collected, unlike ordinary object subjects stored by the engine's weak subject tables, and the retained set grows with each batch.
- evidence: read
- severity: medium
- fix: src/engine/voice/voice.ts, src/engine/voice/records/held.ts, src/engine/history/seek/seek.ts, src/engine/voice/gone/revive.ts
- size: design
- cause: unread stagger tracking uses strong subject keys
- confidence: sure

## Files read

src/engine/mix/signals/rests.ts
src/engine/mix/signals/signals.ts
src/engine/mix/signals/sleepers.ts

<!-- done: 8 findings, files read: 3 -->
