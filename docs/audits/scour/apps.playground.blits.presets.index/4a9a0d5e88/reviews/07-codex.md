## The logo preset loses additive hue contributions during hover
- where: apps/playground/src/blits/presets/logo.ts:92 (logo composition)
- scenario: Set hover to 1 and play the logo through a scheduled hue sweep. The rainbow takes over the color channel, so the underlying sweep stops affecting the dots. At a fixed phase, moving the halo across a dot changes its light but leaves its hue unchanged. The rail sign adds its scheduled hue, rainbow turn, and distance-weighted halo turn on the same angle channel, so both the sweep and pointer position still affect hue during hover.
- evidence: read
- severity: low
- size: design
- cause: replacement colors stand in for additive hue turns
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
