## Patch's two plots collapse on ordinary narrow screens
- where: site/src/explainers/Patch.tsx:337 (Patch)
- scenario: Open the explainer with a 220 px wide canvas. Its 0.68 aspect gives it about 150 px of height, while the two rails and top padding consume 110 px. The two plot rows get about 8 px each, so titles, stop markers and curves overlap or clip. At widths below about 197 px the rows have negative heights. The plots need enough height to display the curves and labels at narrow widths.
- evidence: read
- severity: medium
- size: function
- cause: aspect-scaled stage with fixed-height rails and no minimum height
- confidence: sure

## The steps plots omit the exact endpoint values they are meant to explain
- where: site/src/explainers/Patch.tsx:151 (plot)
- scenario: Choose Steps, one step, and Jump End. The easing plot draws a horizontal segment at zero across the entire width even though the easing evaluates to one at its right endpoint. The keys plot has the analogous problem at the middle stop, where the value jumps to one. Choosing Jump Start also leaves exact stop readings disconnected from the interval strokes. Scrubbing or seeking to these positions can show a marker at a value the drawn function omits.
- evidence: read
- severity: low
- size: function
- cause: midpoint-only sampling of step intervals
- confidence: sure

## Puck trails disappear throughout default backward playback
- where: site/src/explainers/Patch.tsx:214 (sampleTrail)
- scenario: Let the Patch explainer play to the end in its default boomerang mode. On the return leg the playhead moves backward and every draw discards the trail because the time delta is negative. The pucks still move but lose the visible wake they have on the forward leg.
- evidence: read
- severity: low
- size: function
- cause: continuity check accepts forward time only
- confidence: sure

## Puck trails disappear on high-refresh displays during forward playback
- where: site/src/explainers/Patch.tsx:312 (Patch)
- scenario: Play at normal speed on a 120 Hz display. The handles advance by about 8.3 ms per animation frame, while Player.frame reports a grid time that advances by either 0 or 16.7 ms. Comparing that grid delta with the handle delta fails the 1 ms tolerance on each frame, clearing the trail even during uninterrupted forward motion.
- evidence: read
- severity: medium
- size: function
- cause: quantized frame time compared with live elapsed time
- confidence: sure

## The spring caption promises an off-scale jump at settings that stay on the scale
- where: site/src/explainers/State.tsx:186 (State)
- scenario: Leave the cap at uncapped, set Left unprobed for to 100 ms, and scrub to the first frame after the shaded span. With the explainer's 60 Hz replay steps the spring returns around x = 0.22, within the displayed scale of −1 through 2. The caption still says the uncapped step throws the weight far off the scale.
- evidence: read
- severity: low
- size: line
- cause: unconditional description of the default gap's outcome
- confidence: sure

## Hide Tab runs the two comparisons on independent clocks
- where: site/src/explainers/Time.tsx:354 (HideTab)
- scenario: Open Hide Tab with the debug panel and hold the Without rebase() mix's clock while the explainer is playing. The With rebase() mix has a separate Player and Playhead and keeps advancing through the simulated hidden window. The caption promises one clock, and CLAUDE.md requires several mixes in one demo to share a transport.
- evidence: read
- severity: medium
- fix: site/src/explainers/kit/Explainer.tsx, site/src/explainers/kit/players.ts, site/src/explainers/kit/player.ts
- size: design
- cause: independently clocked players for a shared-time comparison
- confidence: sure

## Files read

site/src/explainers/Patch.tsx
site/src/explainers/State.tsx
site/src/explainers/Time.tsx

<!-- done: 6 findings, files read: 3 -->
