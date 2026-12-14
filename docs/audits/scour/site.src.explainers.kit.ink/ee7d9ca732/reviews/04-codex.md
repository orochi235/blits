## A diagonal touch can be too small to start a gesture and too large to count as a tap
- where: site/src/explainers/kit/Timeline.tsx:109 (Timeline)
- scenario: Tap the timeline with a 6 px horizontal and 6 px vertical drift. The move handler stays below its 8 px threshold, but pointer-up measures about 8.5 px and discards the tap. The same movement threshold should govern both handlers so the tap seeks.
- evidence: read
- severity: low
- fix:
- size: line
- cause: inconsistent touch distance metrics
- confidence: sure

## Home's timeline still shows a voice contributing after its ledger switch turns it off
- where: site/src/explainers/kit/courses.ts:110 (tracksOf)
- scenario: Uncheck Tint on the Home explainer. The checkbox sets the live handle's weight to zero, and the swatches lose their tint, but the timeline keeps filling Tint's track and coloring its played portion as before. The preview samples the original scene voices and receives no switch state, so the timeline disagrees with the run it scrubs.
- evidence: read
- severity: medium
- fix: site/src/explainers/kit/Explainer.tsx
- size: function
- cause: live switch state omitted from track generation
- confidence: sure

## A short color change can disappear from the timeline even when it was sampled
- where: site/src/explainers/kit/Timeline.tsx:161 (Timeline)
- scenario: A color-only voice in a two-second scene paints red except for a one-frame blue flash at 500 ms, like a one-frame change on the constant-color scene in kit/player.test.ts. The course contains the blue sample at index 30. With 121 samples, the current stride keeps index 30, but moving the flash one frame later to index 31 removes it from the gradient entirely. The timeline should show the sampled flash at either time.
- evidence: read
- severity: low
- fix: apps/playground/src/widgets/ScoreLanes/track.ts
- size: function
- cause: uniform gradient stop decimation
- confidence: sure

## Lamp halos shrink on high-density displays
- where: site/src/explainers/kit/draw.ts:276 (lamp)
- scenario: Open the Channel explainer at the same CSS width on a 1x and 2x display. Explainer scales the canvas transform by pixel ratio, which preserves the size of the lamp's circle, but canvas shadowBlur ignores that transform. The same blur covers fewer CSS pixels on the 2x display, so the glow that indicates the lamp's level shrinks relative to its circle.
- evidence: read
- severity: low
- fix:
- size: line
- cause: shadow blur sized in logical pixels
- confidence: sure

## Played color bands paint translucent colors twice
- where: site/src/explainers/kit/Timeline.tsx:172 (Timeline)
- scenario: Give the color-only test scene a half-coverage fill and scrub midway through the timeline. The played half draws the same translucent gradient over the ahead gradient, which still covers the whole track at 45% opacity. The played half should paint the sampled color at its original coverage, but the second copy makes it more opaque.
- evidence: read
- severity: low
- fix: site/src/styles/timeline.css
- size: line
- cause: overlapping ahead and played color bands
- confidence: sure

## Files read

site/src/explainers/kit/Ledger.tsx
site/src/explainers/kit/Timeline.tsx
site/src/explainers/kit/courses.ts
site/src/explainers/kit/draw.ts
site/src/explainers/kit/ink.ts

<!-- done: 5 findings, files read: 5 -->
