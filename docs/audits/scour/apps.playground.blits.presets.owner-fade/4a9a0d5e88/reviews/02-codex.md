## The span fit grow cue starts with invisible dots
- where: apps/playground/src/blits/presets/span-fit.ts:15 (swing)
- scenario: Load Span Fit and scrub to the start of `grow`. Both endpoint stops explicitly write `scale: 0`, so the default multiplicative scale channel gives the dots zero radius at the start and shrinks them back toward zero. A growth pulse should start and end at the resting scale of 1.
- evidence: read
- severity: medium
- fix: 
- size: line
- cause: additive zero used as the multiplicative scale rest
- confidence: sure

## Pointer Glow does not respond to the stage pointer
- where: apps/playground/src/blits/presets/pointer-glow.ts:18 (composition c, glow voice)
- scenario: Load Pointer Glow and move the pointer across the stage during playback. The glow stays off because its weight reads only the `mouse` level, which starts at zero and changes through the transport slider. Stage pointer movement only updates `around` signals. The preset's name and level label suggest the pointer drives the glow, but the user has to move a separate slider.
- evidence: read
- severity: low
- fix: 
- size: line
- cause: slider-only input presented as pointer input
- confidence: sure

## Files read
apps/playground/src/blits/presets/owner-fade.ts
apps/playground/src/blits/presets/pointer-glow.ts
apps/playground/src/blits/presets/span-fit.ts
apps/playground/src/blits/presets/spring-retarget.ts
apps/playground/src/blits/presets/stagger-wave.ts

<!-- done: 2 findings, files read: 5 -->
