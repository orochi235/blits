## The step plots omit the exact values returned at keyframes and endpoints
- where: site/src/explainers/Patch.tsx:156 (plot)
- scenario: Choose Steps, set Steps to 1 and Jump to start, then scrub to phase 0. The keys patch returns its first stop value of 0, so the black marker and puck are at 0, while the plotted plateau starts at 1 at that same phase. With Jump set to end, the easing plot similarly draws its final plateau through 1 even though the easing marker at 1 reads 1 instead of the plateau's value of 0.
- evidence: read
- severity: medium
- size: function
- cause: midpoint samples drawn through both interval boundaries
- confidence: sure

## The two Hide Tab runs can get out of step
- where: site/src/explainers/Time.tsx:352 (HideTab)
- scenario: Open the debug panel and pause or change the rate of one Hide Tab run. The two named mixes have independent clocks, so they reach the hide and return markers at different times or one remains stopped while the other continues. The caption promises one clock and the comparison needs a common playhead to isolate the effect of rebase.
- evidence: read
- severity: medium
- fix: site/src/explainers/kit/players.ts, site/src/explainers/kit/player.ts
- size: design
- cause: independent playheads and mix clocks for the two runs
- confidence: sure

## The rebased sweep can still be running when the comparison ends
- where: site/src/explainers/Time.tsx:239 (hideDuration)
- scenario: Set Hide the tab at to 3500 ms and Hidden for to 4000 ms, then play forward at about 30 fps. A last frame at 3466.7 ms and a first frame back at 7500 ms leave a 4033.3 ms gap for rebase to remove. The rebased sweep needs about 8033.3 ms of run time to end, while the playhead stops or reverses at about 8016.7 ms. The viewer can miss the rebased sweep finishing.
- evidence: read
- severity: medium
- size: design
- cause: run length budgets one 60 Hz frame for a gap measured between live frames
- confidence: likely

## The patch trails disappear throughout the backward half of Boomerang
- where: site/src/explainers/Patch.tsx:204 (sampleTrail)
- scenario: Leave the default Boomerang repeat mode running. The pucks have trails as the playhead advances. As soon as playback reverses, every new frame has a lower run time, so the trail resets to one sample and the draw path drops that sample. The pucks keep moving without the advertised trails. The trail motion is implemented in the draw path using frame timestamps and opacity arithmetic instead of voices.
- evidence: read
- severity: low
- size: design
- cause: draw-time trail history assumes forward playback
- confidence: sure

## The patch trails stay lit after the explainer settles
- where: site/src/explainers/Patch.tsx:266 (rail)
- scenario: Switch browser windows while both pucks are moving. The shared explainer settles the live values while it holds the frame time still. The rail keeps drawing the earlier ghosts at their original positions and opacity even after the 400 ms settle completes.
- evidence: read
- severity: low
- size: function
- cause: ghost opacity and history ignore the settle weight
- confidence: sure

## The spring display pins large rebounds to the end of the scale
- where: site/src/explainers/State.tsx:95 (squash)
- scenario: Leave the cap uncapped and set Left unprobed for to 1600 ms. B returns after the target has changed back to 1, and the long Euler step can throw it hundreds of units to the right. Positions above 102 all map to the same pixel, so the weight and graph stay on the edge across distinct positions in the rebound even though the numeric readout changes.
- evidence: read
- severity: low
- size: function
- cause: hard cutoff in the off-scale display transform
- confidence: likely

## The plot labels fall below their panels on narrow screens
- where: site/src/explainers/Patch.tsx:340 (Patch)
- scenario: Open the Patch page in a 280 px viewport. The site's mobile padding leaves a 248 px canvas, so the 169 px stage leaves about 17.5 px for each left plot. Both titles are drawn on a baseline 18 px down, below their plot borders, and the title text covers much of the short plotting area.
- evidence: read
- severity: low
- size: function
- cause: plot height has no minimum despite fixed rail and label sizes
- confidence: sure

## Settling the spring view moves the target post away from its actual target
- where: site/src/explainers/State.tsx:73 (scene)
- scenario: Switch windows during a stretch when the spring's target is 1. The mix stops on that frame and the recorded dashed trace keeps showing 1. The explainer nevertheless scales the sum channel called goal toward zero as it settles, so the dashed posts slide to 0 even though the spring's step has kept the target at 1.
- evidence: read
- severity: low
- size: function
- cause: spring target displayed through a channel that scales during settling
- confidence: sure

## Files read

site/src/explainers/Patch.tsx
site/src/explainers/State.tsx
site/src/explainers/Time.tsx

<!-- done: 8 findings, files read: 3 -->
