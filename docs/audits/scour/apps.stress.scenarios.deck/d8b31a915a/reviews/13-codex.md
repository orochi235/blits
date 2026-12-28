## Build labels overrun the cards on narrow canvases
- where: apps/stress/src/scenarios/deck/view.ts:34 (draw)
- scenario: At the 80 px canvas width exercised in deck-detail.test.ts, a card is 28.8 px wide. The label starts 10 px into it and keeps the font size dictated by card height. A full-size “build 0” cannot fit in the remaining 18.8 px, so it spills onto the background as the card travels. The label should fit inside the card at supported widths.
- evidence: read
- severity: low
- fix:
- size: line
- cause: text sizing ignores card width
- confidence: sure

## A fresh replay can fail its start-mark check and still be accepted
- where: apps/stress/src/scenarios/deck/scenario.ts:133 (check)
- scenario: Apply the missing-mark injection from deck-detail.test.ts to a fresh replay only, leaving live marks and pose output intact. The fresh builder returns a markIssue but the checker reads only its mix. Both replay poses can match and check returns no finding. A replay whose scheduled marks failed validation should report that failure.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: replay discards the builder's validation result
- confidence: sure

## The completion callback can credit an obsolete promise to a revived voice
- where: apps/stress/src/scenarios/deck/done.ts:64 (doneWatch)
- scenario: Extend the revival sequence in deck-detail.test.ts so the watcher scans the revived live handle before the old done handler runs. The scan clears the handle's standing flag, but the obsolete handler adds it back. If the revived voice is next scanned when done, its fresh promise resolving is flagged as a duplicate. Each completed lifetime should be counted once.
- evidence: read
- severity: low
- fix:
- size: function
- cause: completion is tracked by handle ID across promise generations
- confidence: sure

## Coverage counts checkpoints whose pose comparison was skipped
- where: apps/stress/src/scenarios/deck/scenario.ts:172 (check)
- scenario: Run the existing nonfinite-pose case in deck-oracle.test.ts, where readInto writes NaN or Infinity into each sampled pose and both replays finish. The checker increments checked and checkedMid before skipping the pose comparison. The coverage stats can claim 20 mid-build comparisons even when no mid-build pose was compared.
- evidence: read
- severity: low
- fix:
- size: line
- cause: coverage is incremented before the validity gate
- confidence: sure

## Files read

apps/stress/src/scenarios/deck/build.ts
apps/stress/src/scenarios/deck/done.ts
apps/stress/src/scenarios/deck/scenario.ts
apps/stress/src/scenarios/deck/script.ts
apps/stress/src/scenarios/deck/view.ts

<!-- done: 4 findings, files read: 5 -->
