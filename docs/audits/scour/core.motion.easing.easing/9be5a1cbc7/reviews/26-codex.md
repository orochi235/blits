## Tween landing can be delayed past its full duration by off-pass linear stops
- where: src/values/motion/easing/easing.ts:437 (linearCurve)
- scenario: Give a 1000 ms tween from 0 to 100 the easing `{ linear: [0, [1, 1.2], [1, 1.4]] }`. The tween evaluator forces the value to 100 at 1000 ms, but its landing check and remaining-time calculation use the stored threshold 1.2. They should report arrival at 1000 ms, when the tween actually stops changing.
- evidence: read
- severity: medium
- size: line
- cause: final plateau threshold is allowed outside the tween pass
- confidence: sure

## Backward remaps use the wrong source sample at a function easing's jump
- where: src/values/motion/easing/easing.ts:190 (valueBelow)
- scenario: In the backward-remap velocity example that plays `x = 100 * u * u` backward from 500 ms, replace the packed easing with its function equivalent `u => u < 0.5 ? u / 2 : (1 + u) / 2`. The remap slope is 0.5 on the side entered, but the patch's velocity is evaluated at source phase 0.75 because the function falls through to `c(u)`. The read reports velocity 75 alongside value 56.25. The side entered starts at source phase 0.25, so the read should give velocity 25, as the packed easing does.
- evidence: read
- severity: medium
- size: function
- cause: only packed discontinuities have a lower-side value
- confidence: sure

## A clamped owner clock reports motion while its children are held
- where: src/values/motion/easing/remap.ts:149 (childSpeed)
- scenario: Use the owner remap from the endpoint-rounding test with window `[0, 86_400_000]` and curve `u => u * 1.0000000005`. In the last 20 ms of the pass, `childTime` holds at 86_400_000, but `childSpeed` still reports about one source ms per owner ms and `childStands` reports false. A child can therefore lend velocity while its source time stays fixed. Both checks should account for the clamp.
- evidence: read
- severity: medium
- size: function
- cause: speed is taken from the raw easing while child time is clamped
- confidence: sure

## An owner can accept a function remap that runs its children backward
- where: src/values/motion/easing/remap.ts:63 (sampledForward)
- scenario: Give a 1000 ms owner the easing `u => u + Math.max(0, 0.001 - 2 * Math.abs(u - 513 / 1024))`. Its short triangular bump lies entirely between adjacent validation samples, so every checked sample is the identity and the owner accepts it. Around 501 ms the resulting child clock moves backward on the falling side of the bump, even though the owner is running forward and the inverse assumes a nondecreasing clock.
- evidence: read
- severity: medium
- size: design
- cause: samples are treated as a monotonicity guarantee
- confidence: sure

## Files read

src/values/motion/easing/easing.ts  
src/values/motion/easing/monotone.ts  
src/values/motion/easing/remap.ts  
src/values/motion/easing/stretches.ts

<!-- done: 4 findings, files read: 4 -->
