## A square or saw wave can start on the wrong side of its jump
- where: src/gpu/runners/wave.ts:20 (blits_wave_cycle)
- scenario: Cue a square wave with phase 0.4999999, depth 1, and no kit at voice phase 0. The CPU returns +1. The start and its f32 encoding are both below 0.5, so wavePack accepts it, but the shader's quarter snap moves the start to 0.5 and returns -1. At voice phase 0 the documented discontinuity allowance does not apply.
- evidence: read
- severity: medium
- size: function
- cause: quarter snap includes start-offset error that the packing check does not model
- confidence: sure

## Square and saw jumps snap several f32 phase steps early
- where: src/gpu/runners/wave.ts:20 (blits_wave_cycle)
- scenario: With a square wave at the default one cycle and start, sample at an exact f32 voice phase of 0.49999988079071045. Its distance to 0.5 is four f32 steps below the boundary. The shader snaps to 0.5 and returns -1, while the CPU returns +1 at that phase and either adjacent f32 phase. The one-step jump allowance cannot cover the difference.
- evidence: read
- severity: medium
- size: function
- cause: quarter snap tolerance exceeds the allowed phase error
- confidence: sure

## Keys admit Béziers whose steep start magnifies voice-phase rounding
- where: src/gpu/runners/key-clock.ts:87 (keyClock)
- scenario: On a 1000 ms scalar keys patch, interpolate 0 to 1 between phases 0.9 and 0.91 with bezier [0, 1/3, 0, 2/3]. This ease gives the cube root of segment progress. At 900.000005 ms the CPU returns about 0.00794. The GPU voice phase rounds to the first stop and returns 0. The normalized curve passes the separate easing check, and the voice-clock check treats that segment as a straight line, for which the phase error is tiny. The eased segment needs to pass the voice-clock check.
- evidence: read
- severity: medium
- size: function
- cause: voice-clock rounding check ignores Bézier slope
- confidence: sure

## Keys skip the voice-clock rounding check where linear easing extrapolates
- where: src/gpu/runners/key-clock.ts:81 (keyClock)
- scenario: Interpolate a scalar from 0 to 1 over phases 0.9 to 0.901 using linear [[100, 1], [200, 2]]. The normalized easing is 100 times segment progress and is valid with both points beyond the segment start. At voice phase 0.9000000357627869 the CPU returns about 0.00358. The GPU packs the easing inputs to 0.9010000228881836 and 0.9020000100135803. The sample lands exactly one packed interval below the first input, so the shader extrapolates to 0. The checked region between the two easing points tolerates the error at its outputs of 100 to 200. The region near zero output needs its own check.
- evidence: read
- severity: medium
- size: function
- cause: voice-clock line check omits extrapolated portions
- confidence: sure

## Files read

src/gpu/runners/key-clock.ts
src/gpu/runners/keys-pack.ts
src/gpu/runners/keys.ts
src/gpu/runners/motion.ts
src/gpu/runners/wave.ts

<!-- done: 4 findings, files read: 5 -->
