## The mix caption promises a simultaneous exit even after Ripple has finished
- where: site/src/explainers/Mix.tsx:199 (Mix)
- scenario: Keep the default 5000 ms mute time. Ripple starts at 1500 ms and its last subject's 1400 ms pass finishes at 4220 ms. The other four voices begin their mute at 5000 ms and leave after its ramp, but Ripple has already left. The caption and mix page say every voice leaves together, when only the voices still playing at mute time are faded together.
- evidence: read
- severity: low
- fix: site/src/pages/mix.mdx
- size: line
- cause: mute description ignores the one-shot voice's natural end
- confidence: sure

## Reach pips remain visible after their voices have left
- where: site/src/explainers/Mix.tsx:247 (Mix)
- scenario: Play the default configuration until mute ends at 6500 ms. The stage says every voice is done, yet every lamp still has its original colored reach pips. Ripple's pip also persists after its one-shot pass ends. The caption identifies these markers as the voices that reach the lamp, so voices that have left should no longer be shown as reaching it.
- evidence: read
- severity: low
- fix:
- size: function
- cause: pip membership uses only the static subject filter
- confidence: sure

## The lower spring rail clips its subject label
- where: site/src/explainers/State.tsx:121 (rails)
- scenario: Open the state explainer while the remote Archivo font is unavailable on a system using the Arial fallback. The right-aligned 13 px “Unprobed” label needs about 57 px, but its right edge is at x=54. The canvas clips the leading part of the label at every stage width.
- evidence: read
- severity: low
- fix:
- size: line
- cause: fixed label gutter is narrower than the fallback text
- confidence: likely

## The catch-up caption promises a jump even when the resumed probe falls in the same grid cell
- where: site/src/explainers/Time.tsx:164 (CatchUp)
- scenario: Set B's unprobed interval to 100 ms and Grid to 1000 ms. B is skipped from 1500 to 1600 ms. Its last probe before the gap and its first probe after the gap both sample the 1000 ms cell, so the first resumed probe adds nothing. The caption promises that the next probe hands it the whole gap and makes the hand jump. With a grid the jump depends on the rounded times and can be zero at resume.
- evidence: read
- severity: low
- fix: site/src/pages/time.mdx
- size: line
- cause: catch-up description assumes unquantized sampling
- confidence: sure

## The catch-up plot draws part of the first resumed step inside the unprobed window
- where: site/src/explainers/Time.tsx:212 (CatchUp)
- scenario: Leave Grid off and scrub across the end of the default B gap at 3700 ms. B holds its last count throughout the shaded stretch and advances only at the first resumed probe. The chart joins the last frozen sample straight to the resumed value, so the final dotted segment climbs before the window ends. The hold should extend to the first resumed sample and the increase should appear as a jump there, as it does in the state explainer.
- evidence: read
- severity: low
- fix:
- size: function
- cause: linear connection across a discontinuous catch-up step
- confidence: sure

## Files read

site/src/explainers/Mix.tsx
site/src/explainers/State.tsx
site/src/explainers/Time.tsx

<!-- done: 5 findings, files read: 3 -->
