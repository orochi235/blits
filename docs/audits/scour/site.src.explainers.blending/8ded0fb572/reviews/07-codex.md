## The longest handover deadline can fall beyond the playable score
- where: site/src/explainers/blending/Handover.tsx:62 (handoverScene)
- scenario: Select “At rest,” set Deadline to 4100 ms, and play in Once mode. If a browser frame crosses 1900 ms and syncs at 1908 ms, fade starts at 1908 because the after-sync event invokes it at the current mix time. The restless dot is then due to leave at 6008 ms, but Once stops at 6000 ms with that dot still moving above rest. The chart marks 6000 ms as its deadline and the caption says the deadline takes it.
- evidence: read
- severity: medium
- fix: site/src/explainers/kit/player.ts
- size: function
- cause: fade starts at the frame time while the deadline marker uses the scheduled event time
- confidence: sure

## The retarget cut moves with the browser frame that delivers it
- where: site/src/explainers/blending/Retarget.tsx:65 (retargetScene)
- scenario: Leave “Cut over at” at 1100 ms and turn off “Second voice starts where the dot is.” If browser frames land at 1090 and 1130 ms, the jump to zero occurs at the latter frame's handoff, while the dashed line still shows 1100 ms. Scrubbing a fresh run to 1100 ms steps through the fixed sample at 1100 and changes voices there. The same setting should place the cut at the same score time during playback and scrubbing.
- evidence: read
- severity: medium
- fix: site/src/explainers/kit/player.ts
- size: function
- cause: announcement defaults to the delivery frame's host timestamp
- confidence: sure

## The trace cursors lag the time shown by the scrubber
- where: site/src/explainers/blending/Fade.tsx:96 (Fade)
- scenario: Scrub Fade to an in-between time such as 1000 ms plus 12 ms. The player seeks to 1012 ms and records the visible envelope at 1012 ms. The scrubber also shows 1012 ms, but the canvas chart gets the rounded-down frame time and puts the cursor at 1000 ms, to the left of the latest sample. Handover and Retarget pass the same grid time to their charts.
- evidence: read
- severity: low
- fix: site/src/explainers/blending/Handover.tsx, site/src/explainers/blending/Retarget.tsx, site/src/explainers/kit/Explainer.tsx
- size: function
- cause: chart cursor uses the frame grid time instead of the displayed score time
- confidence: sure

## Files read

site/src/explainers/blending/Blend.tsx
site/src/explainers/blending/Fade.tsx
site/src/explainers/blending/Handover.tsx
site/src/explainers/blending/Retarget.tsx
site/src/explainers/blending/index.ts
site/src/explainers/blending/shared.ts

<!-- done: 3 findings, files read: 6 -->
