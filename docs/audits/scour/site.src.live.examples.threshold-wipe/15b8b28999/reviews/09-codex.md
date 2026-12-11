## Stopping crossfade leaves its dots and button mounted
- where: site/src/live/examples/crossfade.ts:42 (demo setup)
- scenario: Mount the demo and invoke the returned stop function → the loop and click listener are removed, but the row and Switch button stay in the root. Mounting in the same root again appends a second row and button alongside the inert originals. Stopping should remove the elements created by setup.
- evidence: read
- severity: medium
- fix:
- size: line
- cause: missing DOM cleanup registrations
- confidence: sure

## Inactive particle rounds become visible as the demo settles
- where: site/src/live/examples/burst.ts:20 (SPARK)
- scenario: Switch tabs while Auto is running → the loop lowers the mix's gain, which weights each `mul()` alpha toward 1. The zero-alpha sparks from the five inactive rounds become visible at their launch points, and at zero gain even the active sparks collapse into opaque dots. Settling should fade the particles out while keeping inactive rounds invisible.
- evidence: read
- severity: medium
- fix:
- size: line
- cause: particle opacity has an opaque rest value
- confidence: sure

## The sequence freezes mid-motion when the window loses focus
- where: site/src/live/examples/sequence.ts:146 (clock)
- scenario: Switch tabs while the first bar is sliding → the clock wrapper exposes rebase and timestamp only, so the loop finds no mix to settle and cancels the frame immediately. The bars stay at their current offsets instead of easing to rest over the prescribed focus settle.
- evidence: read
- severity: medium
- fix:
- size: line
- cause: clock wrapper hides the current mix from focus settling
- confidence: sure

## Mode changes while paused retain mixes without a bound
- where: site/src/live/examples/threshold-wipe.ts:317 (demo frame)
- scenario: Pause the sweep, then repeatedly alternate between hardMix and vividLight while comparing the same position. Every click creates and retains another mix. The playback timestamp stays fixed and pruning deliberately keeps every pick at the oldest reachable timestamp, so no amount of paused switching expires any of those mixes. Retention should be bounded even when sweep time stands still.
- evidence: read
- severity: medium
- fix:
- size: design
- cause: retained mode mixes are aged by playback time alone
- confidence: sure

## Files read
site/src/live/examples/burst.ts
site/src/live/examples/crossfade.ts
site/src/live/examples/glow.ts
site/src/live/examples/inks.ts
site/src/live/examples/retheme.ts
site/src/live/examples/reveal.ts
site/src/live/examples/sequence.ts
site/src/live/examples/threshold-wipe.ts

<!-- done: 4 findings, files read: 8 -->
