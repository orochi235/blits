## A missing scheduled build start leaves the stress run successful
- where: apps/stress/src/scenarios/deck/build.ts:128 (checkStartMarks)
- scenario: If marks omits the start of a build on a fixed-rate slide with a fully determined anchor chain, the oracle reports a gap. The same run fails if marks returns an incorrect timestamp instead. Both violate the documented listing of fixed starts, and the runner exits successfully for the omission if there are no other failures.
- evidence: read
- severity: medium
- fix:
- size: line
- cause: missing marks classified as a harness gap
- confidence: sure

## The checkpoint reservoir can discard every mid-build frame
- where: apps/stress/src/scenarios/deck/scenario.ts:64 (record)
- scenario: In the default 3,600-frame run, frames keep entering the 40-slot anytime reservoir long after the last press's entrance finishes. The seeded replacements can evict every frame taken during an entrance. The separate settled reservoir cannot replace that coverage, so check can pass with checkedMid at zero despite the README promising seeded mid-build comparisons.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: mid-build frames share their entire sample quota with settled frames
- confidence: sure

## Narrow canvases move the cards past the left edge
- where: apps/stress/src/scenarios/deck/view.ts:23 (draw)
- scenario: A 200 CSS-pixel-wide stage is possible in a split window because the canvas takes the pane's width. On that stage an ordinary build with an x target of 230 animates from left 16 to about left -2, clipping its leading edge. The entrance should use the available horizontal space and keep the card in view.
- evidence: read
- severity: low
- fix:
- size: function
- cause: fixed card width and negative travel on narrow stages
- confidence: sure

## Files read

apps/stress/src/scenarios/deck/build.ts
apps/stress/src/scenarios/deck/done.ts
apps/stress/src/scenarios/deck/scenario.ts
apps/stress/src/scenarios/deck/script.ts
apps/stress/src/scenarios/deck/view.ts

<!-- done: 3 findings, files read: 5 -->
