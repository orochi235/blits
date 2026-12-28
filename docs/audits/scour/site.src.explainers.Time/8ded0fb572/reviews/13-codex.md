## Choosing a ledger subject discards the live mixes and their history
- where: site/src/explainers/Mix.tsx:200 (Mix)
- scenario: With the debug panel open, change the running mix's rate or pause it in the panel, then click another lamp column to inspect it. The click changes the scene config, and usePlayers closes the main and solo mixes and makes fresh ones. The panel loses the original mix and its history, and the replacement runs with its default rate. A ledger subject change only needs to select another subject on the existing run.
- evidence: read
- severity: medium
- fix: site/src/explainers/kit/Explainer.tsx, site/src/explainers/kit/player.ts
- size: design
- cause: ledger selection is coupled to playback configuration
- confidence: sure

## The mute caption promises that already-finished voices leave at mute time
- where: site/src/explainers/Mix.tsx:199 (Mix)
- scenario: Leave Mute at its default 5000 ms. Ripple's last pass ends at 1500 + 11 × 120 + 1400 = 4220 ms, before mute runs. The remaining voices fade from 5000 to 6500 ms. The caption and Mix page say every voice leaves together, but mute only fades the voices still present.
- evidence: read
- severity: low
- fix: site/src/pages/mix.mdx
- size: line
- cause: caption treats a finite voice as still live at mute time
- confidence: sure

## The spring target trace shows ramps between two fixed target positions
- where: site/src/explainers/State.tsx:242 (State)
- scenario: Play or scrub across 1500 ms. The patch target flips from 1 to 0 and the dashed posts jump, but the dashed trace joins the two samples diagonally and shows intermediate targets the spring never used. A held segment followed by a jump would match the patch, as the unprobed spring's return already does in this drawing.
- evidence: read
- severity: low
- fix:
- size: function
- cause: linear interpolation of a discrete target
- confidence: sure

## The grid caption promises single-cell steps even when B skips many cells
- where: site/src/explainers/Time.tsx:165 (CatchUp)
- scenario: Set Grid to 1000 ms and leave B unprobed for the default 2200 ms. B last samples at 1000 ms before the gap and samples at 3000 ms when probing resumes near 3700 ms. Its next step receives 2000 ms and its dial gains two seconds at once, although the caption says each step gets one cell or nothing.
- evidence: read
- severity: low
- fix: site/src/pages/time.mdx
- size: line
- cause: the explanation omits gaps spanning multiple grid cells
- confidence: sure

## Catch-up traces draw a ramp where B's dial jumps
- where: site/src/explainers/Time.tsx:212 (CatchUp)
- scenario: Play with the default unprobed interval. B's last held count connects directly to its first post-gap count, so the dotted trace rises before B is probed again. The dial holds and then jumps. With a nonzero grid, the same interpolation also shows intermediate counts immediately before ordinary grid ticks. The trace should hold the old count until the sample that changes it.
- evidence: read
- severity: low
- fix:
- size: function
- cause: raw samples are connected linearly across discontinuities
- confidence: sure

## The hidden-tab trace shows the sweep and fade advancing before the tab returns
- where: site/src/explainers/Time.tsx:340 (run)
- scenario: Set Hide the tab at to 1000 ms and Hidden for to 1000 ms. In the run without rebase, the last recorded hidden pose and the first resumed pose are joined by dotted diagonals leading up to the new sweep and fade values. The lamp actually holds through the hidden stretch and jumps on the first sync back. The trace should keep the old values through the last hidden interval and put the change at that sync.
- evidence: read
- severity: low
- fix:
- size: function
- cause: the trace interpolates across the first sync after the gap
- confidence: sure

## Files read

site/src/explainers/Mix.tsx
site/src/explainers/State.tsx
site/src/explainers/Time.tsx

<!-- done: 6 findings, files read: 3 -->
