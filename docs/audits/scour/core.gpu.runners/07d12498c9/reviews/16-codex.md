## Square and saw waves can start on the wrong side of a jump
- where: src/gpu/runners/wave.ts:18 (blits_wave_cycle)
- scenario: Cue a square wave with phase 0.4999999 and depth 1 and read exactly at the start. The packed phase stays below 0.5 and passes wavePack's check, but the shader snaps it to 0.5 and returns -1. The CPU returns +1. This happens at voice phase zero, where the one-f32-step allowance does not apply. The same snap also advances in-pass jumps by more than that allowance. With one cycle, no start offset, a 1000 ms pass and a read at 499.99985 ms, the GPU snaps up to the half-cycle while the CPU remains below it even one f32 time step later.
- evidence: read
- severity: medium
- fix: src/gpu/runners/wave.ts
- size: function
- cause: quarter-cycle snap is wider than the allowed timing error and is missing from the initial phase check
- confidence: sure

## Delayed keys can pass the GPU precision check with an inaccurate extrapolated easing
- where: src/gpu/runners/key-clock.ts:81 (keyClock)
- scenario: Key a sum channel from 0 to 0.1 over 1000 ms with a 900 ms track delay and ease { linear: [[0, 0.5], [1, 0.500244140625]] }. The mapped knots are near 0.95 and 0.950024414. The rounding error passes the check between those knots, but the easing extends their line all the way back to the start of the segment. At 910 ms the CPU gives -163.84 and the GPU gives about -163.68, outside the twin-check tolerance of about 0.017.
- evidence: read
- severity: low
- fix: src/gpu/runners/key-clock.ts
- size: function
- cause: precision check omits the extrapolated portions of the first and last easing lines
- confidence: sure

## Delayed Bézier keys can lose visible movement at the start of a segment
- where: src/gpu/runners/key-clock.ts:87 (keyClock)
- scenario: Key a sum channel from 0 to 20 over 1000 ms with delayBy returning 999 and ease { bezier: [1/3, 2, 2/3, -1] }. The clock check accepts the straight 0-to-20 ramp because its initial f32 phase bin loses less than 0.001. At 999.000035 ms the shader reads the first stop and gives 0 because the voice phase and delayed stop round to the same f32. The CPU's Bézier starts six times as steep and already gives about 0.0042. This segment is continuous and exceeds the continuous-value tolerance.
- evidence: read
- severity: low
- fix: src/gpu/runners/key-clock.ts
- size: function
- cause: the delayed-clock check uses straight interpolation for Bézier segments
- confidence: sure

## Files read

src/gpu/runners/key-clock.ts
src/gpu/runners/keys-pack.ts
src/gpu/runners/keys.ts
src/gpu/runners/motion.ts
src/gpu/runners/wave.ts

<!-- done: 3 findings, files read: 5 -->
