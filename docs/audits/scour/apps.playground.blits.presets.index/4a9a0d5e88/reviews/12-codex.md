## The logo halo drops the rail sign’s local hue shift
- where: apps/playground/src/blits/presets/logo.ts:108 (logo composition)
- scenario: Open the logo preset, raise Hover, and move the pointer across the dots. The halo brightens them but their colors still come entirely from the board-wide rainbow. The rail logo this preset demonstrates also turns the hue of the dots weighted by the pointer halo, using the 60-degree hue contribution in site/src/live/logo.ts:62.
- evidence: read
- severity: low
- fix:
- size: design
- cause: the halo patch carries opacity and glow but omits the rail’s hue contribution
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
