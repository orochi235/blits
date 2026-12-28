## The easing marker misses the first step of a jump-start curve
- where: site/src/explainers/Patch.tsx:360 (Patch)
- scenario: Select steps with Jump set to start and scrub to the beginning. With four steps the easing curve starts at 0.25, but the moving dot is drawn at 0 because it bypasses the curve at the endpoint. The dot on the raw easing plot should show the easing function's value.
- evidence: read
- severity: low
- fix:
- size: line
- cause: forced easing endpoint
- confidence: sure

## The puck trail shows motion the voice never played
- where: site/src/explainers/Patch.tsx:201 (trailOf)
- scenario: Use the debug panel to seek a patch voice from near the start to halfway through its pass. The rail immediately draws ten intermediate ghosts from just before the destination, although the voice jumped there in one operation. Reversing the voice likewise flips the trail to the other side before it has played those samples.
- evidence: read
- severity: medium
- fix:
- size: design
- cause: reconstructed trail from current phase and rate
- confidence: sure

## The comparison marker follows the selected handover's weight
- where: site/src/explainers/Role.tsx:122 (Role)
- scenario: At the halfway point, lower B's weight in the selected handover through the debug panel. Comparison B still gives its separate subject half weight, and that subject's lamp still shows its halfway value. The open comparison marker nevertheless moves horizontally with selected B. Its x coordinate should still show the comparison handover's own weight.
- evidence: read
- severity: low
- fix:
- size: function
- cause: shared marker coordinate for two independent handovers
- confidence: sure

## Losing focus changes the plotted weight at a past sample
- where: site/src/explainers/Voice.tsx:129 (Voice)
- scenario: Leave the tab while a dot is at full weight. The stage settles on the held frame, and the trace replaces its last recorded weight with the settled pose, creating a dip at the same timestamp even though the voice clock did not advance. The trace of the weights played should retain the recorded sample.
- evidence: read
- severity: low
- fix:
- size: line
- cause: settled display pose substituted for recorded history
- confidence: sure

## One of the logo's hue changes reaches all five swatches at once
- where: site/src/explainers/Home.tsx:47 (tint)
- scenario: Watch the second hue turn, from 45° to 150°. The brand schedule staggers this turn vertically on the logo, but Home gives all five swatches y = 0, so their colors turn together. The patch's description says each change sweeps across the swatches.
- evidence: read
- severity: low
- fix:
- size: function
- cause: single-row coordinates collapse a vertical sweep
- confidence: sure

## A partially covered tint fades toward the stage instead of the swatch's own color
- where: site/src/explainers/Home.tsx:110 (Home)
- scenario: Let focus loss settle a tinted swatch or lower Tint's weight in the debug panel. At small positive coverage the swatch is almost transparent because the CSS tint is drawn directly over the stage. At zero coverage it jumps to the solid fallback color. Tint coverage should blend continuously into the untinted swatch.
- evidence: read
- severity: low
- fix:
- size: function
- cause: fallback color is drawn only at zero coverage
- confidence: sure

## A Tint voice seek leaves the logo turning at the old phase
- where: site/src/explainers/Home.tsx:68 (scene.attach)
- scenario: Open the debug panel on Home and seek the main mix's Tint handle forward by one hue interval. The swatches change hue while the logo retains its original phase. The logo reads Tint's elapsed time only when it joins the transport, so both continue at the new offset even though the shared clock is intended to keep them in step.
- evidence: read
- severity: low
- fix: site/src/explainers/hues.ts, site/src/live/logo.ts
- size: design
- cause: common transport with independent voice phases
- confidence: sure

## Files read

site/src/explainers/Home.tsx
site/src/explainers/Patch.tsx
site/src/explainers/Role.tsx
site/src/explainers/Voice.tsx
site/src/explainers/hues.ts
<!-- done: 7 findings, files read: 5 -->
