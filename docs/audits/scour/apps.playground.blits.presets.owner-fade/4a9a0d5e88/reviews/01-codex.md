## Span fit makes the dots vanish at the start of the grow voice
- where: apps/playground/src/blits/presets/span-fit.ts:15 (swing)
- scenario: Play the unedited Span Fit preset from the beginning. The grow voice writes scale 0 at its first keyframe and approaches 0 again at its last keyframe. With the default multiplicative scale fold, the stage draws dots at zero radius at the start and tiny near both ends. The growth pulse should start and return to the normal dot size, whose scale factor is 1.
- evidence: read
- severity: medium
- fix:
- size: line
- cause: zero used as the rest for multiplicative scale
- confidence: sure

## Pointer Glow stays dark when the pointer moves over the stage
- where: apps/playground/src/blits/presets/pointer-glow.ts:18 (c)
- scenario: Select Pointer Glow, leave the mouse slider at its default zero, and move the pointer over the running stage. The glow never rises because the voice reads only the slider and the stage pointer updates only signals built with around(). The preset's named interaction should drive the glow and exercise its rise and fall without requiring the slider.
- evidence: read
- severity: low
- fix:
- size: line
- cause: glow weight reads an unbound pointer proxy
- confidence: likely

## Files read

apps/playground/src/blits/presets/owner-fade.ts
apps/playground/src/blits/presets/pointer-glow.ts
apps/playground/src/blits/presets/span-fit.ts
apps/playground/src/blits/presets/spring-retarget.ts
apps/playground/src/blits/presets/stagger-wave.ts

<!-- done: 2 findings, files read: 5 -->
