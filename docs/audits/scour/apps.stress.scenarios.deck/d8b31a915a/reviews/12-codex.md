## A missed seek counts the previous target as superseded
- where: apps/stress/src/scenarios/deck/script.ts:70 (go)
- scenario: During a mid-build double press, the first seek lands and leaves a pending target. The second lands at the wrong time, as exercised by the off-target seek injection in deck-detail.test.ts. The failed press increments superseded even though the presenter defines failed presses as no action. The pending sample can be discarded after the clock moved without counting a successful interruption.
- evidence: read
- severity: low
- fix: apps/stress/test/deck-detail.test.ts
- size: line
- cause: failed-seek cleanup updates the successful interruption count
- confidence: sure

## A nonfinite channel suppresses the replay comparison of every finite channel
- where: apps/stress/src/scenarios/deck/scenario.ts:174 (check)
- scenario: Both fresh decks replay successfully. At one checkpoint the live pull returns NaN for a build's x, while both fresh decks return finite values there and disagree with each other on another build's opacity. The check reports NaN and skips the frame-rate comparison entirely, hiding the finite opacity divergence. The same early exit hides finite live-versus-fresh mismatches at that checkpoint.
- evidence: read
- severity: medium
- fix: apps/stress/test/deck-oracle.test.ts
- size: function
- cause: checkpoint-wide rejection for a channel-local failure
- confidence: sure

## A pre-revival completion can make the next valid completion look like a duplicate
- where: apps/stress/src/scenarios/deck/done.ts:64 (hook)
- scenario: Extend the late-handler revival case in deck-detail.test.ts by scanning the revived voice with its new pending promise before yielding to the old promise's handler. The live scan clears standing, but the old handler puts the voice ID back after the revival. If the next scan sees the new lifetime already done, its valid resolution is reported as a duplicate even though the watcher observed the revival.
- evidence: read
- severity: low
- fix: apps/stress/test/deck-detail.test.ts
- size: function
- cause: queued handlers change duplicate tracking for the current lifetime by voice ID
- confidence: sure

## A backward press can erase a pending completion failure
- where: apps/stress/src/scenarios/deck/done.ts:87 (scan)
- scenario: A slide ends shortly before the seeded presenter seeks back into it. If one build's done promise never resolves, the watcher starts a grace window when it sees the build done, then erases the window when the seek revives it before the 60-frame deadline. Ending the run on the revived slide makes check return without ever judging the missing completion from the observed ending.
- evidence: read
- severity: medium
- fix: apps/stress/test/deck-detail.test.ts
- size: design
- cause: grace is tracked only while the handle is currently done
- confidence: sure

## Narrow canvases place build labels outside their cards
- where: apps/stress/src/scenarios/deck/view.ts:34 (draw)
- scenario: At the 80 px canvas width already exercised in deck-detail.test.ts, the card is 28.8 px wide. A label starts 10 px inside the card and is painted at up to 15 px without a width limit, so ordinary text such as build 0 spills onto the background. A card near the right end of its travel can have its label clipped by the canvas.
- evidence: read
- severity: low
- fix: apps/stress/test/deck-detail.test.ts
- size: line
- cause: label is drawn without the available card width
- confidence: sure

## A recycled completion promise passes as a fresh resolution
- where: apps/stress/src/scenarios/deck/done.ts:45 (hook)
- scenario: A build ends with promise A and the watcher observes it resolve. BACK revives the build and supplies pending promise B. When the build ends again, a regression puts the already-settled A back on the handle. The watcher accepts A as a replacement for B, attaches another handler, and counts that handler as a new resolution. The second ending should be judged against the fresh promise supplied at revival.
- evidence: read
- severity: medium
- fix: apps/stress/test/deck-detail.test.ts
- size: function
- cause: promise identity is checked only against the preceding frame's promise
- confidence: sure

## An extra start mark outside the slide window escapes the uniqueness check
- where: apps/stress/src/scenarios/deck/build.ts:133 (checkStartMarks)
- scenario: Extend the duplicate-mark injection in deck-detail.test.ts so the extra start mark for slide 0 build 1 is at 9000 ms in its two-slide deck. A marks implementation that respects the query window excludes that extra mark from the setup query, and the correct in-window mark lets the check pass despite the duplicate.
- evidence: read
- severity: low
- fix: apps/stress/test/deck-detail.test.ts
- size: line
- cause: uniqueness is tested over a bounded time window
- confidence: sure

## Files read

apps/stress/src/scenarios/deck/build.ts
apps/stress/src/scenarios/deck/done.ts
apps/stress/src/scenarios/deck/scenario.ts
apps/stress/src/scenarios/deck/script.ts
apps/stress/src/scenarios/deck/view.ts

<!-- done: 7 findings, files read: 5 -->
