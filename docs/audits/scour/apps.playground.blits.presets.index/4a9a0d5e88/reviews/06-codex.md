## The logo rainbow snaps on and off despite its eased hover weight
- where: apps/playground/src/blits/presets/logo.ts:87 (logo composition, rainbow voice)
- scenario: Play the logo preset and move hover from 0 to 1, then back to 0. The word keeps its ordinary hue until the rainbow crosses the color channel's on threshold, when it jumps to the full rainbow color. It jumps back at the off threshold. The authored 150 ms rise and 500 ms fall should ease the transition between the two colors.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: independent rainbow voice uses rest-less color replacement
- confidence: sure

## The blend preset applies its full tint on the first nonzero frame of a 300 ms fade
- where: apps/playground/src/blits/presets/blend.ts:11 (stop)
- scenario: Start the preset at the default slide value and watch the leftmost column. It selects only the warm blend stop. At time zero the dot has the stage color, then on the first frame with positive fade weight it turns fully warm. Its tint should ease in over the authored 300 ms. With Loop enabled, the same jump occurs when playback returns to the start.
- evidence: read
- severity: low
- fix:
- size: line
- cause: default replacement color discards the blend's fade coverage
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
