## Handover's actual fade and deadline slip past the chart's marks
- where: site/src/explainers/blending/Handover.tsx:60 (handoverScene)
- scenario: On a browser frame that advances the mix from 1885 to 1918 ms, the after-sync event calls fade at 1918 ms. Ramp mode then starts the 400 ms release 18 ms after the displayed fade mark. In rest mode with Deadline at its maximum of 4100 ms, the restless dot's deadline is 6018 ms, so the final frame at 6000 ms can still show it above rest even though the chart says the deadline has passed.
- evidence: read
- severity: medium
- fix: site/src/explainers/blending/Handover.tsx
- size: function
- cause: chart marks use scheduled times while the fade uses the current mix time
- confidence: sure

## Blend's readout overlaps the pose row on narrow screens
- where: site/src/explainers/blending/Blend.tsx:135 (Blend)
- scenario: On a 280 px stage with Held at 0.05, the aspect ratio gives a 129 px canvas and the readout is centered around (68, 81). The second solid dot is around (56, 64) with radius 9.8, and its faint Ramp reference is around (56, 75). The readout draws through the dots instead of having a clear band below the pose row.
- evidence: read
- severity: low
- fix: site/src/explainers/blending/Blend.tsx
- size: function
- cause: the pose row scales with canvas height while the rail and readout use fixed pixel offsets
- confidence: sure

## Retarget's plotted cut can precede the actual handoff
- where: site/src/explainers/blending/Retarget.tsx:65 (retargetScene)
- scenario: With Cut over at 1100 ms and the option to start at the current position off, a live frame advancing from 1092 to 1125 ms announces the handoff at 1125. The chart marks 1100 even though the position jumps and the dot changes color on the later frame. A seek into unplayed time on the fixed sample grid can therefore show the handoff at a different time than live playback with the same settings.
- evidence: read
- severity: medium
- fix: site/src/explainers/blending/Retarget.tsx
- size: function
- cause: the handoff announcement uses the sync timestamp while the chart uses the authored cut time
- confidence: sure

## Timeline cursors stop before reaching low values even far from the captions
- where: site/src/explainers/blending/shared.ts:67 (timeline)
- scenario: Scrub Fade to 5000 ms at its default settings. The recorded weight is zero and the only caption is near 2600 ms. The playhead stops 22 px above the chart bottom at 5000 ms, so there is a gap between it and the zero-weight trace even though no caption is in its path. With two stacked marks in Handover the cursor loses 38 px across the whole chart.
- evidence: read
- severity: low
- fix: site/src/explainers/blending/shared.ts
- size: line
- cause: the cursor is shortened for captions anywhere in the chart
- confidence: sure

## Files read

site/src/explainers/blending/Blend.tsx
site/src/explainers/blending/Fade.tsx
site/src/explainers/blending/Handover.tsx
site/src/explainers/blending/Retarget.tsx
site/src/explainers/blending/index.ts
site/src/explainers/blending/shared.ts

<!-- done: 4 findings, files read: 6 -->
