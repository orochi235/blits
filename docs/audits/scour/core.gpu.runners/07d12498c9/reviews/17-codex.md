## A square or saw wave can start on the wrong side of its half-cycle jump
- where: src/gpu/runners/wave.ts:14 (blits_wave_cycle)
- scenario: Cue a square wave with a depth of 1, zero rest and an initial phase of 0.4999999. At voice phase zero, wavePack accepts it because the f32 phase is still below 0.5. The GPU then snaps it to 0.5 within its arithmetic error threshold and returns -1, while the CPU returns +1. This is the initial sample, where the discontinuity allowance does not apply.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: initial phase guard checks rounding before quarter snapping
- confidence: sure

## Keys can flatten a linear easing across an entire segment after its points round together
- where: src/gpu/runners/key-clock.ts:66 (keyClock)
- scenario: Key a scalar from 0 at phase 0.5 to 1 at phase 0.515625 with the second stop using `{ linear: [[0.5, 0.5], [0.5000009536743164, 0.5000009536743164]] }`. The easing is the identity, including its extrapolated lines. Both points map to the same f32 voice phase, 0.5078125. The guard compares only their outputs, which differ by less than 0.000001, so it accepts the pack. At phase 0.50390625 the GPU returns 0.5 through its equal-input branch, while the CPU returns 0.25.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: remapped point validation omits extrapolation to the stop phases
- confidence: sure

## Keys validate Bézier timing as if progress were linear after mapping it to the voice clock
- where: src/gpu/runners/key-clock.ts:87 (keyClock)
- scenario: Key a scalar from 0 at phase 0.5 to 1 at phase 0.515625 with a Bézier easing of `[0, 1, 0, 1]`. The unscaled curve and the segment's straight-line timing check both pass. Seeking to phase `0.5 + 2 ** -26` makes the GPU round to the first stop and return 0. The CPU evaluates local progress `2 ** -20` through the curve and returns about 0.029. The Bézier is continuous, and its steep start amplifies the voice-phase rounding beyond the output tolerance.
- evidence: read
- severity: low
- fix:
- size: function
- cause: composed Bézier timing is checked using straight-line output
- confidence: sure

## Files read

src/gpu/runners/key-clock.ts
src/gpu/runners/keys-pack.ts
src/gpu/runners/keys.ts
src/gpu/runners/motion.ts
src/gpu/runners/wave.ts

<!-- done: 3 findings, files read: 5 -->
