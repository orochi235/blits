## The span-fit grow cue starts and ends at zero size
- where: apps/playground/src/blits/presets/span-fit.ts:15 (swing)
- scenario: Play the stock preset. At the start of the grow cue each dot has scale 0, and the dots shrink toward invisibility again before the cue hands off to spin. When grow stops contributing, the dots jump back to full size. The scale track should start and end at the ordinary dot size.
- evidence: read
- severity: medium
- fix: apps/playground/src/blits/presets/span-fit.ts
- size: line
- cause: zero used as the rest value for multiplicative scale
- confidence: sure

## The last letter's bob misses the entire shared fade-in
- where: apps/playground/src/blits/presets/owner-fade.ts:38 (owner fade composition)
- scenario: Play the stock preset at amount 1. The owner fades in from 300 to 700 ms, but the last letter has index 7 and its bob waits 420 ms on the owner's clock. Its bob can first contribute at 720 ms, after the owner is already at full weight, while warm and swell have been contributing during the fade. The preset promises to fade all three voices in together.
- evidence: read
- severity: low
- fix: apps/playground/src/blits/presets/owner-fade.ts
- size: line
- cause: the bob stagger exceeds the owner's fade-in duration
- confidence: sure

## Files read

apps/playground/src/blits/presets/owner-fade.ts
apps/playground/src/blits/presets/pointer-glow.ts
apps/playground/src/blits/presets/span-fit.ts
apps/playground/src/blits/presets/spring-retarget.ts
apps/playground/src/blits/presets/stagger-wave.ts

<!-- done: 2 findings, files read: 5 -->
