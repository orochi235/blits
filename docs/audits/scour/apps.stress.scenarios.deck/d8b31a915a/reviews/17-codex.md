## A stale done promise escapes detection when seek and sync re-end the voice in one frame
- where: apps/stress/src/scenarios/deck/done.ts:189 (scan)
- scenario: A build is done and its promise has resolved. The presenter seeks back to the next slide's start, exactly the prior build's end, and the following sync ends the revived build before the scan, as in deck-detail.test.ts's end-boundary case. If the handle incorrectly keeps its old resolved promise, changed is false, so the scan keeps the original closed ending and reports success. The watcher should report the reused promise for the new ending.
- evidence: read
- severity: medium
- fix: apps/stress/test/deck-detail.test.ts
- size: function
- cause: Between-scan revival is checked only when the promise changes.
- confidence: sure

## A build that becomes done after its grace deadline passes the check
- where: apps/stress/src/scenarios/deck/done.ts:201 (scan)
- scenario: With the same past-end handle sequence used by deck-detail.test.ts, first scan a live build past its end at frame 1 and keep it live through frame 61. Report it done at frame 62 and resolve its promise. That is 61 frames after the first overdue observation, but the done branch clears the deadline and the watcher reports success. The completion deadline should be checked before it is cleared.
- evidence: read
- severity: low
- fix: apps/stress/test/deck-detail.test.ts
- size: function
- cause: The overdue deadline is enforced only while the handle still reports a non-done state.
- confidence: sure

## A nonfinite 60 fps replay value masks a mismatch between the finite live and 45 fps values
- where: apps/stress/src/scenarios/deck/scenario.ts:210 (check)
- scenario: In the existing deck-oracle.test.ts fault-injection pattern, a sampled channel returns 10 live, NaN in the 60 fps replay, and 20 in the 45 fps replay. The check reports the NaN but loses the mismatch between 10 and 20. Putting the same NaN in the 45 fps replay instead exposes the mismatch, because the live comparison always uses the 60 fps value. The surviving finite pair should be checked in either case.
- evidence: read
- severity: low
- fix: apps/stress/test/deck-oracle.test.ts
- size: function
- cause: The live comparison always uses the first replay even when its value is unusable.
- confidence: sure

## A debugger can make a scheduled mid-build press fire after the build has settled
- where: apps/stress/src/scenarios/deck/script.ts:97 (act)
- scenario: In the browser's deck scenario with the panel open, hold the mix between the two presses of a seeded double press. Use the panel's step or scrub to move past the first build's end while still held. The browser continues verifying frames, so settled() hands off the completed build. After release, the deferred second press still fires and increments mids even though it cut no entrance short. The mid-build branch should check that its first build is still playing before counting the second press as mid-build.
- evidence: read
- severity: low
- fix: apps/stress/test/deck-detail.test.ts
- size: function
- cause: The second press keeps a frame deadline even when the debugger moves mix time independently.
- confidence: sure

## Files read

apps/stress/src/scenarios/deck/build.ts
apps/stress/src/scenarios/deck/done.ts
apps/stress/src/scenarios/deck/scenario.ts
apps/stress/src/scenarios/deck/script.ts
apps/stress/src/scenarios/deck/view.ts

<!-- done: 4 findings, files read: 5 -->
