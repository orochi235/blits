## A completion handler from before a rewind can make the next valid completion look duplicate

- where: apps/stress/src/scenarios/deck/done.ts:64 (hook)
- scenario: In the rewind-before-handler sequence covered by apps/stress/test/deck-detail.test.ts, scan the revived handle before yielding to the old promise's handler. The scan sees the fresh pending promise and clears the standing completion. The old handler then adds the handle back to standing even though the handle now exposes the new promise. If the next scan sees the revived voice done with the new promise, its valid resolution is flagged as duplicate. The obsolete handler should count its resolution without marking the revived voice as still completed.
- evidence: read
- severity: low
- fix:
- size: function
- cause: standing completion is keyed by handle and written by obsolete promise handlers
- confidence: sure

## One nonfinite channel prevents the replay checker from comparing every finite channel

- where: apps/stress/src/scenarios/deck/scenario.ts:174 (check)
- scenario: Extend the readInto injection in apps/stress/test/deck-oracle.test.ts so that a checkpoint has NaN at one index and a separate finite live-versus-fresh mismatch at another. The checker reports the NaN and skips the whole checkpoint, losing the separate mismatch. It also skips finite fresh-versus-fresh disagreements if only the live pose is nonfinite. It should compare channels whose required operands are finite.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: pose-wide early exit for a channel-local failure
- confidence: sure

## The final completion check can advance a frame for promises that have already resolved

- where: apps/stress/src/scenarios/deck/scenario.ts:97 (settleDone)
- scenario: Use the synchronous play helper in apps/stress/test/deck-oracle.test.ts and stop on a frame where a slide's voices become done. Their done handlers are queued, so calling check immediately enters the loop and syncs an extra frame before letting the handlers run. This changes the final mix time and can finish another voice during what was meant to be a check of the completed run. Let the queued handlers run before deciding whether further frames are needed.
- evidence: read
- severity: low
- fix:
- size: line
- cause: tail playback starts before queued completion handlers run
- confidence: sure

## Build labels can extend beyond their cards and be clipped by the canvas

- where: apps/stress/src/scenarios/deck/view.ts:34 (draw)
- scenario: At the 80-by-300 canvas size exercised by apps/stress/test/deck-detail.test.ts, cards are 28.8 px wide. A 15 px label drawn with a 10 px inset gets only 18.8 px in the card. As a card moves to the right its label can run off the canvas, even though the rectangle stays inside it. Fit the text within the card.
- evidence: read
- severity: low
- fix:
- size: line
- cause: card width limits the rectangle but places no bound on the label
- confidence: sure

## Files read

apps/stress/src/scenarios/deck/build.ts
apps/stress/src/scenarios/deck/done.ts
apps/stress/src/scenarios/deck/scenario.ts
apps/stress/src/scenarios/deck/script.ts
apps/stress/src/scenarios/deck/view.ts

<!-- done: 4 findings, files read: 5 -->
