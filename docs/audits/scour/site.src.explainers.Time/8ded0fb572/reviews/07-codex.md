## Puck trails disappear on high-refresh displays
- where: site/src/explainers/Patch.tsx:211 (sampleTrail)
- scenario: Play the explainer on a 120 Hz display → the voice advances about 8.3 ms each refresh, but the sampled explainer time advances by either 0 or 16.7 ms on its 60 Hz grid. The continuity check clears the trail each refresh, so the pucks have no visible ghosts.
- evidence: read
- severity: medium
- fix: site/src/explainers/Patch.tsx
- size: function
- cause: comparing a quantized frame time with continuous voice elapsed time
- confidence: sure

## The jump-start easing marker reports a jump before the first key has moved
- where: site/src/explainers/Patch.tsx:366 (Patch)
- scenario: Select Steps, one step, and Jump start, then scrub to 0 → the easing marker shows 1 while the Keys marker and puck are at 0. The key evaluator returns the authored stop at the exact boundary and only applies the easing between stops. The easing marker presents the curve result as the sample's easing even where the patch bypasses it.
- evidence: read
- severity: low
- fix: site/src/explainers/Patch.tsx
- size: function
- cause: applying the easing to exact stops in the visual readout only
- confidence: sure

## The puck ghosts survive the blur transition after the demo has settled
- where: site/src/explainers/Patch.tsx:311 (Patch)
- scenario: Let both pucks move, then switch browser tabs or focus another window while the trails are visible → the explainer settles the current pose toward zero, but the previously cached trail values stay at their old positions and alpha. The run time stops, so the age filter never removes them while the stage rests.
- evidence: read
- severity: low
- fix: site/src/explainers/Patch.tsx
- size: function
- cause: keeping settled and historical draw samples in the same trail cache
- confidence: sure

## Patch plots collapse when the explainer is narrow
- where: site/src/explainers/Patch.tsx:337 (Patch)
- scenario: View the Patch page at an effective viewport width of 200 CSS pixels, as on a 400-pixel-wide viewport at 200% zoom → the page leaves 168 pixels for the stage, giving it a height of 114. The rails reserve 110 pixels and the leftover panel dimensions become negative. The curves and controls' visual feedback overlap the rails instead of retaining a readable plot.
- evidence: read
- severity: low
- fix: site/src/explainers/Patch.tsx
- size: function
- cause: aspect-only canvas height with fixed-height rails and plot gutters
- confidence: sure

## Hide Tab charts overlap the sweeper lanes when the explainer is narrow
- where: site/src/explainers/Time.tsx:397 (HideTab)
- scenario: View the Hide Tab page at an effective viewport width of 200 CSS pixels, as at 200% zoom in a 400-pixel-wide viewport → the stage is 168 by 151 pixels. Its two sweepers reserve 108 pixels and the chart height is −18.5 pixels. The inverted plots and their labels paint into other parts of the stage instead of showing two readable runs.
- evidence: read
- severity: low
- fix: site/src/explainers/Time.tsx
- size: function
- cause: aspect-only canvas height with fixed-height lanes and chart gutters
- confidence: sure

## The State trace draws the return step as movement during the unprobed interval
- where: site/src/explainers/State.tsx:236 (State)
- scenario: Use the default uncapped gap and watch the lower weight jump on its first probe after the shaded interval → the trace connects the last frozen position to the new position with a solid diagonal that starts inside the shaded interval. It shows the weight moving before the probe that actually advances it. The same line style also makes the held values look like fresh readings.
- evidence: read
- severity: low
- fix: site/src/explainers/State.tsx
- size: function
- cause: treating the held samples and the resumed probe as one continuously sampled series
- confidence: sure

## Hide Tab declares that its sweep always has a value after the voice has ended
- where: site/src/explainers/Time.tsx:223 (Pose)
- scenario: Use the exported plain hide scene and read its tab pose after the four-second sweep ends, for example at 5000 ms with the default controls → a consumer can typecheck `pose.sweep.toFixed(2)`, but `last()` omits the field once the sweep stops contributing and the call throws. The scene's own renderer and recorder already check for the absent sweep.
- evidence: read
- severity: low
- fix: site/src/explainers/Time.tsx
- size: design
- cause: a required field for a replacement channel that can emit no value
- confidence: sure

## Files read

site/src/explainers/Patch.tsx
site/src/explainers/State.tsx
site/src/explainers/Time.tsx

<!-- done: 7 findings, files read: 3 -->
