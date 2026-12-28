## Picking a ledger subject rebuilds the mix being inspected
- where: site/src/explainers/Mix.tsx:200 (Mix)
- scenario: Use the debug panel to pause the mix or change its rate, then click another lamp column to inspect its contributions. The click changes the scene config, so Explainer builds a new Player, closes the existing mix and seeks a fresh run at the displayed time. The selection should change which subject the ledger reads on the existing run. It currently discards the inspected mix's playback state and history. The Ledger subject slider takes the same path.
- evidence: read
- severity: medium
- fix: site/src/explainers/kit/Explainer.tsx, site/src/explainers/kit/player.ts
- size: design
- cause: ledger selection is part of mix construction config
- confidence: sure

## Catch-up trace draws the returning counter advancing while it is unprobed
- where: site/src/explainers/Time.tsx:212 (CatchUp)
- scenario: Run the default 2.2 s gap with Grid off. B's retained samples are flat until the first probe at or after 3.7 s, when the count jumps. Its trace connects the last frozen sample directly to the resumed value, so the last, dotted segment of the shaded window slopes upward. At the jump the trace should stay flat up to the returning sample's time, then show the change there, as the State explainer does.
- evidence: read
- severity: low
- fix:
- size: function
- cause: missing pre-jump point at the resume time
- confidence: sure

## Hide-tab caption promises a delay for voices that already finished
- where: site/src/explainers/Time.tsx:369 (HideTab)
- scenario: Set “Hide the tab at” to 6 s. The once-only sweep ends by 4 s and the fade reaches full level by 3 s in both runs. The caption says that with rebase both resume and finish later, although at this setting neither motion has anything left to finish. The promise should apply only to motion still in progress at hide time.
- evidence: read
- severity: low
- fix:
- size: line
- cause: caption assumes both motions are unfinished
- confidence: sure

## State trace shows intermediate targets the spring never received
- where: site/src/explainers/State.tsx:242 (State)
- scenario: Play through a goal flip around 1.5 s. The rail post and the spring switch directly from 1 to 0, but the dashed target trace connects the last 1 to the first 0 with a diagonal. It therefore depicts intermediate goals between the samples even though the goal is held until the flip. The target trace should show a step, with the old goal held until the new one takes effect.
- evidence: read
- severity: low
- fix:
- size: function
- cause: linear interpolation of a stepwise target
- confidence: sure

## Catch-up caption says a grid limits each update to one cell
- where: site/src/explainers/Time.tsx:165 (CatchUp)
- scenario: Set Grid to 100 ms and leave B unprobed for the default 2200 ms. On return its tally advances by roughly 22 cells in a single step, even though the caption says every hand ticks once a cell and each step is handed a whole cell. An ordinary delayed animation frame can also cross several cells for A and C. The grid makes the delta a multiple of the cell size and does not issue one step per missed cell.
- evidence: read
- severity: low
- fix:
- size: line
- cause: caption conflates time quantization with fixed stepping
- confidence: sure

## Files read

site/src/explainers/Mix.tsx
site/src/explainers/State.tsx
site/src/explainers/Time.tsx

<!-- done: 5 findings, files read: 3 -->
