## The watcher loses a pending completion when a seek revives its build
- where: apps/stress/src/scenarios/deck/done.ts:44 (hook)
- scenario: With the controllable handle used in deck-detail.test.ts, scan a build as done with promise A still pending, then have the next BACK revive it with promise B. If A never settles and B later settles normally, the watcher reports success. Replacing the record removes A from both deadline checks, even though A reached done and its 60-frame grace period has not been accounted for.
- evidence: read
- severity: medium
- fix:
- size: design
- cause: completion deadlines stored only on the current promise
- confidence: sure

## A seek that lands off target can increment the successful supersession count
- where: apps/stress/src/scenarios/deck/script.ts:70 (go)
- scenario: Extend the off-target seek in deck-detail.test.ts to the second press of a mid-build pair, before the first press's entrance ends. The second press is reported as a failed seek and does not increment seeks or mids, yet it increments superseded. The script's no-action contract for a missed press calls for invalidating the pose target without counting a successful supersession.
- evidence: read
- severity: low
- fix:
- size: line
- cause: failed seek shares successful supersession accounting
- confidence: sure

## A build that never transitions to done can pass the completion check
- where: apps/stress/src/scenarios/deck/done.ts:75 (scan)
- scenario: Use the controllable handle pattern in deck-oracle.test.ts and keep a slide's build live with an unresolved promise after playback or a forward seek has passed that slide's scheduled end. The watcher never starts its grace clock, and the final check sees nothing outstanding. The pose comparison can also pass if a fresh deck has the same retirement defect. The scheduled slide end provides an independent point at which to check that the build reached done.
- evidence: read
- severity: medium
- fix: apps/stress/src/scenarios/deck/scenario.ts
- size: design
- cause: completion checks trust the state they need to verify
- confidence: sure

## Card labels overflow the cards on narrow canvases
- where: apps/stress/src/scenarios/deck/view.ts:34 (draw)
- scenario: Draw a finished build on the 80 px wide, 300 px high canvas already covered by deck-detail.test.ts. The card is 28.8 px wide and the label starts 10 px inside it, leaving 18.8 px for a 15 px `build 0` label. The label extends outside its card and can clip at the canvas edge as the card moves right. The label should fit the card at the same widths where the card itself fits.
- evidence: read
- severity: low
- fix:
- size: function
- cause: label sizing ignores card width
- confidence: sure

## A fresh replay can silently discard its start-mark failure
- where: apps/stress/src/scenarios/deck/scenario.ts:133 (check)
- scenario: In the fresh-build injection point in deck-oracle.test.ts, give the live build correct marks and have one replay return a missing or duplicate start-mark finding while keeping its poses correct. The live deck's markIssue is added to findings, but the fresh deck's markIssue is ignored and a run with matching poses passes. Both builds perform the same mark check, and its failure should be reported for either.
- evidence: read
- severity: low
- fix:
- size: line
- cause: replay ignores the builder's validation result
- confidence: sure

## Files read

apps/stress/src/scenarios/deck/build.ts
apps/stress/src/scenarios/deck/done.ts
apps/stress/src/scenarios/deck/scenario.ts
apps/stress/src/scenarios/deck/script.ts
apps/stress/src/scenarios/deck/view.ts
<!-- done: 5 findings, files read: 5 -->
