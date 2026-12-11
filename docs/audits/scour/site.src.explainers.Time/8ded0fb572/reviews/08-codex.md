## The Patch explainer loses its plots at narrow mobile widths
- where: site/src/explainers/Patch.tsx:337 (Patch)
- scenario: A 190 px stage, reachable in a narrow viewport or at high browser zoom, gets a 129 px canvas from the 0.68 aspect. The rails and divider consume the first 110 px, leaving 19 px for the plots. After subtracting 24 px of padding both stacked plot heights are negative and the lower plot is clipped at the bottom. The function and keys plots should remain readable at that width.
- evidence: read
- severity: medium
- fix: same file
- size: line
- cause: fixed vertical padding and rails without a minimum stage height
- confidence: sure

## The step easing plot omits the final jump for jump-end
- where: site/src/explainers/Patch.tsx:157 (plot)
- scenario: Select Steps, set Steps to 1, and keep Jump at end. The easing is 0 until the right endpoint and 1 at that endpoint, but the easing square draws only a horizontal stroke at 0 all the way to the right edge and has no endpoint marker at 1. The plot should show that the curve reaches 1 at phase 1.
- evidence: read
- severity: low
- fix: same file
- size: function
- cause: only interval interiors are sampled when plotting steps
- confidence: sure

## The Patch trails disappear for the entire backward half of default playback
- where: site/src/explainers/Patch.tsx:212 (sampleTrail)
- scenario: Let the default Boomerang mode reach the end and play backward. Each decrease in frame time clears the sample list and the current point is sliced out before drawing, so the pucks have no trail throughout the return pass. Continuous reverse playback should leave a trail while discontinuous scrubs clear it.
- evidence: read
- severity: low
- fix: site/src/explainers/kit/scene.ts, site/src/explainers/kit/playhead.ts
- size: design
- cause: reverse playback is treated as a discontinuous seek
- confidence: sure

## The time traces show held values changing before the first new sample
- where: site/src/explainers/State.tsx:229 (State)
- scenario: With State's default uncapped 1.2 s gap, the lower spring holds through the shaded window and jumps on the first probe back. The plot joins the held and resumed samples with a slope that starts inside the window. The same interpolation affects B's count in Catch-up (Time.tsx:209) and the plain fade with the default 2000–4500 ms hide (Time.tsx:344). Each trace should show the held value through the gap and the change at the resumed probe or frame.
- evidence: read
- severity: low
- fix: site/src/explainers/Time.tsx, site/src/explainers/kit/draw.ts
- size: function
- cause: linear interpolation across a sampled hold and jump
- confidence: sure

## The two Hide Tab runs use independent mix clocks
- where: site/src/explainers/Time.tsx:354 (HideTab)
- scenario: Pause Hide Tab and use the debug panel to step the main mix. The other run is a separate Player with its own mix clock, so the panel can move one side independently even though the caption says they play on one clock. The repository requires several mixes in one demo to share a transport. Both sides should follow one playback clock while demonstrating their different handling of the simulated hidden interval.
- evidence: read
- severity: medium
- fix: site/src/explainers/kit/players.ts, site/src/explainers/kit/player.ts
- size: design
- cause: independent players supplied through the twin prop
- confidence: sure

## Files read

site/src/explainers/Patch.tsx
site/src/explainers/State.tsx
site/src/explainers/Time.tsx

<!-- done: 5 findings, files read: 3 -->
