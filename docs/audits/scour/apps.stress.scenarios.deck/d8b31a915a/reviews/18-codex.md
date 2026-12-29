## A backward seek can hide reuse of an already-resolved done promise
- where: apps/stress/src/scenarios/deck/done.ts:197 (scan)
- scenario: A build ends and resolves its done. The presenter seeks back to the start of the next slide, exactly at the build's scheduled end, and the same frame's sync ends it again. If the engine incorrectly keeps the original promise, the watch sees done with the same promise and never uses the recorded seek to report the stale completion. This is the same seek-and-sync order exercised with a fresh promise in deck-detail.test.ts.
- evidence: read
- severity: medium
- size: function
- cause: between-scan revival detection requires a promise change
- confidence: sure

## A voice can escape the late-end check by finally ending on the first overdue frame
- where: apps/stress/src/scenarios/deck/done.ts:201 (scan)
- scenario: Using the delayed handle sequence exercised in deck-detail.test.ts, first observe the voice live past its end at frame 1, leave it live through frame 61, then let it end and resolve at frame 62. The live branch would report a late ending at frame 62, but the done branch clears overdue and accepts the completion.
- evidence: read
- severity: medium
- size: function
- cause: overdue state is cleared before checking the deadline
- confidence: sure

## A backward seek can carry an overdue ending's grace into a new pass
- where: apps/stress/src/scenarios/deck/done.ts:223 (scan)
- scenario: A slow build remains live past the slide boundary. The presenter then seeks exactly to that boundary, and sync moves past it again before the next scan. The still-live voice inherits the first pass's overdue frame and can be flagged immediately, although a scan at the seek landing would have reset the grace. deck-detail.test.ts exercises both overdue reset on rewind and a seek to the boundary followed by sync.
- evidence: read
- severity: low
- size: function
- cause: overdue tracking ignores seek landings between scans
- confidence: sure

## Start mark validation accepts a mark attributed to the wrong voice
- where: apps/stress/src/scenarios/deck/build.ts:141 (checkStartMarks)
- scenario: Change the returned start mark for slide 0 build 1 to carry build 0's voice ID, keeping its name and timestamp. The mark mutation fixture in deck-detail.test.ts can produce this directly. The deck accepts both builds even though build 1 has no start mark attributed to its handle.
- evidence: read
- severity: low
- size: function
- cause: validation indexes marks by name and discards voice identity
- confidence: sure

## A nonfinite 60 fps value masks a mismatch between the two finite poses
- where: apps/stress/src/scenarios/deck/scenario.ts:210 (check)
- scenario: In the per-replay read injection used by deck-oracle.test.ts, return NaN for one channel at 60 fps, 10 for that channel at 45 fps, and 20 in the live pose. The checker reports the NaN and silently drops the 10 versus 20 mismatch. The two finite values can still be compared under the checker's stated rule that only comparisons involving a nonfinite value are skipped.
- evidence: read
- severity: medium
- size: function
- cause: the live comparison always uses the first replay's value
- confidence: sure

## A seek that throws after landing leaves the previous press eligible for sampling
- where: apps/stress/src/scenarios/deck/script.ts:68 (go)
- scenario: A presenter's seek moves to a new build but throws after landing. The engine's seek entry can rethrow a committed seek effect error after notifying listeners, and the seek fault injection in deck-detail.test.ts can exercise the same order by calling the real seek before throwing. The catch keeps the previous pending and latest targets, so subsequent frames can settle or sample that previous action against the new clock position. A landed-elsewhere result already clears those targets.
- evidence: read
- severity: low
- size: function
- cause: thrown seeks are assumed to leave the mix clock unchanged
- confidence: sure

## Files read

apps/stress/src/scenarios/deck/build.ts
apps/stress/src/scenarios/deck/done.ts
apps/stress/src/scenarios/deck/scenario.ts
apps/stress/src/scenarios/deck/script.ts
apps/stress/src/scenarios/deck/view.ts

<!-- done: 6 findings, files read: 5 -->
