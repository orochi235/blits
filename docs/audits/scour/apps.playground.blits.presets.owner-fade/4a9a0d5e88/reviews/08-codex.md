## The pointer glow preset responds at slider zero, unlike its documented weight expression
- where: apps/playground/src/blits/presets/pointer-glow.ts:20 (preset weight)
- scenario: Load pointer glow with its default mouse level of 0, move the pointer onto a dot, and let the mix advance. The dot gains a halo and tint because `peak` takes the pointer signal into account. The expression shown in the README preset table, `slew(level('mouse'))`, reads only the zero slider value and cannot reproduce that response.
- evidence: read
- severity: low
- fix: apps/playground/README.md
- size: line
- cause: preset table omits the pointer signal
- confidence: sure

## Files read

apps/playground/src/blits/presets/owner-fade.ts
apps/playground/src/blits/presets/pointer-glow.ts
apps/playground/src/blits/presets/span-fit.ts
apps/playground/src/blits/presets/spring-retarget.ts
apps/playground/src/blits/presets/stagger-wave.ts

<!-- done: 1 findings, files read: 5 -->
