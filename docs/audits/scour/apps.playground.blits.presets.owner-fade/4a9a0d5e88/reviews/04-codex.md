## The span's grow voice shrinks the dots to zero at its endpoints
- where: apps/playground/src/blits/presets/span-fit.ts:15 (swing)
- scenario: Play span fit from the beginning. The grow voice writes scale 0 at its first stop and approaches 0 again at its last stop. The default multiplicative scale folds those values directly at full weight, collapsing the dots instead of starting and returning at their normal size.
- evidence: read
- severity: medium
- fix:
- size: line
- cause: additive rest used for multiplicative scale
- confidence: sure

## Files read

apps/playground/src/blits/presets/owner-fade.ts
apps/playground/src/blits/presets/pointer-glow.ts
apps/playground/src/blits/presets/span-fit.ts
apps/playground/src/blits/presets/spring-retarget.ts
apps/playground/src/blits/presets/stagger-wave.ts

<!-- done: 1 findings, files read: 5 -->
