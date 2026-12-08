## Bounded glow's shimmer flashes when playback loops
- where: apps/playground/src/blits/presets/bounded-glow.ts:7 (c)
- scenario: Open bounded glow and leave the default loop enabled → at the 4000 ms wrap, even the unstaggered top-left dot jumps from about 0.72 opacity back to 0.55, interrupting the continuously looping shimmer. Dots with positive stagger can also return to their pre-start opacity at the wrap.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: score length and staggered shimmer are not configured for a continuous loop
- confidence: sure

## Logo's rainbow jumps in hue when playback loops
- where: apps/playground/src/blits/presets/logo.ts:90 (c)
- scenario: Set hover to 1 before playback and let the default loop run through 24 seconds → the rainbow restarts at phase 0 after ending the lap near phase 0.6. At column 0 that jumps about 216 degrees in the authored hue turn instead of continuing the sweep into the next frame.
- evidence: read
- severity: medium
- fix:
- size: line
- cause: rainbow period does not divide the score length
- confidence: sure

## Marks and hits shows a false opacity contribution for the event counter
- where: apps/playground/src/blits/presets/marks-hits.ts:109 (c)
- scenario: Open the Flow view for marks and hits → it shows count wired to opacity and opacity wired to the pose. Count's sampling function always returns an empty object, and its step only sends events, so count never contributes opacity. No other voice in the preset writes opacity.
- evidence: read
- severity: low
- fix:
- size: line
- cause: event-only patch declares a channel it never writes
- confidence: sure

## Files read

apps/playground/src/blits/presets/anchors.ts
apps/playground/src/blits/presets/backward.ts
apps/playground/src/blits/presets/blend.ts
apps/playground/src/blits/presets/bounded-glow.ts
apps/playground/src/blits/presets/crossfade.ts
apps/playground/src/blits/presets/fold-rules.ts
apps/playground/src/blits/presets/freeze-handover.ts
apps/playground/src/blits/presets/index.ts
apps/playground/src/blits/presets/logo.ts
apps/playground/src/blits/presets/marks-hits.ts

<!-- done: 3 findings, files read: 10 -->
