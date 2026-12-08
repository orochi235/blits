## The logo halo omits the rail's hue shift
- where: apps/playground/src/blits/presets/logo.ts:108 (halo voice)
- scenario: Set hover to 1 and move the pointer over the word. The dots under it gain opacity and glow but keep the same rainbow colors they have with the pointer elsewhere at the same score time. The rail's halo also contributes a 60-degree hue turn weighted by proximity, which should follow the pointer along with the light.
- evidence: read
- severity: low
- fix:
- size: design
- cause: halo patch carries light and glow but omits the hue contribution
- confidence: sure

## The logo rainbow replaces the scheduled hue instead of turning it
- where: apps/playground/src/blits/presets/logo.ts:92 (rainbow voice)
- scenario: Set hover to 1 and let the slew settle during the second scheduled shade. The rainbow renders turns of brand green from its own phase and column alone. On the rail the rainbow and the scheduled hue both contribute to the same angle channel, so the rainbow should retain the scheduled shade's hue offset.
- evidence: read
- severity: low
- fix:
- size: design
- cause: rainbow and scheduled hue are authored as absolute replacement colors
- confidence: sure

## The logo score wraps partway through a rainbow turn
- where: apps/playground/src/blits/presets/logo.ts:31 (logo composition)
- scenario: Keep the rainbow visible and play through the default score loop. The 24,000 ms score ends 1,500 ms into a 2,500 ms rainbow pass. Wrapping the score resets that phase from 0.6 to 0, so the rainbow jumps by 216 degrees instead of continuing its turn. A score length that contains whole passes of both hue cycles would preserve the seam.
- evidence: read
- severity: low
- fix:
- size: line
- cause: score length is a multiple of only one color period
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
