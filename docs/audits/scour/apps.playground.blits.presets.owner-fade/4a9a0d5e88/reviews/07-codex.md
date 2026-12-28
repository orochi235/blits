## Pointer glow responds to the stage pointer even with the documented mouse input at zero
- where: apps/playground/src/blits/presets/pointer-glow.ts:20 (glow weight)
- scenario: Load Pointer Glow, leave the mouse level at 0, and point at a dot. The dot lights up after the slew rises because the weight takes the maximum of the pointer's local signal and the slider. Evaluating the preset's documented `slew(level('mouse'))` would leave every dot at zero for the same input. The preset documentation should show both inputs so a reader copying the weight gets the pointer-following effect.
- evidence: read
- severity: low
- fix: apps/playground/README.md
- size: line
- cause: preset documentation omits the pointer signal and the maximum
- confidence: sure

## Spring Retarget starts the top row outside the stage
- where: apps/playground/src/blits/presets/spring-retarget.ts:22 (spring patch)
- scenario: Load Spring Retarget at the start of the score. The renderer puts the top row no more than 40 px below the top of the canvas and adds the spring's initial -60 px Y offset. Its centers start at least 20 px above the canvas, so the top row is clipped or entirely missing until the spring moves it into view. The preset should start the subjects on the stage so their initial motion is visible.
- evidence: read
- severity: low
- size: line
- cause: initial upward offset exceeds the stage's top padding
- confidence: sure

## Files read

apps/playground/src/blits/presets/owner-fade.ts
apps/playground/src/blits/presets/pointer-glow.ts
apps/playground/src/blits/presets/span-fit.ts
apps/playground/src/blits/presets/spring-retarget.ts
apps/playground/src/blits/presets/stagger-wave.ts

<!-- done: 2 findings, files read: 5 -->
