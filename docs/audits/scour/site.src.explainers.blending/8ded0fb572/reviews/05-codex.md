## Blend animates the selector marker in the draw callback
- where: site/src/explainers/blending/Blend.tsx:109 (Blend)
- scenario: Run with the default Sweeps signal → the solid dots use the mix's selector, but every draw recomputes the moving marker and its displayed value with a cosine of the frame timestamp. The marker should draw a sampled value from the mix so the motion is driven by blits, as CLAUDE.md requires.
- evidence: read
- severity: low
- fix:
- size: function
- cause: selector animation independently evaluated in draw
- confidence: sure

## A positive fade time starts the fade one frame before its marker
- where: site/src/explainers/blending/Fade.tsx:54 (fadeScene)
- scenario: Set Call fade() at to 100 ms → Player dispatches the event before syncing the 100 ms frame, so fade() stamps the outgoing ramp on the previous mix frame, about 83.3 ms. The 100 ms sample is already partway through the fade-out, and the peak is lower than the weight the voice would reach at the selected cut.
- evidence: read
- severity: medium
- fix:
- size: line
- cause: fade scheduled before the selected frame's sync
- confidence: sure

## Handover starts its exit and deadline before the displayed call time
- where: site/src/explainers/blending/Handover.tsx:60 (handoverScene)
- scenario: Select Over 400 ms and scrub to the 1.9 s call marker → the mix stamps the fade during the preceding frame, so weights have already started falling when the cursor reaches the call. Selecting At rest similarly starts the deadline on the preceding frame, making the last dot leave early relative to the deadline marker.
- evidence: read
- severity: medium
- fix:
- size: line
- cause: handover scheduled before the selected frame's sync
- confidence: sure

## An early retarget marker can cover the chart title
- where: site/src/explainers/blending/shared.ts:61 (timeline)
- scenario: Open Retarget in a 280 px wide viewport and set Cut over at to 0 ms → the stage is about 248 px wide and 114 px high. The Position title starts at x=18 with baseline y=96, while the second voice label starts near x=18 with baseline y=94. The mark label should be legible alongside the title.
- evidence: read
- severity: low
- fix: site/src/explainers/blending/Retarget.tsx
- size: function
- cause: marker layout reserves space for other markers only
- confidence: sure

## Files read
site/src/explainers/blending/Blend.tsx
site/src/explainers/blending/Fade.tsx
site/src/explainers/blending/Handover.tsx
site/src/explainers/blending/Retarget.tsx
site/src/explainers/blending/index.ts
site/src/explainers/blending/shared.ts
<!-- done: 4 findings, files read: 6 -->
