## The voice readout hides every pending hop during a quick idle restart
- where: site/src/live/guides/debugging.ts:159 (paint)
- scenario: Click Stop idle, Start idle, then Hop twice before the 1.2-second fade ends. The four older idle rows occupy the visible slots and the last row says “and 2 more,” so neither new hop shows its pending state, tags, or weight in the readout meant to demonstrate those values.
- evidence: read
- severity: low
- fix: site/src/live/guides/debugging.ts
- size: function
- cause: oldest voices fill the fixed row budget before pending cues are considered
- confidence: sure

## Frame updates clear text selections in the debugging readout
- where: site/src/live/guides/debugging.ts:171 (paint)
- scenario: With the lamps idling, select a voice row to copy it. The next animation frame replaces the text node and collapses the selection, even on frames where the text is identical. The focusable readout should let readers select and copy its diagnostics while the demo runs.
- evidence: read
- severity: low
- fix: site/src/live/guides/debugging.ts
- size: function
- cause: unconditional replacement of the readout text node
- confidence: sure

## Files read

site/src/live/guides/debugging.ts
site/src/live/guides/scrubbing.ts

<!-- done: 2 findings, files read: 2 -->
