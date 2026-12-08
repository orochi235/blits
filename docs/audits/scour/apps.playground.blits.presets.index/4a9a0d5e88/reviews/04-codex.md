## The logo rainbow replaces the rail's scheduled hue
- where: apps/playground/src/blits/presets/logo.ts:92 (rainbow patch)
- scenario: Set hover to 1 and let it settle. At the same rainbow phase in two different portions of the sign's 24-second hue schedule, a given column gets the same replacement color. The rail adds the rainbow's hue turn to the scheduled turn, so those portions should stay visually distinct. The rail's halo also adds a local hue turn, while the preset's halo changes only opacity and glow.
- evidence: read
- severity: medium
- fix: apps/playground/src/blits/kit.ts, apps/playground/src/blits/stages/draw.ts
- size: design
- cause: absolute color replacement for additive hue effects
- confidence: sure

## The logo rainbow jumps when the default playback loops
- where: apps/playground/src/blits/presets/logo.ts:31 (logo composition)
- scenario: Leave loop enabled, set hover to 1, and play through 24 seconds. The rainbow's 2500 ms period is at phase 0.6 just before the score wraps and near phase 0 just after it wraps. This resets the hue rotation on every column at once while the rail's rainbow continues cycling.
- evidence: read
- severity: low
- fix:
- size: line
- cause: score length covers a fractional number of rainbow cycles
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

<!-- done: 2 findings, files read: 10 -->
