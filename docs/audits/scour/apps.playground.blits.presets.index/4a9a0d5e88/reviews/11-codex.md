## The “from the middle” sweep starts at a pass boundary
- where: apps/playground/src/blits/presets/backward.ts:35 (backward composition)
- scenario: Open the backward preset and play through its 500 ms cue. The unstaggered first dot in the “from the middle” row starts at 1,000 ms of a 1,000 ms sweep, which is phase zero of the second pass. Its opening pose and following motion match the corresponding forward dot until the shorter playback runs out. To demonstrate entering a sweep halfway through, the dot should start at phase 0.5, already raised and turned.
- evidence: read
- severity: low
- fix:
- size: line
- cause: initial seek equals the sweep period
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

<!-- done: 1 findings, files read: 10 -->
