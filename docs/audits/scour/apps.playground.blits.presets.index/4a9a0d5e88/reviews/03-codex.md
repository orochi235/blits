## The logo rainbow switches hues abruptly as hover fades in or out
- where: apps/playground/src/blits/presets/logo.ts:87 (logo composition)
- scenario: Raise hover from 0 to 1 or lower it again → the halo ramps, but the whole stage switches between the base hues and the rainbow when the rainbow's weight crosses the color channel's switch band. The color handoff should follow the authored slew.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: independent weighted color writers use the default replacement fold, which gates weight instead of interpolating it
- confidence: sure

## The logo rainbow jumps when playback loops
- where: apps/playground/src/blits/presets/logo.ts:90 (logo composition)
- scenario: With hover raised, let the default looping playback cross 24,000 ms → the rainbow resets from roughly 216 degrees into its turn to 0 degrees. The rainbow's repeating rotation should be continuous across the score loop.
- evidence: read
- severity: medium
- fix:
- size: line
- cause: the 2,500 ms rainbow period does not divide the 24,000 ms score length
- confidence: sure

## The bounded glow shimmer jumps in opacity at the score loop
- where: apps/playground/src/blits/presets/bounded-glow.ts:7 (bounded glow composition)
- scenario: Let the preset run with looping enabled. Just before 4,000 ms the first dot is one second into its 1,500 ms shimmer pass, at about 0.72 opacity. At the wrap it goes straight back to 0.55 instead of continuing smoothly. Dots with a positive stagger also return to their waiting state at the wrap.
- evidence: read
- severity: low
- fix:
- size: function
- cause: the score resets on a nonmatching shimmer phase and reintroduces each dot's stagger delay
- confidence: sure

## The bounded glow's tint snaps on and off inside its eased radius
- where: apps/playground/src/blits/presets/bounded-glow.ts:42 (bounded glow composition)
- scenario: Move the pointer slowly across the stage → nearby dots ease in scale and glow, but their tint flips from the stage color to yellow at the replacement channel's switch band. The tint should ease along with the other attributes of the same spotlight.
- evidence: read
- severity: low
- fix:
- size: function
- cause: the default replacement color rule treats the eased spatial weight as a switch
- confidence: sure

## The freeze handover drops the rise color abruptly during its fade
- where: apps/playground/src/blits/presets/freeze-handover.ts:28 (freeze handover composition)
- scenario: Play through the handover at 2,000 ms → the raised letters slide down under the 400 ms fade, but their gold color cuts to the stage color mid-fade. The incoming drop only writes turn, so it supplies no color for a continuous handoff.
- evidence: read
- severity: low
- fix:
- size: function
- cause: the outgoing voice writes to a replacement color channel with no rest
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
<!-- done: 5 findings, files read: 10 -->
