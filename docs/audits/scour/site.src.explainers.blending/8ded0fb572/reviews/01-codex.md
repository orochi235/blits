## All four explainers advance a playback clock outside blits
- where: site/src/explainers/blending/Blend.tsx:71 (Blend), site/src/explainers/blending/Fade.tsx:64 (Fade), site/src/explainers/blending/Handover.tsx:73 (Handover), site/src/explainers/blending/Retarget.tsx:67 (Retarget)
- scenario: Play any explainer. The shared Explainer advances its own position using a capped RAF delta and sends that position to Player, which synthesizes fixed-step sync timestamps. A 500 ms delay between animation callbacks advances ordinary forward playback by at most 100 ms. CLAUDE.md requires the mix to own playback time and receive sync(now).
- evidence: read
- severity: medium
- fix: site/src/explainers/kit/Explainer.tsx, site/src/explainers/kit/player.ts
- size: design
- cause: host-owned playback clock
- confidence: sure

## The blend pointer animates independently of the pose drawn beneath it
- where: site/src/explainers/blending/Blend.tsx:109 (Blend)
- scenario: Hold the blend halfway and switch away from the window while it plays. The shared settle mix scales the solid dots down, but draw recomputes the pointer from the unchanged signal config and timestamp. The pointer still reads 0.50 while the solid dots sink away from the arch it indicates. In sweep mode the pointer is itself animated by recalculating the cosine inside draw, contrary to the CLAUDE.md requirement to draw motion from mix output.
- evidence: read
- severity: low
- fix:
- size: function
- cause: draw recomputes the blend signal
- confidence: sure

## Late fade settings prevent the wave from finishing its fade-out
- where: site/src/explainers/blending/Fade.tsx:24 (Fade)
- scenario: Set Call fade() at to 4200 ms and play once. Playback stops at 4400 ms, only about 200 ms into the promised 1200 ms fade-out, so the wave stops while still visibly raised. Loop mode resets it before the fade can finish.
- evidence: read
- severity: medium
- fix:
- size: line
- cause: playback duration omits the fade tail
- confidence: sure

## Retarget briefly adds both positions before the cut
- where: site/src/explainers/blending/Retarget.tsx:55 (retargetScene)
- scenario: Leave “Second voice starts where the dot is” enabled and cut at 1800 ms. Player's mix clock has already reached 1800 ms at the stage sample near 1783 ms, so the scheduled second voice activates while the first is still contributing. The second voice captures the prior position and the sum adds it to the first voice's position. The dot jumps past 4 and the trace clips the spike. The first voice's fade runs on the following stage sample, so a continuous handoff becomes a spike.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: scheduled start and retirement use different time origins
- confidence: sure

## Blend stop names are clipped on narrow screens
- where: site/src/explainers/blending/Blend.tsx:126 (Blend)
- scenario: Open the page on a 320 px viewport. The page padding leaves a roughly 288 px stage, whose height is about 132 px. The stop names have a baseline around 136 px, below the canvas, so Flat, Arch and Ramp are cut off even though their dots are visible.
- evidence: read
- severity: low
- fix:
- size: line
- cause: fixed label offset below a proportional baseline
- confidence: sure

## Retarget target captions are clipped on narrow screens
- where: site/src/explainers/blending/Retarget.tsx:109 (Retarget)
- scenario: Open the page on a 320 px viewport. With a stage height of about 132 px, the target captions' baseline is only about 2 px below the top of the canvas. Most of First target and Second target is cut off, leaving the colored guide lines without readable captions.
- evidence: read
- severity: low
- fix:
- size: line
- cause: fixed flag height above a proportional baseline
- confidence: sure

## Timeline annotations run off the canvas near the end
- where: site/src/explainers/blending/shared.ts:45 (timeline)
- scenario: Set Handover's deadline to 4100 ms. Its deadline mark is at the right edge of the plot and the label starts another 5 px to the right, leaving about 7 px on the canvas for the entire word. A late fade marker also clips on a phone-width stage. The label needs to fit within the canvas.
- evidence: read
- severity: low
- fix:
- size: function
- cause: unconditional rightward label placement
- confidence: sure

## Handover draws the fade and deadline captions on top of each other
- where: site/src/explainers/blending/shared.ts:37 (timeline)
- scenario: Set Leave to At rest and Deadline to 0 ms. Both event marks are at 1900 ms and both captions are drawn at the same pixel and baseline, so neither is readable. The chart should identify both events when their times coincide.
- evidence: read
- severity: low
- fix: site/src/explainers/blending/Handover.tsx
- size: function
- cause: coincident annotations share a text position
- confidence: sure

## Files read

site/src/explainers/blending/Blend.tsx
site/src/explainers/blending/Fade.tsx
site/src/explainers/blending/Handover.tsx
site/src/explainers/blending/Retarget.tsx
site/src/explainers/blending/index.ts
site/src/explainers/blending/shared.ts

<!-- done: 8 findings, files read: 6 -->
