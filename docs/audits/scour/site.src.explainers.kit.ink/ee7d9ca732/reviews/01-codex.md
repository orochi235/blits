## Horizontal touch scrubbing stops when capture moves to the slider
- where: site/src/explainers/kit/Timeline.tsx:132 (Timeline)
- scenario: Start a touch on a rendered track and drag horizontally past 8 px. The track descendant initially has implicit touch capture. The first horizontal move seeks and transfers capture to the slider. The descendant's ensuing lostpointercapture bubbles to the slider, which clears the active press, so further moves and release do not scrub to the finger.
- evidence: read
- severity: medium
- fix:
- size: line
- cause: bubbled loss of descendant capture clears the slider's drag
- confidence: sure

## The Home tint track displays hue changes before and after they occur
- where: site/src/explainers/kit/Timeline.tsx:161 (Timeline)
- scenario: With Home's tint starting at phase zero, the ledger's subject begins its first color turn at 3140 ms and finishes at 3460 ms. The 24-second run's 1441 color samples are reduced to gradient stops 400 ms apart, so the gradient interpolates between stops at 2800, 3200, and 3600 ms. Scrubbing to 3000 ms shows a tint in the timeline that the swatch has yet to reach, and at 3500 ms the gradient is still changing after the swatch has finished.
- evidence: read
- severity: low
- fix:
- size: line
- cause: uniform gradient stop thinning drops the boundaries of short transitions
- confidence: sure

## Dashed traces show false gaps at sharp turns within a dash
- where: site/src/explainers/kit/draw.ts:224 (trace)
- scenario: Select square input in the Signal explainer and watch the dashed Gated trace. When the phase puts an on-to-off corner inside the painted part of the dash, the almost vertical transition and the neighboring horizontal segment are stroked as separate paths with butt caps. Their outer corner has an unpainted wedge even though this portion of the dash should join through the turn.
- evidence: read
- severity: low
- fix:
- size: function
- cause: a new stroked path per segment discards stroke joins
- confidence: sure

## A small diagonal finger movement can discard a timeline tap
- where: site/src/explainers/kit/Timeline.tsx:124 (Timeline)
- scenario: Touch a track and release 6 px to the right and 6 px down. The move stays inside the 8 px slop on both axes, so it never starts a drag or triggers the vertical-swipe branch. The release measures about 8.5 px using Euclidean distance, so it drops the tap and never seeks. A press that stays within the slop used to classify the gesture should still seek on release.
- evidence: read
- severity: low
- fix:
- size: line
- cause: movement and release use different distance metrics for the same slop
- confidence: sure

## Files read

site/src/explainers/kit/Ledger.tsx
site/src/explainers/kit/Timeline.tsx
site/src/explainers/kit/courses.ts
site/src/explainers/kit/draw.ts
site/src/explainers/kit/ink.ts

<!-- done: 4 findings, files read: 5 -->
