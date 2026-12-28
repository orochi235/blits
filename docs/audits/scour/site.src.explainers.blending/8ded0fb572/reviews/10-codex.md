## Blend’s signal readout overlaps the pose on narrow screens
- where: site/src/explainers/blending/Blend.tsx:135 (Blend)
- scenario: At a 280 px canvas width at the start of the default sweep, the readout is centered at x=60 with a baseline at y=81. The flat pose draws a solid dot near x=56, y=65 with radius nearly 10 px. The top of the readout crosses the dot instead of having a clear band below the dot row.
- evidence: read
- severity: low
- fix:
- size: function
- cause: fixed label offset in a proportional layout
- confidence: sure

## Handover starts the fade late when playback crosses the event between frames
- where: site/src/explainers/blending/Handover.tsx:63 (handoverScene)
- scenario: Select “Over 400 ms” and play through frames at 1890 and 1920 ms. The chart marks fade() at 1900 ms, but the handler ignores the event's authored time and starts at the current mix time of 1920 ms. The ramp is still at full weight at 1920 ms and ends at 2320 ms instead of running from 1900 to 2300 ms. The rest mode also counts its deadline from the late call while the chart counts from 1900 ms.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: current-time fade paired with fixed-time chart marks
- confidence: sure

## Retarget’s handoff can occur after its displayed cut
- where: site/src/explainers/blending/Retarget.tsx:65 (retargetScene)
- scenario: Turn off “Second voice starts where the dot is,” set the cut to 1100 ms, and play through frames at 1090 and 1125 ms. The announcement without an authored timestamp stamps the start of the second voice at the 1125 ms frame. The chart labels 1100 ms as “second voice,” although the jump to that voice’s zero and its 1600 ms flight are timed from 1125 ms. A scrub generated on the player’s fixed grid can place the same cut at 1100 ms.
- evidence: read
- severity: medium
- fix: site/src/explainers/kit/player.ts
- size: function
- cause: current-time announcement paired with fixed-time chart mark
- confidence: sure

## Chart cursors lag the samples they are meant to mark
- where: site/src/explainers/blending/Fade.tsx:96 (Fade)
- scenario: Scrub to 1015 ms. The player samples and records the pose at 1015 ms, but the Fade, Handover and Retarget plots all pass the frame’s fixed-grid time of 1000 ms to timeline(). The cursor stays at the 1000 ms position while the trace and stage advance within that interval. It should use the time of the plotted sample.
- evidence: read
- severity: low
- fix: site/src/explainers/blending/Handover.tsx, site/src/explainers/blending/Retarget.tsx
- size: line
- cause: cursor uses grid time while history uses sample time
- confidence: sure

## Files read

site/src/explainers/blending/Blend.tsx
site/src/explainers/blending/Fade.tsx
site/src/explainers/blending/Handover.tsx
site/src/explainers/blending/Retarget.tsx
site/src/explainers/blending/index.ts
site/src/explainers/blending/shared.ts
<!-- done: 4 findings, files read: 6 -->
